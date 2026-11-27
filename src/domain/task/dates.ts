import { isCivilDate } from './validation'

function utcDateFromCivilDate(value: string): Date {
  if (!isCivilDate(value)) {
    throw new RangeError(`Data civil inválida: ${value}`)
  }

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return date
}

function civilDateFromUtcDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getLocalCivilDate(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addCivilDays(value: string, amount: number): string {
  const date = utcDateFromCivilDate(value)
  date.setUTCDate(date.getUTCDate() + amount)
  return civilDateFromUtcDate(date)
}

export function getCivilWeekRange(value: string): { start: string; end: string } {
  const date = utcDateFromCivilDate(value)
  const weekday = date.getUTCDay() || 7
  const start = addCivilDays(value, 1 - weekday)
  return { start, end: addCivilDays(start, 6) }
}
