import { useEffect, useRef, useState } from 'react'
import { XIcon } from './Icons'

function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="modal-backdrop" onPointerDown={onClose}>
      <section
        className="small-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <header className="small-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Закрыть">
            <XIcon size={17} />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}

interface NameDialogProps {
  title: string
  label: string
  initialValue: string
  confirmLabel: string
  onConfirm: (value: string) => void
  onClose: () => void
}

export function NameDialog({
  title,
  label,
  initialValue,
  confirmLabel,
  onConfirm,
  onClose,
}: NameDialogProps) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const submit = () => {
    const clean = value.trim()
    if (!clean) return
    onConfirm(clean)
    onClose()
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div className="small-dialog-body">
        <label className="field">
          <span>{label}</span>
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
          />
        </label>
      </div>
      <footer className="small-dialog-actions">
        <button type="button" className="button button-ghost" onClick={onClose}>
          Отмена
        </button>
        <button type="button" className="button button-light" onClick={submit}>
          {confirmLabel}
        </button>
      </footer>
    </Modal>
  )
}

interface ConfirmDialogProps {
  title: string
  text: string
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({ title, text, confirmLabel, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="small-dialog-body">
        <p className="dialog-text">{text}</p>
      </div>
      <footer className="small-dialog-actions">
        <button type="button" className="button button-ghost" onClick={onClose}>
          Отмена
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={() => {
            onConfirm()
            onClose()
          }}
        >
          {confirmLabel}
        </button>
      </footer>
    </Modal>
  )
}
