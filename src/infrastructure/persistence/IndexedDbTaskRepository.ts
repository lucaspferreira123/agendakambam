import type { Task } from '../../domain/task/task'
import { sortTasksByDateAndTime, sortTasksByTime } from '../../domain/task/queries'
import { isCivilDate, validateTask } from '../../domain/task/validation'
import type { TaskRepository } from '../../application/tasks/TaskRepository'
import { openTaskDatabase } from './database'

export class IndexedDbTaskRepository implements TaskRepository {
  async getById(id: string): Promise<Task | undefined> {
    const database = await openTaskDatabase()
    return database.get('tasks', id)
  }

  async listByDate(date: string): Promise<Task[]> {
    if (!isCivilDate(date)) throw new RangeError(`Data civil inválida: ${date}`)

    const database = await openTaskDatabase()
    const tasks = await database.getAllFromIndex('tasks', 'by-date', date)
    return sortTasksByTime(tasks)
  }

  async listByDateRange(startDate: string, endDate: string): Promise<Task[]> {
    if (!isCivilDate(startDate) || !isCivilDate(endDate) || startDate > endDate) {
      throw new RangeError('O intervalo de datas informado é inválido.')
    }

    const database = await openTaskDatabase()
    const range = globalThis.IDBKeyRange.bound([startDate, '00:00'], [endDate, '23:59'])
    const tasks = await database.getAllFromIndex('tasks', 'by-date-time', range)
    return sortTasksByDateAndTime(tasks)
  }

  async listAll(): Promise<Task[]> {
    const database = await openTaskDatabase()
    const tasks = await database.getAll('tasks')
    return sortTasksByDateAndTime(tasks)
  }

  async put(task: Task): Promise<void> {
    const validatedTask = validateTask(task)
    const database = await openTaskDatabase()
    await database.put('tasks', validatedTask)
  }

  async delete(id: string): Promise<void> {
    const database = await openTaskDatabase()
    await database.delete('tasks', id)
  }

  async importAtomically(
    tasks: readonly Task[],
  ): Promise<{ added: number; replaced: number }> {
    const validatedTasks = tasks.map(validateTask)
    const ids = new Set<string>()
    for (const task of validatedTasks) {
      if (ids.has(task.id))
        throw new TypeError('O arquivo contém IDs de tarefa duplicados.')
      ids.add(task.id)
    }

    const database = await openTaskDatabase()
    const transaction = database.transaction('tasks', 'readwrite')
    let added = 0
    let replaced = 0

    try {
      for (const task of validatedTasks) {
        const existing = await transaction.store.get(task.id)
        if (existing) replaced += 1
        else added += 1
        await transaction.store.put(task)
      }

      await transaction.done
      return { added, replaced }
    } catch (error) {
      try {
        transaction.abort()
      } catch {
        // A transação pode já ter sido abortada pelo IndexedDB.
      }
      await transaction.done.catch(() => undefined)
      throw error
    }
  }
}
