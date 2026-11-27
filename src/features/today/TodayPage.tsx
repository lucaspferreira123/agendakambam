import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Task, TaskFields } from '../../domain/task/task'
import { addCivilDays, getLocalCivilDate } from '../../domain/task/dates'
import {
  changeTaskStatus,
  createTask,
  deleteTask,
  editTask,
  listTasksForDate,
} from '../../application/tasks/taskCommands'
import { IndexedDbTaskRepository } from '../../infrastructure/persistence/IndexedDbTaskRepository'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { TaskEditorDialog } from '../../components/task/TaskEditorDialog'
import { TaskListItem } from '../../components/task/TaskListItem'
import { TASKS_CHANGED_EVENT } from '../../application/tasks/taskEvents'

function formatDateLabel(civilDate: string): string {
  const [year, month, day] = civilDate.split('-').map(Number)
  const date = new Date(0)
  date.setUTCHours(12, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)

  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(date)
}

function formatWeekday(civilDate: string): string {
  const [year, month, day] = civilDate.split('-').map(Number)
  const date = new Date(0)
  date.setUTCHours(12, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)

  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    timeZone: 'UTC',
  })
    .format(date)
    .replace('.', '')
}

export function TodayPage() {
  const repository = useMemo(() => new IndexedDbTaskRepository(), [])
  const [today, setToday] = useState(() => getLocalCivilDate())
  const [selectedDate, setSelectedDate] = useState(() => getLocalCivilDate())
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const requestNumber = useRef(0)

  const refreshTasks = useCallback(async () => {
    const request = ++requestNumber.current
    setIsLoading(true)
    setErrorMessage('')

    try {
      const nextTasks = await listTasksForDate(repository, selectedDate)
      if (request === requestNumber.current) setTasks(nextTasks)
    } catch {
      if (request === requestNumber.current) {
        setErrorMessage('Não foi possível carregar as tarefas deste dia.')
      }
    } finally {
      if (request === requestNumber.current) setIsLoading(false)
    }
  }, [repository, selectedDate])

  useEffect(() => {
    void refreshTasks()
    return () => {
      requestNumber.current += 1
    }
  }, [refreshTasks])

  useEffect(() => {
    window.addEventListener(TASKS_CHANGED_EVENT, refreshTasks)
    return () => window.removeEventListener(TASKS_CHANGED_EVENT, refreshTasks)
  }, [refreshTasks])

  useEffect(() => {
    const updateToday = () => {
      const currentDate = getLocalCivilDate()
      setToday(currentDate)
      if (selectedDate === today) setSelectedDate(currentDate)
    }

    window.addEventListener('focus', updateToday)
    const timer = window.setInterval(updateToday, 60_000)
    return () => {
      window.removeEventListener('focus', updateToday)
      window.clearInterval(timer)
    }
  }, [selectedDate, today])

  async function handleSave(fields: TaskFields) {
    if (editingTask) {
      await editTask(repository, editingTask.id, fields)
      setNotice('Tarefa atualizada.')
    } else {
      await createTask(repository, fields)
      setNotice('Tarefa criada.')
    }

    setIsCreating(false)
    setEditingTask(null)
    await refreshTasks()
  }

  async function handleToggleStatus(task: Task) {
    setNotice('')
    setErrorMessage('')
    try {
      await changeTaskStatus(
        repository,
        task.id,
        task.status === 'DONE' ? 'TODO' : 'DONE',
      )
      setNotice(task.status === 'DONE' ? 'Tarefa reaberta.' : 'Tarefa concluída.')
      await refreshTasks()
    } catch {
      setErrorMessage('Não foi possível atualizar o estado da tarefa.')
    }
  }

  async function handleDelete() {
    if (!taskToDelete) return

    setIsDeleting(true)
    setErrorMessage('')
    try {
      await deleteTask(repository, taskToDelete.id)
      setTaskToDelete(null)
      setNotice('Tarefa excluída.')
      await refreshTasks()
    } catch {
      setTaskToDelete(null)
      setErrorMessage('Não foi possível excluir a tarefa. Tente novamente.')
    } finally {
      setIsDeleting(false)
    }
  }

  function moveSelectedDate(amount: number) {
    try {
      setSelectedDate(addCivilDays(selectedDate, amount))
      setNotice('')
    } catch {
      setErrorMessage('Essa data está fora do intervalo permitido.')
    }
  }

  const isToday = selectedDate === today
  const dateLabel = formatDateLabel(selectedDate)
  const heading = isToday ? 'Hoje' : 'Agenda do dia'

  function openTaskForm() {
    setNotice('')
    setEditingTask(null)
    setIsCreating(true)
  }

  return (
    <section className="page page-today" aria-labelledby="page-title">
      <p className="eyebrow">{dateLabel}</p>
      <div className="page-heading-row">
        <div>
          <h1 id="page-title">{heading}</h1>
          <p className="page-subtitle">Um passo de cada vez.</p>
        </div>
      </div>

      <div className="day-strip" aria-label="Navegação de datas">
        <button
          className="day-arrow"
          type="button"
          aria-label="Dia anterior"
          onClick={() => moveSelectedDate(-1)}
        >
          ‹
        </button>
        <div className="day-chip is-selected" aria-current={isToday ? 'date' : undefined}>
          <span className="day-number">{selectedDate.slice(-2)}</span>
          <span className="day-name">{formatWeekday(selectedDate)}</span>
        </div>
        <button
          className="day-arrow"
          type="button"
          aria-label="Próximo dia"
          onClick={() => moveSelectedDate(1)}
        >
          ›
        </button>
        {!isToday && (
          <button
            className="today-return-button"
            type="button"
            onClick={() => setSelectedDate(today)}
          >
            Hoje
          </button>
        )}
        <label className="calendar-button" aria-label="Escolher data">
          <span aria-hidden="true">▦</span>
          <input
            type="date"
            value={selectedDate}
            aria-label="Escolher data"
            onChange={(event) => {
              if (event.target.value) setSelectedDate(event.target.value)
            }}
          />
        </label>
      </div>

      <div className="section-heading">
        <h2>Sua agenda</h2>
        <span className="task-count">
          {tasks.length} {tasks.length === 1 ? 'tarefa' : 'tarefas'}
        </span>
      </div>

      {notice && (
        <p className="inline-notice" role="status" aria-live="polite">
          {notice}
        </p>
      )}
      {errorMessage && (
        <div className="inline-error" role="alert">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => void refreshTasks()}>
            Tentar novamente
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="loading-state" role="status" aria-live="polite">
          Carregando tarefas…
        </div>
      ) : tasks.length > 0 ? (
        <div className="task-list" aria-label={`Tarefas de ${dateLabel}`}>
          {tasks.map((task) => (
            <TaskListItem
              key={task.id}
              task={task}
              onEdit={(item) => {
                setNotice('')
                setEditingTask(item)
              }}
              onToggleStatus={(item) => void handleToggleStatus(item)}
              onDelete={(item) => setTaskToDelete(item)}
            />
          ))}
        </div>
      ) : (
        !errorMessage && (
          <div className="empty-state">
            <span className="empty-illustration" aria-hidden="true">
              ✳
            </span>
            <h2>Seu dia está em aberto</h2>
            <p>Adicione uma tarefa para organizar este dia.</p>
          </div>
        )
      )}

      <button
        className="fab"
        type="button"
        aria-label="Criar tarefa"
        aria-haspopup="dialog"
        onClick={openTaskForm}
      >
        <span aria-hidden="true">+</span>
      </button>

      {(isCreating || editingTask) && (
        <TaskEditorDialog
          key={editingTask?.id ?? `new-${selectedDate}`}
          task={editingTask ?? undefined}
          initialDate={selectedDate}
          onSave={handleSave}
          onCancel={() => {
            setIsCreating(false)
            setEditingTask(null)
          }}
        />
      )}

      {taskToDelete && (
        <ConfirmDialog
          title="Excluir tarefa?"
          description={`“${taskToDelete.title}” será removida permanentemente deste dispositivo.`}
          confirmLabel={isDeleting ? 'Excluindo…' : 'Excluir tarefa'}
          isConfirmDisabled={isDeleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setTaskToDelete(null)}
        />
      )}
    </section>
  )
}
