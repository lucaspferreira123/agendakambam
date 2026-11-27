import { useState, type FormEvent } from 'react'
import type { Task, TaskFields } from '../../domain/task/task'
import { TaskValidationError } from '../../domain/task/validation'

interface TaskFormProps {
  task?: Task
  initialDate: string
  onSave: (fields: TaskFields) => Promise<void>
  onCancel: () => void
}

type FieldErrors = Partial<Record<'title' | 'description' | 'date' | 'time', string>>

export function TaskForm({ task, initialDate, onSave, onCancel }: TaskFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError('')

    const formData = new FormData(event.currentTarget)
    const fields = {
      title: formData.get('title'),
      description: formData.get('description'),
      date: formData.get('date'),
      time: formData.get('time'),
    }

    setIsSaving(true)
    try {
      await onSave(fields as TaskFields)
    } catch (error) {
      if (error instanceof TaskValidationError) {
        setErrors((current) => ({ ...current, [error.field]: error.message }))
      } else {
        setFormError('Não foi possível salvar a tarefa. Tente novamente.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">AGENDA KAMBAM</p>
          <h2 id="task-dialog-title">{task ? 'Editar tarefa' : 'Nova tarefa'}</h2>
        </div>
        <button
          className="icon-button dialog-close"
          type="button"
          onClick={onCancel}
          aria-label="Cancelar e fechar"
        >
          ×
        </button>
      </div>

      {formError && (
        <p className="form-error-banner" role="alert">
          {formError}
        </p>
      )}

      <label className="form-field" htmlFor="task-title">
        <span>
          Título <span className="required-mark">*</span>
        </span>
        <input
          autoFocus
          id="task-title"
          name="title"
          type="text"
          required
          defaultValue={task?.title ?? ''}
          placeholder="Ex.: Estudar React"
          maxLength={120}
          autoComplete="off"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
        />
        {errors.title && (
          <span className="field-error" id="task-title-error">
            {errors.title}
          </span>
        )}
      </label>

      <label className="form-field" htmlFor="task-description">
        <span>
          Descrição <span className="optional-label">(opcional)</span>
        </span>
        <textarea
          id="task-description"
          name="description"
          rows={3}
          defaultValue={task?.description ?? ''}
          placeholder="Adicione detalhes para lembrar depois"
          maxLength={2_000}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'task-description-error' : undefined}
        />
        {errors.description && (
          <span className="field-error" id="task-description-error">
            {errors.description}
          </span>
        )}
      </label>

      <div className="form-field-row">
        <label className="form-field" htmlFor="task-date">
          <span>
            Data <span className="required-mark">*</span>
          </span>
          <input
            id="task-date"
            name="date"
            type="date"
            required
            defaultValue={task?.date ?? initialDate}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? 'task-date-error' : undefined}
          />
          {errors.date && (
            <span className="field-error" id="task-date-error">
              {errors.date}
            </span>
          )}
        </label>

        <label className="form-field" htmlFor="task-time">
          <span>
            Horário <span className="required-mark">*</span>
          </span>
          <input
            id="task-time"
            name="time"
            type="time"
            required
            defaultValue={task?.time ?? ''}
            aria-invalid={Boolean(errors.time)}
            aria-describedby={errors.time ? 'task-time-error' : undefined}
          />
          {errors.time && (
            <span className="field-error" id="task-time-error">
              {errors.time}
            </span>
          )}
        </label>
      </div>

      {!task && (
        <p className="initial-status">
          <span className="status-dot status-todo" aria-hidden="true" />A fazer{' '}
          <span>· Toda tarefa começa pendente</span>
        </p>
      )}

      <div className="form-actions">
        <button className="button-secondary" type="button" onClick={onCancel}>
          Cancelar
        </button>
        <button className="button-primary" type="submit" disabled={isSaving}>
          {isSaving ? 'Salvando…' : task ? 'Salvar alterações' : 'Salvar tarefa'}
        </button>
      </div>
    </form>
  )
}
