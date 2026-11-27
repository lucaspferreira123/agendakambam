import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Task } from '../../domain/task/task'
import type { TaskRepository } from './TaskRepository'
import {
  changeTaskStatus,
  createTask,
  deleteTask,
  editTask,
  TaskNotFoundError,
} from './taskCommands'

function repositoryWith(task?: Task): TaskRepository & { records: Map<string, Task> } {
  const records = new Map(task ? [[task.id, task]] : [])
  return {
    records,
    async getById(id) {
      return records.get(id)
    },
    async listByDate() {
      return [...records.values()]
    },
    async listByDateRange() {
      return [...records.values()]
    },
    async listAll() {
      return [...records.values()]
    },
    async put(value) {
      records.set(value.id, value)
    },
    async delete(id) {
      records.delete(id)
    },
    async importAtomically() {
      return { added: 0, replaced: 0 }
    },
  }
}

const fields = {
  title: ' Minha tarefa ',
  description: '  ',
  date: '2024-02-29',
  time: '08:30',
}
const original: Task = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Tarefa',
  description: null,
  date: '2024-02-29',
  time: '08:30',
  status: 'TODO',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
}

describe('comandos de tarefa', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('cria tarefa normalizada em TODO com timestamps iguais', async () => {
    vi.stubGlobal('crypto', { randomUUID: () => original.id })
    const repo = repositoryWith()
    const task = await createTask(repo, fields, new Date('2024-02-01T12:00:00.000Z'))
    expect(task).toMatchObject({
      title: 'Minha tarefa',
      description: null,
      status: 'TODO',
      createdAt: task.updatedAt,
    })
    expect(repo.records.get(task.id)).toEqual(task)
  })

  it('edita campos mantendo identidade e estado', async () => {
    const repo = repositoryWith(original)
    const edited = await editTask(
      repo,
      original.id,
      { ...fields, title: ' Editada ' },
      new Date('2024-02-02T00:00:00.000Z'),
    )
    expect(edited).toMatchObject({
      id: original.id,
      title: 'Editada',
      status: 'TODO',
      createdAt: original.createdAt,
      updatedAt: '2024-02-02T00:00:00.000Z',
    })
  })

  it('concluir e reabrir não altera data, horário nem timestamps se estado não muda', async () => {
    const repo = repositoryWith(original)
    const done = await changeTaskStatus(
      repo,
      original.id,
      'DONE',
      new Date('2024-02-02T00:00:00.000Z'),
    )
    expect(done).toMatchObject({
      status: 'DONE',
      date: original.date,
      time: original.time,
      createdAt: original.createdAt,
    })
    const unchanged = await changeTaskStatus(
      repo,
      original.id,
      'DONE',
      new Date('2024-03-02T00:00:00.000Z'),
    )
    expect(unchanged).toBe(done)
    expect((await changeTaskStatus(repo, original.id, 'TODO')).status).toBe('TODO')
  })

  it('retorna erro específico para ID inexistente e exclui existentes', async () => {
    const repo = repositoryWith(original)
    await expect(editTask(repo, 'missing', fields)).rejects.toBeInstanceOf(
      TaskNotFoundError,
    )
    await expect(changeTaskStatus(repo, 'missing', 'DONE')).rejects.toBeInstanceOf(
      TaskNotFoundError,
    )
    await expect(deleteTask(repo, 'missing')).rejects.toBeInstanceOf(TaskNotFoundError)
    await deleteTask(repo, original.id)
    expect(repo.records.has(original.id)).toBe(false)
  })
})
