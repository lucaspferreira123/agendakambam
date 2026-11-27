import { useEffect, useRef } from 'react'
import type { RestoreSummary } from '../../application/backup/taskBackup'

interface RestorePreviewDialogProps {
  fileName: string
  summary: RestoreSummary
  isImporting: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function RestorePreviewDialog({
  fileName,
  summary,
  isImporting,
  onConfirm,
  onCancel,
}: RestorePreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      className="confirm-dialog restore-dialog"
      ref={dialogRef}
      aria-labelledby="restore-dialog-title"
      aria-describedby="restore-dialog-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!isImporting) onCancel()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isImporting) onCancel()
      }}
    >
      <span className="confirm-symbol" aria-hidden="true">
        ↑
      </span>
      <p className="eyebrow">RESTAURAR BACKUP</p>
      <h2 id="restore-dialog-title">Revisar importação</h2>
      <p className="restore-file-name">{fileName}</p>
      <div className="restore-summary" id="restore-dialog-description">
        <div>
          <strong>{summary.added}</strong>
          <span>novas tarefas serão adicionadas</span>
        </div>
        <div>
          <strong>{summary.replaced}</strong>
          <span>tarefas existentes serão substituídas</span>
        </div>
      </div>
      <p className="restore-warning">
        As alterações só serão aplicadas depois de confirmar. O arquivo inválido ou o
        cancelamento não altera suas tarefas.
      </p>
      <div className="form-actions">
        <button
          className="button-secondary"
          type="button"
          disabled={isImporting}
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button
          className="button-primary"
          type="button"
          disabled={isImporting}
          onClick={onConfirm}
        >
          {isImporting ? 'Importando…' : 'Confirmar importação'}
        </button>
      </div>
    </dialog>
  )
}
