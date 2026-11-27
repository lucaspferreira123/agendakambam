import type { Task } from '../../domain/task/task'

interface TaskListItemProps {
  task: Task
  onEdit: (task: Task) => void
  onToggleStatus: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskListItem({
  task,
  onEdit,
  onToggleStatus,
  onDelete,
}: TaskListItemProps) {
  const isDone = task.status === 'DONE'

  return (
    <article className={`task-list-item${isDone ? ' is-done' : ''}`}>
      <time className="task-time" dateTime={task.time}>
        {task.time}
      </time>
      <div className="task-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <span
            className={`task-status ${isDone ? 'status-label-done' : 'status-label-todo'}`}
          >
            {isDone ? 'Concluído' : 'A fazer'}
          </span>
        </div>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-actions">
          <button type="button" onClick={() => onEdit(task)}>
            Editar
          </button>
          <button type="button" onClick={() => onToggleStatus(task)}>
            {isDone ? 'Reabrir' : 'Concluir'}
          </button>
          <button
            className="task-delete-action"
            type="button"
            onClick={() => onDelete(task)}
          >
            Excluir
          </button>
        </div>
      </div>
    </article>
  )
}
