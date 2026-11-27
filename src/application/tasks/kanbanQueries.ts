import { getCivilWeekRange } from '../../domain/task/dates'
import { filterTasks } from '../../domain/task/queries'
import type { TaskFilter } from '../../domain/task/task'
import type { TaskRepository } from './TaskRepository'

export async function listTasksForKanban(repository: TaskRepository, filter: TaskFilter) {
  let tasks

  switch (filter.kind) {
    case 'today':
    case 'specific-date':
      tasks = await repository.listByDate(filter.date)
      break
    case 'week': {
      const range = getCivilWeekRange(filter.date)
      tasks = await repository.listByDateRange(range.start, range.end)
      break
    }
    case 'all':
      tasks = await repository.listAll()
      break
  }

  return filterTasks(tasks, filter)
}
