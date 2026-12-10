import type { Board } from '../types'
import { absolutePosition, boundsOf, nodeHeight, nodeWidth } from '../lib/layout'
import { blockCountLabel, formatDate } from '../lib/format'
import { CopyIcon, PenIcon, PlusIcon, TrashIcon } from './Icons'
import { PixelLogo } from './PixelLogo'

function MiniPreview({ board }: { board: Board }) {
  const nodes = board.nodes
  const blocks = nodes.filter((node) => node.type !== 'group')
  const groups = nodes.filter((node) => node.type === 'group')

  if (nodes.length === 0) {
    return (
      <div className="mini-empty" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    )
  }

  const bounds = boundsOf(nodes)
  const pad = 12
  const scale = Math.min(
    (320 - pad * 2) / Math.max(bounds.width, 1),
    (156 - pad * 2) / Math.max(bounds.height, 1),
    1,
  )
  const offsetX = (320 - bounds.width * scale) / 2 - bounds.x * scale
  const offsetY = (156 - bounds.height * scale) / 2 - bounds.y * scale

  const rectFor = (node: Board['nodes'][number]) => {
    const position = absolutePosition(node, nodes)
    return {
      x: position.x * scale + offsetX,
      y: position.y * scale + offsetY,
      width: nodeWidth(node) * scale,
      height: nodeHeight(node) * scale,
    }
  }

  return (
    <svg className="mini-preview" viewBox="0 0 320 156" aria-hidden="true">
      {groups.map((group) => {
        const rect = rectFor(group)
        return (
          <rect
            key={group.id}
            x={rect.x}
            y={rect.y}
            width={rect.width}
            height={rect.height}
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeDasharray="3 3"
          />
        )
      })}
      {blocks.map((block) => {
        const rect = rectFor(block)
        const highlighted = block.data.highlighted
        const tone = block.data.tone ?? 'dark'
        return (
          <rect
            key={block.id}
            x={rect.x}
            y={rect.y}
            width={Math.max(rect.width, 8)}
            height={Math.max(rect.height, 5)}
            rx={1}
            fill={highlighted ? '#f2f2ef' : tone === 'light' ? '#bdbdb9' : tone === 'outline' ? 'transparent' : '#2b2b2b'}
            stroke={tone === 'outline' ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.12)'}
            strokeWidth={1}
          />
        )
      })}
    </svg>
  )
}

interface BoardLibraryProps {
  boards: Board[]
  onOpen: (id: string) => void
  onCreate: () => void
  onRename: (id: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

export function BoardLibrary({ boards, onOpen, onCreate, onRename, onDuplicate, onDelete }: BoardLibraryProps) {
  const sorted = boards.slice().sort((a, b) => b.updatedAt - a.updatedAt)
  const totalBlocks = boards.reduce(
    (sum, board) => sum + board.nodes.filter((node) => node.type !== 'group').length,
    0,
  )
  const totalEdges = boards.reduce((sum, board) => sum + board.edges.length, 0)

  return (
    <div className="library">
      <header className="library-hero">
        <div className="library-title">
          <span className="eyebrow brand-eyebrow">
            <PixelLogo size={14} />
            CodeCombine · Workspace
          </span>
          <h1>Мои дашборды</h1>
          <p>Собери схему из блоков и связей. Потом выгрузи её текстом для ИИ.</p>
        </div>
        <button type="button" className="button button-light" onClick={onCreate}>
          <PlusIcon size={16} />
          Новый дашборд
        </button>
      </header>

      <div className="stats-row">
        <div className="stat">
          <strong>{boards.length}</strong>
          <span>{boards.length === 1 ? 'дашборд' : 'дашбордов'}</span>
        </div>
        <div className="stat">
          <strong>{totalBlocks}</strong>
          <span>{blockCountLabel(totalBlocks).replace(/^\d+\s/, '')}</span>
        </div>
        <div className="stat">
          <strong>{totalEdges}</strong>
          <span>{totalEdges === 1 ? 'связь' : 'связей'}</span>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="library-empty">
          <div className="empty-graphic" aria-hidden="true">
            <span className="empty-node empty-node-a" />
            <span className="empty-node empty-node-b" />
            <span className="empty-line" />
          </div>
          <span className="eyebrow">Пусто</span>
          <h2>Создай первый дашборд</h2>
          <p>Внутри будут блоки, стрелки и группы. Экспорт соберёт всё в текст.</p>
          <button type="button" className="button button-light" onClick={onCreate}>
            <PlusIcon size={16} />
            Создать дашборд
          </button>
        </div>
      ) : (
        <div className="board-grid">
          {sorted.map((board) => (
            <article key={board.id} className="board-card">
              <button
                type="button"
                className="board-card-main"
                onClick={() => onOpen(board.id)}
                aria-label={`Открыть ${board.name}`}
              >
                <div className="board-card-preview">
                  <MiniPreview board={board} />
                </div>
                <div className="board-card-info">
                  <h2>{board.name}</h2>
                  <p>
                    {blockCountLabel(board.nodes.filter((node) => node.type !== 'group').length)}
                    <span className="dot-sep">·</span>
                    {board.edges.length} {board.edges.length === 1 ? 'связь' : 'связей'}
                    <span className="dot-sep">·</span>
                    {formatDate(board.updatedAt)}
                  </p>
                </div>
              </button>
              <div className="board-card-actions">
                <button
                  type="button"
                  className="icon-button"
                  title="Переименовать"
                  aria-label={`Переименовать ${board.name}`}
                  onClick={() => onRename(board.id)}
                >
                  <PenIcon size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  title="Дублировать"
                  aria-label={`Дублировать ${board.name}`}
                  onClick={() => onDuplicate(board.id)}
                >
                  <CopyIcon size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  title="Удалить"
                  aria-label={`Удалить ${board.name}`}
                  onClick={() => onDelete(board.id)}
                >
                  <TrashIcon size={15} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <footer className="library-footer">
        <span className="footer-brand">
          <PixelLogo size={12} />
          CodeCombine
        </span>
        <span>Локально в браузере</span>
        <span>2026</span>
      </footer>
    </div>
  )
}
