import { useEffect, useRef, useState } from 'react'
import Dialog from './Dialog'

interface NewScriptDialogProps {
  open: boolean
  onClose: () => void
  onCreate: (title: string) => void
}

export function NewScriptDialog({ open, onClose, onCreate }: NewScriptDialogProps) {
  const [title, setTitle] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setTitle('')
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [open])

  function submit() {
    onCreate(title.trim() || 'Untitled Screenplay')
  }

  return (
    <Dialog
      open={open}
      title="New screenplay"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit}>
            Start writing
          </button>
        </>
      }
    >
      <label className="field-label" htmlFor="new-script-title">
        Working title
      </label>
      <input
        id="new-script-title"
        ref={inputRef}
        className="text-input"
        value={title}
        placeholder="Untitled Screenplay"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            submit()
          }
        }}
      />
      <p className="field-hint">
        A title page and first scene are created for you. You can rename the draft any time.
      </p>
    </Dialog>
  )
}

interface DeleteScriptDialogProps {
  open: boolean
  scriptTitle: string
  onClose: () => void
  onConfirm: () => void
}

export function DeleteScriptDialog({
  open,
  scriptTitle,
  onClose,
  onConfirm,
}: DeleteScriptDialogProps) {
  return (
    <Dialog
      open={open}
      title="Delete this draft?"
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Keep it
          </button>
          <button className="btn danger" onClick={onConfirm}>
            Delete draft
          </button>
        </>
      }
    >
      <p className="dialog-text">
        <strong>{scriptTitle || 'Untitled Screenplay'}</strong> will be removed from this browser.
        This can't be undone.
      </p>
      <p className="field-hint">
        If you want a backup first, close this dialog and use “Download .fountain” inside the
        editor.
      </p>
    </Dialog>
  )
}
