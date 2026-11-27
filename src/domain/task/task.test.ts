import { describe, expect, it } from 'vitest'
import { addCivilDays, getCivilWeekRange, getLocalCivilDate } from './dates'
import type { Task } from './task'
import { filterTasks, sortTasksByDateAndTime, sortTasksByTime } from './queries'
import {
  isCivilDate,
  isClockTime,
  TaskValidationError,
  validateTask,
  validateTaskFields,
} from './validation'

const baseTask: Task = {
  id: '00000000-0000-4000-8000-000000000001',
  title: ' tarefa ',
  description: null,
  date: '2024-02-29',
  time: '09:00',
  status: 'TODO',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
}

describe('validação de tarefas', () => {
  it('normaliza título e descrição e aceita limites dos campos', () => {
    expect(
      validateTaskFields({
        title: '  tarefa  ',
        description: '  ',
        date: '2024-02-29',
        time: '23:59',
      }),
    ).toEqual({ title: 'tarefa', description: null, date: '2024-02-29', time: '23:59' })
    expect(
      validateTaskFields({
        title: ` ${'a'.repeat(120)} `,
        description: 'x'.repeat(2000),
        date: '2024-02-29',
        time: '00:00',
      }).title,
    ).toHaveLength(120)
  })

  it('rejeita campos obrigatórios e valores fora dos limites', () => {
    for (const input of [
      { title: ' ', date: '2024-01-01', time: '12:00' },
      { title: 'x'.repeat(121), date: '2024-01-01', time: '12:00' },
      { title: 'x', description: 'x'.repeat(2001), date: '2024-01-01', time: '12:00' },
      { title: 'x', date: '2023-02-29', time: '12:00' },
      { title: 'x', date: '2024-01-01', time: '24:00' },
    ])
      expect(() => validateTaskFields(input)).toThrow(TaskValidationError)
  })

  it('valida datas civis, horários, status, UUID e timestamps canônicos', () => {
    expect(isCivilDate('2000-02-29')).toBe(true)
    expect(isCivilDate('1900-02-29')).toBe(false)
    expect(isCivilDate('2024-2-01')).toBe(false)
    expect(isClockTime('00:00')).toBe(true)
    expect(isClockTime('24:00')).toBe(false)
    expect(validateTask(baseTask).status).toBe('TODO')
    expect(() => validateTask({ ...baseTask, status: 'IN_PROGRESS' })).toThrow(
      TaskValidationError,
    )
    expect(() => validateTask({ ...baseTask, id: 'bad' })).toThrow(TaskValidationError)
    expect(() =>
      validateTask({ ...baseTask, createdAt: '2024-01-01T00:00:00Z' }),
    ).toThrow(TaskValidationError)
  })
})

describe('datas e consultas', () => {
  it('soma dias civis sem depender de fuso e trata anos bissextos', () => {
    expect(addCivilDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addCivilDays('2024-02-29', 1)).toBe('2024-03-01')
    expect(addCivilDays('2024-01-01', -1)).toBe('2023-12-31')
    expect(() => addCivilDays('2023-02-29', 1)).toThrow(RangeError)
  })

  it('calcula semana de segunda a domingo incluindo as extremidades', () => {
    expect(getCivilWeekRange('2024-03-06')).toEqual({
      start: '2024-03-04',
      end: '2024-03-10',
    })
  })

  it('filtra data, hoje e semana e ordena datas, horários e empates de forma estável', () => {
    const tasks = [
      {
        ...baseTask,
        id: '00000000-0000-4000-8000-000000000003',
        date: '2024-03-10',
        time: '08:00',
      },
      {
        ...baseTask,
        id: '00000000-0000-4000-8000-000000000002',
        date: '2024-03-04',
        time: '08:00',
      },
      {
        ...baseTask,
        id: '00000000-0000-4000-8000-000000000004',
        date: '2024-03-06',
        time: '08:00',
        createdAt: '2024-01-02T00:00:00.000Z',
      },
    ]
    expect(
      filterTasks(tasks, { kind: 'week', date: '2024-03-06' }).map((t) => t.date),
    ).toEqual(['2024-03-04', '2024-03-06', '2024-03-10'])
    expect(filterTasks(tasks, { kind: 'today', date: '2024-03-06' })).toHaveLength(1)
    expect(filterTasks(tasks, { kind: 'specific-date', date: '2024-03-10' })[0].id).toBe(
      tasks[0].id,
    )
    expect(sortTasksByDateAndTime(tasks)[0].date).toBe('2024-03-04')
    expect(sortTasksByTime(tasks)[0].date).toBe('2024-03-04')
    expect(() => filterTasks(tasks, { kind: 'week', date: 'bad' })).toThrow(RangeError)
  })

  it('obtém data local sem conversão UTC', () => {
    expect(getLocalCivilDate(new Date(2024, 0, 2, 23, 30))).toBe('2024-01-02')
  })
})
