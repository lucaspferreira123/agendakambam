import { useEffect, useRef } from 'react'
import type { Task, TaskFields } from '../../domain/task/task'
import { TaskForm } from './TaskForm'

interface TaskEditorDialogProps {
  task?: Task
  initialDate: string
  onSave: (fields: TaskFields) => Promise<void>
  onCancel: () => void
}

export function TaskEditorDialog({
  task,
  initialDate,
  onSave,
  onCancel,
}: TaskEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
      dialog.querySelector<HTMLInputElement>('#task-title')?.focus()
    }
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      className="task-dialog"
      ref={dialogRef}
      aria-labelledby="task-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <TaskForm
        task={task}
        initialDate={initialDate}
        onSave={onSave}
        onCancel={onCancel}
      />
    </dialog>
  )
}
