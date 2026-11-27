import type { Task, TaskFilter } from './task'
import { isCivilDate } from './validation'
import { getCivilWeekRange } from './dates'

function compareTasks(left: Task, right: Task, includeDate: boolean): number {
  if (includeDate) {
    const dateComparison = left.date.localeCompare(right.date)
    if (dateComparison !== 0) return dateComparison
  }

  const timeComparison = left.time.localeCompare(right.time)
  if (timeComparison !== 0) return timeComparison

  const creationComparison = left.createdAt.localeCompare(right.createdAt)
  return creationComparison || left.id.localeCompare(right.id)
}

export function sortTasksByDateAndTime(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((left, right) => compareTasks(left, right, true))
}

export function sortTasksByTime(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((left, right) => compareTasks(left, right, false))
}

function assertFilterDate(date: string): void {
  if (!isCivilDate(date)) {
    throw new RangeError(`Data de filtro inválida: ${date}`)
  }
}

export function filterTasks(tasks: readonly Task[], filter: TaskFilter): Task[] {
  if (filter.kind === 'all') return sortTasksByDateAndTime(tasks)

  assertFilterDate(filter.date)

  if (filter.kind === 'today' || filter.kind === 'specific-date') {
    return sortTasksByTime(tasks.filter((task) => task.date === filter.date))
  }

  const { start, end } = getCivilWeekRange(filter.date)
  return sortTasksByDateAndTime(
    tasks.filter((task) => task.date >= start && task.date <= end),
  )
}
