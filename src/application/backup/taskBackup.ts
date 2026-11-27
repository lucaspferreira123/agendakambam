import type { Task } from '../../domain/task/task'
import { validateTask } from '../../domain/task/validation'
import type { TaskRepository } from '../tasks/TaskRepository'

export const TASK_BACKUP_SCHEMA_VERSION = 1

export interface TaskBackupFile {
  schemaVersion: typeof TASK_BACKUP_SCHEMA_VERSION
  exportedAt: string
  tasks: Task[]
}

export interface RestoreSummary {
  added: number
  replaced: number
}

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupValidationError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCanonicalIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false

  const parsed = Date.parse(value)
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value
}

function validateBackupTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) {
    throw new BackupValidationError('O backup precisa conter uma lista de tarefas.')
  }

  const tasks: Task[] = []
  const ids = new Set<string>()

  value.forEach((item: unknown, index: number) => {
    let task: Task
    try {
      task = validateTask(item)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'dados inválidos'
      throw new BackupValidationError(
        `A tarefa ${index + 1} do backup é inválida: ${reason}`,
      )
    }

    if (ids.has(task.id)) {
      throw new BackupValidationError(
        `O backup contém mais de uma tarefa com o mesmo ID (${task.id}).`,
      )
    }
    ids.add(task.id)
    tasks.push(task)
  })

  return tasks
}

export function parseTaskBackupJson(json: string): TaskBackupFile {
  let input: unknown
  try {
    input = JSON.parse(json) as unknown
  } catch {
    throw new BackupValidationError('O arquivo não contém um JSON válido.')
  }

  if (!isRecord(input)) {
    throw new BackupValidationError('A estrutura do arquivo de backup é inválida.')
  }
  if (input.schemaVersion !== TASK_BACKUP_SCHEMA_VERSION) {
    throw new BackupValidationError('A versão deste arquivo de backup não é compatível.')
  }
  if (!isCanonicalIsoTimestamp(input.exportedAt)) {
    throw new BackupValidationError('O arquivo não contém uma data de exportação válida.')
  }

  return {
    schemaVersion: TASK_BACKUP_SCHEMA_VERSION,
    exportedAt: input.exportedAt,
    tasks: validateBackupTasks(input.tasks),
  }
}

export async function createTaskBackup(
  repository: TaskRepository,
  exportedAt = new Date(),
): Promise<TaskBackupFile> {
  return {
    schemaVersion: TASK_BACKUP_SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    tasks: await repository.listAll(),
  }
}

export function getRestoreSummary(
  importedTasks: readonly Task[],
  existingTasks: readonly Task[],
): RestoreSummary {
  const existingIds = new Set(existingTasks.map((task) => task.id))
  let added = 0
  let replaced = 0

  for (const task of importedTasks) {
    if (existingIds.has(task.id)) replaced += 1
    else added += 1
  }

  return { added, replaced }
}

export async function restoreTaskBackup(
  repository: TaskRepository,
  importedTasks: readonly Task[],
): Promise<RestoreSummary> {
  const validatedTasks = validateBackupTasks(importedTasks)
  return repository.importAtomically(validatedTasks)
}
