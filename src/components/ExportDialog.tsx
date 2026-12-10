import { useEffect, useMemo, useState } from 'react'
import type { AppEdge, AppNode, Board } from '../types'
import { buildAiText, buildJson, buildMermaid, copyText, downloadText, safeFilename } from '../lib/export'
import { BracesIcon, CheckIcon, CopyIcon, DownloadIcon, FileTextIcon, XIcon } from './Icons'

type Tab = 'text' | 'mermaid' | 'json'

interface ExportDialogProps {
  board: Board
  nodes: AppNode[]
  edges: AppEdge[]
  onClose: () => void
}

const tabMeta: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'text', label: 'Текст для ИИ', icon: <FileTextIcon size={14} /> },
  { id: 'mermaid', label: 'Mermaid', icon: <BracesIcon size={14} /> },
  { id: 'json', label: 'JSON', icon: <BracesIcon size={14} /> },
]

export function ExportDialog({ board, nodes, edges, onClose }: ExportDialogProps) {
  const [tab, setTab] = useState<Tab>('text')
  const [copied, setCopied] = useState(false)

  const text = useMemo(() => buildAiText(board, nodes, edges), [board, nodes, edges])
  const mermaid = useMemo(() => buildMermaid(nodes, edges), [nodes, edges])
  const json = useMemo(() => buildJson(board, nodes, edges), [board, nodes, edges])
  const content = tab === 'text' ? text : tab === 'mermaid' ? mermaid : json

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    setCopied(false)
  }, [tab])

  const handleCopy = async () => {
    await copyText(content)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  const handleDownload = () => {
    const extension = tab === 'json' ? 'json' : tab === 'mermaid' ? 'mmd' : 'txt'
    downloadText(`${safeFilename(board.name)}.${extension}`, content)
  }

  return (
    <div className="modal-backdrop" onPointerDown={onClose}>
      <section
        className="export-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Экспорт дашборда"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <header className="export-head">
          <div>
            <span className="eyebrow">Экспорт</span>
            <h2>{board.name}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Закрыть">
            <XIcon size={18} />
          </button>
        </header>

        <div className="export-tabs" role="tablist">
          {tabMeta.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`export-tab ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        <pre className="export-code">
          <code>{content}</code>
        </pre>

        <footer className="export-actions">
          <span className="hint">
            {tab === 'text'
              ? 'Вставь этот текст в ChatGPT, Claude или другую модель.'
              : tab === 'mermaid'
                ? 'Схему можно вставить в Mermaid Live Editor.'
                : 'Полная резервная копия доски.'}
          </span>
          <div className="export-buttons">
            <button type="button" className="button button-ghost" onClick={handleCopy}>
              {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              {copied ? 'Скопировано' : 'Скопировать'}
            </button>
            <button type="button" className="button button-light" onClick={handleDownload}>
              <DownloadIcon size={15} />
              Скачать
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
