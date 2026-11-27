export const TASK_STATUSES = ['TODO', 'DONE'] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]

export interface TaskFields {
  title: string
  description: string | null
  date: string
  time: string
}

export interface Task extends TaskFields {
  id: string
  status: TaskStatus
  createdAt: string
  updatedAt: string
}

export type TaskFilter =
  | { kind: 'today'; date: string }
  | { kind: 'week'; date: string }
  | { kind: 'all' }
  | { kind: 'specific-date'; date: string }
