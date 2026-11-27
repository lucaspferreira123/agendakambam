import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import type { Task, TaskFilter, TaskFields, TaskStatus } from '../../domain/task/task'
import { getLocalCivilDate } from '../../domain/task/dates'
import {
  changeTaskStatus,
  deleteTask,
  editTask,
} from '../../application/tasks/taskCommands'
import { listTasksForKanban } from '../../application/tasks/kanbanQueries'
import { IndexedDbTaskRepository } from '../../infrastructure/persistence/IndexedDbTaskRepository'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { TaskEditorDialog } from '../../components/task/TaskEditorDialog'
import { KanbanTaskCard } from '../../components/task/KanbanTaskCard'
import { TASKS_CHANGED_EVENT } from '../../application/tasks/taskEvents'

type FilterMode = 'today' | 'week' | 'all' | 'specific-date'

const FILTER_OPTIONS: { mode: FilterMode; label: string }[] = [
  { mode: 'today', label: 'Hoje' },
  { mode: 'week', label: 'Esta semana' },
  { mode: 'all', label: 'Todas' },
  { mode: 'specific-date', label: 'Data específica' },
]

function describeFilter(mode: FilterMode, specificDate: string): string {
  switch (mode) {
    case 'today':
      return 'Tarefas de hoje'
    case 'week':
      return 'Tarefas desta semana'
    case 'all':
      return 'Todas as tarefas'
    case 'specific-date':
      return `Tarefas de ${specificDate.slice(8, 10)}/${specificDate.slice(5, 7)}/${specificDate.slice(0, 4)}`
  }
}

function buildTaskFilter(
  mode: FilterMode,
  today: string,
  specificDate: string,
): TaskFilter {
  switch (mode) {
    case 'today':
      return { kind: 'today', date: today }
    case 'week':
      return { kind: 'week', date: today }
    case 'specific-date':
      return { kind: 'specific-date', date: specificDate }
    case 'all':
      return { kind: 'all' }
  }
}

export function KanbanPage() {
  const repository = useMemo(() => new IndexedDbTaskRepository(), [])
  const [today, setToday] = useState(() => getLocalCivilDate())
  const [mode, setMode] = useState<FilterMode>('today')
  const [specificDate, setSpecificDate] = useState(() => getLocalCivilDate())
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [dropTarget, setDropTarget] = useState<TaskStatus | null>(null)
  const requestNumber = useRef(0)

  const filter = useMemo(
    () => buildTaskFilter(mode, today, specificDate),
    [mode, specificDate, today],
  )

  const refreshTasks = useCallback(async () => {
    const request = ++requestNumber.current
    setIsLoading(true)
    setErrorMessage('')

    try {
      const nextTasks = await listTasksForKanban(repository, filter)
      if (request === requestNumber.current) setTasks(nextTasks)
    } catch {
      if (request === requestNumber.current) {
        setErrorMessage('Não foi possível carregar as tarefas deste filtro.')
      }
    } finally {
      if (request === requestNumber.current) setIsLoading(false)
    }
  }, [filter, repository])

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
    const updateTodayAndTasks = () => {
      const currentDate = getLocalCivilDate()
      setToday(currentDate)
      if (mode === 'today' && specificDate === today) setSpecificDate(currentDate)
      void refreshTasks()
    }

    window.addEventListener('focus', updateTodayAndTasks)
    return () => window.removeEventListener('focus', updateTodayAndTasks)
  }, [mode, refreshTasks, specificDate, today])

  async function handleChangeStatus(taskId: string, status: TaskStatus) {
    setNotice('')
    setErrorMessage('')
    try {
      const task = tasks.find((candidate) => candidate.id === taskId)
      if (task?.status === status) return
      await changeTaskStatus(repository, taskId, status)
      setNotice(status === 'DONE' ? 'Tarefa concluída.' : 'Tarefa reaberta.')
      await refreshTasks()
    } catch {
      setErrorMessage('Não foi possível alterar o estado da tarefa.')
    }
  }

  async function handleSave(fields: TaskFields) {
    if (!editingTask) return

    await editTask(repository, editingTask.id, fields)
    setEditingTask(null)
    setNotice('Tarefa atualizada.')
    await refreshTasks()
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

  function handleDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault()
    const taskId = event.dataTransfer.getData('text/plain')
    setDropTarget(null)
    if (taskId) void handleChangeStatus(taskId, status)
  }

  function handleDragOver(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setDropTarget(status)
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return
    }
    setDropTarget(null)
  }

  const todoTasks = tasks.filter((task) => task.status === 'TODO')
  const doneTasks = tasks.filter((task) => task.status === 'DONE')

  return (
    <section className="page page-kanban" aria-labelledby="page-title">
      <p className="eyebrow">SEU FLUXO</p>
      <div className="page-heading-row">
        <div>
          <h1 id="page-title">Kanban</h1>
          <p className="page-subtitle">{describeFilter(mode, specificDate)}</p>
        </div>
      </div>

      <div className="filter-row" aria-label="Filtro de tarefas">
        {FILTER_OPTIONS.map(({ mode: optionMode, label }) => (
          <button
            className={`filter-chip${mode === optionMode ? ' is-selected' : ''}`}
            type="button"
            key={optionMode}
            aria-label={optionMode === 'all' ? 'Todas as tarefas' : label}
            aria-pressed={mode === optionMode}
            onClick={() => {
              setMode(optionMode)
              setNotice('')
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'specific-date' && (
        <label className="kanban-date-filter">
          <span>Dia selecionado</span>
          <input
            type="date"
            value={specificDate}
            aria-label="Filtrar Kanban por data específica"
            onChange={(event) => setSpecificDate(event.target.value)}
          />
        </label>
      )}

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
      ) : (
        <div className="kanban-columns">
          <section
            className={`kanban-column${dropTarget === 'TODO' ? ' is-drop-target' : ''}`}
            aria-labelledby="todo-title"
            onDragOver={(event) => handleDragOver(event, 'TODO')}
            onDragLeave={handleDragLeave}
            onDrop={(event) => handleDrop(event, 'TODO')}
          >
            <div className="column-heading">
              <span className="status-dot status-todo" aria-hidden="true" />
              <h2 id="todo-title">A fazer</h2>
              <span className="column-count">{todoTasks.length}</span>
            </div>
            {todoTasks.length > 0 ? (
              <div className="kanban-card-list">
                {todoTasks.map((task) => (
                  <KanbanTaskCard
                    key={task.id}
                    task={task}
                    onEdit={setEditingTask}
                    onDelete={setTaskToDelete}
                    onChangeStatus={(item, status) =>
                      void handleChangeStatus(item.id, status)
                    }
                  />
                ))}
              </div>
            ) : (
              <p className="column-empty">
                {errorMessage ? 'As tarefas não foram carregadas.' : 'Nada por aqui.'}
              </p>
            )}
          </section>

          <section
            className={`kanban-column${dropTarget === 'DONE' ? ' is-drop-target' : ''}`}
            aria-labelledby="done-title"
            onDragOver={(event) => handleDragOver(event, 'DONE')}
            onDragLeave={handleDragLeave}
            onDrop={(event) => handleDrop(event, 'DONE')}
          >
            <div className="column-heading">
              <span className="status-dot status-done" aria-hidden="true" />
              <h2 id="done-title">Concluído</h2>
              <span className="column-count">{doneTasks.length}</span>
            </div>
            {doneTasks.length > 0 ? (
              <div className="kanban-card-list">
                {doneTasks.map((task) => (
                  <KanbanTaskCard
                    key={task.id}
                    task={task}
                    onEdit={setEditingTask}
                    onDelete={setTaskToDelete}
                    onChangeStatus={(item, status) =>
                      void handleChangeStatus(item.id, status)
                    }
                  />
                ))}
              </div>
            ) : (
              <p className="column-empty">
                {errorMessage
                  ? 'As tarefas não foram carregadas.'
                  : 'Tarefas concluídas aparecem aqui.'}
              </p>
            )}
          </section>
        </div>
      )}

      {editingTask && (
        <TaskEditorDialog
          key={editingTask.id}
          task={editingTask}
          initialDate={editingTask.date}
          onSave={handleSave}
          onCancel={() => setEditingTask(null)}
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
