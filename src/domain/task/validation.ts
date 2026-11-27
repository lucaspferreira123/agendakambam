import type { Task, TaskFields, TaskStatus } from './task'

export type TaskFieldName =
  'id' | 'title' | 'description' | 'date' | 'time' | 'status' | 'createdAt' | 'updatedAt'

export class TaskValidationError extends Error {
  constructor(
    public readonly field: TaskFieldName,
    message: string,
  ) {
    super(message)
    this.name = 'TaskValidationError'
  }
}

const UUID_PATTERN = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^(\d{2}):(\d{2})$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    return isLeapYear ? 29 : 28
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function isCivilDate(value: unknown): value is string {
  if (typeof value !== 'string') return false

  const match = DATE_PATTERN.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  return (
    year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
  )
}

export function isClockTime(value: unknown): value is string {
  if (typeof value !== 'string') return false

  const match = TIME_PATTERN.exec(value)
  if (!match) return false

  const hours = Number(match[1])
  const minutes = Number(match[2])
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59
}

function requiredString(value: unknown, field: 'title' | 'date' | 'time'): string {
  if (typeof value !== 'string') {
    throw new TaskValidationError(field, 'Este campo é obrigatório.')
  }

  return value
}

export function validateTaskFields(input: unknown): TaskFields {
  if (!isRecord(input)) {
    throw new TaskValidationError('title', 'Os dados da tarefa são inválidos.')
  }

  const title = requiredString(input.title, 'title').trim()
  if (!title) {
    throw new TaskValidationError('title', 'Informe um título para a tarefa.')
  }
  if (title.length > 120) {
    throw new TaskValidationError('title', 'O título deve ter no máximo 120 caracteres.')
  }

  let description: string | null
  if (input.description === undefined || input.description === null) {
    description = null
  } else if (typeof input.description !== 'string') {
    throw new TaskValidationError('description', 'A descrição precisa ser um texto.')
  } else {
    description = input.description.trim() || null
    if (description && description.length > 2_000) {
      throw new TaskValidationError(
        'description',
        'A descrição deve ter no máximo 2.000 caracteres.',
      )
    }
  }

  const date = requiredString(input.date, 'date')
  if (!isCivilDate(date)) {
    throw new TaskValidationError(
      'date',
      'Informe uma data válida no formato AAAA-MM-DD.',
    )
  }

  const time = requiredString(input.time, 'time')
  if (!isClockTime(time)) {
    throw new TaskValidationError('time', 'Informe um horário válido no formato HH:mm.')
  }

  return { title, description, date, time }
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return value === 'TODO' || value === 'DONE'
}

function isCanonicalIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false

  const parsed = Date.parse(value)
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value
}

export function validateTask(input: unknown): Task {
  if (!isRecord(input)) {
    throw new TaskValidationError('id', 'Os dados da tarefa são inválidos.')
  }

  if (typeof input.id !== 'string' || !UUID_PATTERN.test(input.id)) {
    throw new TaskValidationError(
      'id',
      'O identificador da tarefa precisa ser um UUID válido.',
    )
  }
  if (!isTaskStatus(input.status)) {
    throw new TaskValidationError('status', 'O estado da tarefa é inválido.')
  }
  if (!isCanonicalIsoTimestamp(input.createdAt)) {
    throw new TaskValidationError(
      'createdAt',
      'A data de criação precisa ser ISO 8601 UTC.',
    )
  }
  if (!isCanonicalIsoTimestamp(input.updatedAt)) {
    throw new TaskValidationError(
      'updatedAt',
      'A data de atualização precisa ser ISO 8601 UTC.',
    )
  }

  return {
    id: input.id,
    ...validateTaskFields(input),
    status: input.status,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  }
}
