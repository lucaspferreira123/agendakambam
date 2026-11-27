import type { Task } from '../../domain/task/task'

export interface TaskRepository {
  getById(id: string): Promise<Task | undefined>
  listByDate(date: string): Promise<Task[]>
  listByDateRange(startDate: string, endDate: string): Promise<Task[]>
  listAll(): Promise<Task[]>
  put(task: Task): Promise<void>
  delete(id: string): Promise<void>
  importAtomically(tasks: readonly Task[]): Promise<{ added: number; replaced: number }>
}
