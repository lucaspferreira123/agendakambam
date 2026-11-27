import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  createTaskBackup,
  getRestoreSummary,
  parseTaskBackupJson,
  restoreTaskBackup,
  type RestoreSummary,
} from '../../application/backup/taskBackup'
import { notifyTasksChanged } from '../../application/tasks/taskEvents'
import { getLocalCivilDate } from '../../domain/task/dates'
import { IndexedDbTaskRepository } from '../../infrastructure/persistence/IndexedDbTaskRepository'
import { RestorePreviewDialog } from './RestorePreviewDialog'

interface PendingRestore {
  fileName: string
  tasks: ReturnType<typeof parseTaskBackupJson>['tasks']
  summary: RestoreSummary
}

export function BackupActions() {
  const repository = useMemo(() => new IndexedDbTaskRepository(), [])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingRestore, setPendingRestore] = useState<PendingRestore | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackIsError, setFeedbackIsError] = useState(false)

  async function handleExport() {
    setIsWorking(true)
    setFeedback('')
    try {
      const backup = await createTaskBackup(repository)
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = `agenda-kambam-backup-${getLocalCivilDate()}.json`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
      setFeedback('Backup exportado.')
      setFeedbackIsError(false)
    } catch {
      setFeedback('Não foi possível exportar as tarefas.')
      setFeedbackIsError(true)
    } finally {
      setIsWorking(false)
    }
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setIsWorking(true)
    setFeedback('')
    try {
      const backup = parseTaskBackupJson(await file.text())
      const existingTasks = await repository.listAll()
      setPendingRestore({
        fileName: file.name,
        tasks: backup.tasks,
        summary: getRestoreSummary(backup.tasks, existingTasks),
      })
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : 'Não foi possível ler o arquivo de backup.',
      )
      setFeedbackIsError(true)
    } finally {
      setIsWorking(false)
    }
  }

  async function handleConfirmRestore() {
    if (!pendingRestore) return

    setIsWorking(true)
    try {
      const result = await restoreTaskBackup(repository, pendingRestore.tasks)
      setPendingRestore(null)
      setFeedback(
        `Backup restaurado: ${result.added} adicionadas e ${result.replaced} substituídas.`,
      )
      setFeedbackIsError(false)
      notifyTasksChanged()
    } catch {
      setPendingRestore(null)
      setFeedback('A restauração falhou. Nenhuma alteração parcial foi mantida.')
      setFeedbackIsError(true)
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <>
      <button
        className="menu-action"
        type="button"
        disabled={isWorking}
        onClick={() => void handleExport()}
      >
        <span aria-hidden="true">↓</span> Exportar tarefas
      </button>
      <button
        className="menu-action"
        type="button"
        disabled={isWorking}
        onClick={() => fileInputRef.current?.click()}
      >
        <span aria-hidden="true">↑</span> Restaurar backup
      </button>
      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="application/json,.json"
        aria-label="Selecionar arquivo JSON de backup"
        onChange={(event) => void handleFileSelected(event)}
      />
      <p
        className={`popover-note${feedbackIsError ? ' is-error' : ''}`}
        role={feedbackIsError ? 'alert' : 'status'}
        aria-live="polite"
      >
        {isWorking
          ? 'Processando backup…'
          : feedback || 'O backup fica salvo no arquivo baixado.'}
      </p>

      {pendingRestore && (
        <RestorePreviewDialog
          fileName={pendingRestore.fileName}
          summary={pendingRestore.summary}
          isImporting={isWorking}
          onConfirm={() => void handleConfirmRestore()}
          onCancel={() => setPendingRestore(null)}
        />
      )}
    </>
  )
}
