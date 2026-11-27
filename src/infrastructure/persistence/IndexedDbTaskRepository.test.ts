import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDB, deleteDB } from 'idb'
import type { Task } from '../../domain/task/task'
import {
  parseTaskBackupJson,
  restoreTaskBackup,
} from '../../application/backup/taskBackup'
import {
  closeTaskDatabase,
  DATABASE_NAME,
  DATABASE_VERSION,
  openTaskDatabase,
} from './database'
import { IndexedDbTaskRepository } from './IndexedDbTaskRepository'

const taskA: Task = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'A',
  description: null,
  date: '2024-03-04',
  time: '09:00',
  status: 'TODO',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
}
const taskB: Task = {
  ...taskA,
  id: '00000000-0000-4000-8000-000000000002',
  title: 'B',
  time: '08:00',
}

beforeEach(async () => {
  await closeTaskDatabase()
  await deleteDB(DATABASE_NAME)
})
afterEach(async () => {
  await closeTaskDatabase()
  await deleteDB(DATABASE_NAME)
})

describe('IndexedDB e backup', () => {
  it('persiste CRUD, consultas indexadas e dados após fechar/reabrir', async () => {
    const repository = new IndexedDbTaskRepository()
    await repository.put(taskA)
    await repository.put(taskB)
    expect((await repository.listByDate('2024-03-04')).map((task) => task.id)).toEqual([
      taskB.id,
      taskA.id,
    ])
    expect(await repository.listByDateRange('2024-03-04', '2024-03-04')).toHaveLength(2)
    await closeTaskDatabase()
    expect(await new IndexedDbTaskRepository().getById(taskA.id)).toEqual(taskA)
    await repository.delete(taskA.id)
    expect(await repository.getById(taskA.id)).toBeUndefined()
  })

  it('migra IN_PROGRESS para TODO e preserva os dados na atualização de schema', async () => {
    const legacy = { ...taskA, status: 'IN_PROGRESS' }
    const oldDatabase = await openDB(DATABASE_NAME, 1, {
      upgrade(db) {
        const store = db.createObjectStore('tasks', { keyPath: 'id' })
        store.createIndex('by-date', 'date')
        store.createIndex('by-date-time', ['date', 'time'])
      },
    })
    await oldDatabase.put('tasks', legacy as Task)
    oldDatabase.close()

    const upgraded = await openTaskDatabase()
    expect(upgraded.version).toBe(DATABASE_VERSION)
    expect(await upgraded.get('tasks', taskA.id)).toMatchObject({
      title: 'A',
      status: 'TODO',
    })
  })

  it('mescla backup por ID dentro de uma transação e restaura arquivo válido', async () => {
    const repository = new IndexedDbTaskRepository()
    await repository.put(taskA)
    const replacement = { ...taskA, title: 'Substituída' }
    const summary = await restoreTaskBackup(repository, [replacement, taskB])
    expect(summary).toEqual({ added: 1, replaced: 1 })
    expect(await repository.getById(taskA.id)).toMatchObject({ title: 'Substituída' })
    expect(await repository.getById(taskB.id)).toEqual(taskB)
    const backup = parseTaskBackupJson(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: '2024-01-01T00:00:00.000Z',
        tasks: [taskA],
      }),
    )
    expect(backup.tasks).toEqual([taskA])
  })

  it('rejeita arquivo inválido e duplicatas antes de gravar qualquer tarefa', async () => {
    const repository = new IndexedDbTaskRepository()
    await repository.put(taskA)
    for (const json of [
      '{',
      JSON.stringify({
        schemaVersion: 2,
        exportedAt: '2024-01-01T00:00:00.000Z',
        tasks: [],
      }),
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: '2024-01-01T00:00:00.000Z',
        tasks: [taskB, taskB],
      }),
    ])
      expect(() => parseTaskBackupJson(json)).toThrow()
    await expect(
      restoreTaskBackup(repository, [{ ...taskB, time: 'invalid' }]),
    ).rejects.toThrow()
    expect(await repository.listAll()).toEqual([taskA])
  })

  it('rejeita consultas com intervalo inválido sem tocar o banco', async () => {
    const repository = new IndexedDbTaskRepository()
    await expect(repository.listByDate('2024-02-30')).rejects.toThrow(RangeError)
    await expect(repository.listByDateRange('2024-03-05', '2024-03-04')).rejects.toThrow(
      RangeError,
    )
  })
})
