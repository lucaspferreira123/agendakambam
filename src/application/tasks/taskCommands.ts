import type { Task, TaskStatus } from '../../domain/task/task'
import { validateTaskFields } from '../../domain/task/validation'
import type { TaskRepository } from './TaskRepository'

export class TaskNotFoundError extends Error {
  constructor(id: string) {
    super(`A tarefa ${id} não foi encontrada.`)
    this.name = 'TaskNotFoundError'
  }
}

export async function createTask(
  repository: TaskRepository,
  fields: unknown,
  now = new Date(),
): Promise<Task> {
  const normalizedFields = validateTaskFields(fields)
  const timestamp = now.toISOString()
  const task: Task = {
    id: globalThis.crypto.randomUUID(),
    ...normalizedFields,
    status: 'TODO',
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  await repository.put(task)
  return task
}

export async function editTask(
  repository: TaskRepository,
  id: string,
  fields: unknown,
  now = new Date(),
): Promise<Task> {
  const currentTask = await repository.getById(id)
  if (!currentTask) throw new TaskNotFoundError(id)

  const task: Task = {
    ...currentTask,
    ...validateTaskFields(fields),
    updatedAt: now.toISOString(),
  }

  await repository.put(task)
  return task
}

export async function changeTaskStatus(
  repository: TaskRepository,
  id: string,
  status: TaskStatus,
  now = new Date(),
): Promise<Task> {
  const currentTask = await repository.getById(id)
  if (!currentTask) throw new TaskNotFoundError(id)
  if (currentTask.status === status) return currentTask

  const task: Task = { ...currentTask, status, updatedAt: now.toISOString() }
  await repository.put(task)
  return task
}

export async function deleteTask(repository: TaskRepository, id: string): Promise<void> {
  if (!(await repository.getById(id))) throw new TaskNotFoundError(id)
  await repository.delete(id)
}

export async function listTasksForDate(
  repository: TaskRepository,
  date: string,
): Promise<Task[]> {
  return repository.listByDate(date)
}
