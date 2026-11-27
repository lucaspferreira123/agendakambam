import { useEffect, useRef, useState, type DragEvent, type TouchEvent } from 'react'
import type { Task, TaskStatus } from '../../domain/task/task'

interface KanbanTaskCardProps {
  task: Task
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onChangeStatus: (task: Task, status: TaskStatus) => void
}

function formatTaskDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`
}

export function KanbanTaskCard({
  task,
  onEdit,
  onDelete,
  onChangeStatus,
}: KanbanTaskCardProps) {
  const [supportsDesktopDrag, setSupportsDesktopDrag] = useState(false)
  const [swipeOffset, setSwipeOffset] = useState(0)
  const [isTouching, setIsTouching] = useState(false)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const isDone = task.status === 'DONE'

  useEffect(() => {
    const media = window.matchMedia('(pointer: fine)')
    const updateSupport = () => setSupportsDesktopDrag(media.matches)
    updateSupport()
    media.addEventListener('change', updateSupport)
    return () => media.removeEventListener('change', updateSupport)
  }, [])

  function handleDragStart(event: DragEvent<HTMLElement>) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', task.id)
  }

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    const touch = event.touches.item(0)
    if (touch) {
      touchStart.current = { x: touch.clientX, y: touch.clientY }
      setIsTouching(true)
    }
  }

  function handleTouchMove(event: TouchEvent<HTMLElement>) {
    const origin = touchStart.current
    const touch = event.touches.item(0)
    if (!origin || !touch || isDone) return

    const deltaX = touch.clientX - origin.x
    const deltaY = touch.clientY - origin.y
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      setSwipeOffset(Math.max(-28, Math.min(86, deltaX)))
    }
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    const origin = touchStart.current
    const touch = event.changedTouches.item(0)
    if (origin && touch && !isDone) {
      const deltaX = touch.clientX - origin.x
      const deltaY = touch.clientY - origin.y
      if (deltaX >= 72 && Math.abs(deltaX) > Math.abs(deltaY)) {
        onChangeStatus(task, 'DONE')
      }
    }

    touchStart.current = null
    setIsTouching(false)
    setSwipeOffset(0)
  }

  return (
    <div className={`kanban-card-shell${isDone ? ' is-done' : ''}`}>
      {!isDone && (
        <span
          className="swipe-complete-hint"
          aria-hidden="true"
          style={{ opacity: Math.min(1, Math.max(0, swipeOffset / 72)) }}
        >
          ✓ Concluir
        </span>
      )}
      <article
        className={`kanban-task-card${isDone ? ' is-done' : ''}${isTouching ? ' is-swiping' : ''}`}
        draggable={supportsDesktopDrag}
        onDragStart={handleDragStart}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ transform: `translateX(${swipeOffset}px)` }}
        aria-label={`${task.title}, ${isDone ? 'Concluído' : 'A fazer'}`}
      >
        <div className="kanban-task-meta">
          <span>{formatTaskDate(task.date)}</span>
          <time dateTime={task.time}>{task.time}</time>
        </div>
        <h3>{task.title}</h3>
        {task.description && (
          <p className="kanban-task-description">{task.description}</p>
        )}
        <div className="kanban-task-actions">
          <button type="button" onClick={() => onEdit(task)}>
            Editar
          </button>
          <button
            type="button"
            onClick={() => onChangeStatus(task, isDone ? 'TODO' : 'DONE')}
          >
            {isDone ? 'Reabrir' : 'Concluir'}
          </button>
          <button
            className="kanban-delete-action"
            type="button"
            onClick={() => onDelete(task)}
          >
            Excluir
          </button>
        </div>
      </article>
    </div>
  )
}
