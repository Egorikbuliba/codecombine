import type { Board } from '../types'
import { absolutePosition, boundsOf, nodeHeight, nodeWidth } from '../lib/layout'
import { blockCountLabel, formatDate } from '../lib/format'
import { CopyIcon, DownloadIcon, PenIcon, PlusIcon, TrashIcon } from './Icons'
import { PixelLogo } from './PixelLogo'

function MiniPreview({ board }: { board: Board }) {
  const nodes = board.nodes
  const blocks = nodes.filter((node) => node.type !== 'group')
  const groups = nodes.filter((node) => node.type === 'group')
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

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

  const rects = new Map<string, { x: number; y: number; width: number; height: number }>()
  for (const node of nodes) rects.set(node.id, rectFor(node))

  const markerId = `preview-arrow-${board.id.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const edgeGeometry = (sourceId: string, targetId: string, index: number) => {
    const source = rects.get(sourceId)
    const target = rects.get(targetId)
    if (!source || !target) return null
    const fromX = source.x + source.width / 2
    const fromY = source.y + source.height / 2
    const toX = target.x + target.width / 2
    const toY = target.y + target.height / 2
    const dx = toX - fromX
    const dy = toY - fromY
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return null
    const sourceT = Math.min(
      dx !== 0 ? source.width / 2 / Math.abs(dx) : Number.POSITIVE_INFINITY,
      dy !== 0 ? source.height / 2 / Math.abs(dy) : Number.POSITIVE_INFINITY,
    )
    const targetT = Math.min(
      dx !== 0 ? target.width / 2 / Math.abs(dx) : Number.POSITIVE_INFINITY,
      dy !== 0 ? target.height / 2 / Math.abs(dy) : Number.POSITIVE_INFINITY,
    )
    return {
      x1: fromX + dx * sourceT,
      y1: fromY + dy * sourceT,
      x2: toX - dx * targetT,
      y2: toY - dy * targetT,
      path: `M ${fromX + dx * sourceT} ${fromY + dy * sourceT} L ${toX - dx * targetT} ${toY - dy * targetT}`,
      index,
    }
  }

  const edgeLines = board.edges
    .map((edge, index) => edgeGeometry(edge.source, edge.target, index))
    .filter((edge): edge is NonNullable<typeof edge> => Boolean(edge))

  return (
    <svg className="mini-preview" viewBox="0 0 320 156" aria-hidden="true">
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 6 6"
          refX="5"
          refY="3"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0 0L6 3L0 6Z" fill="rgba(245,245,242,0.42)" />
        </marker>
      </defs>

      {groups.map((group) => {
        const rect = rects.get(group.id)
        if (!rect) return null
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

      {edgeLines.map((edge) => (
        <g key={`edge-${edge.index}`}>
          <line
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke="rgba(245,245,242,0.3)"
            strokeWidth={1}
            markerEnd={`url(#${markerId})`}
          />
          {!reduced ? (
            <circle r="1.5" fill="#f5f5f2" opacity="0.68">
              <animateMotion
                dur={`${6 + edge.index * 1.3}s`}
                repeatCount="indefinite"
                path={edge.path}
              />
            </circle>
          ) : null}
        </g>
      ))}

      {blocks.map((block) => {
        const rect = rects.get(block.id)
        if (!rect) return null
        const highlighted = block.data.highlighted
        const tone = block.data.tone ?? 'dark'
        const hasNotes = (block.data.audioNotes?.length ?? 0) > 0
        const width = Math.max(rect.width, 8)
        const height = Math.max(rect.height, 5)
        return (
          <g key={block.id}>
            <rect
              x={rect.x}
              y={rect.y}
              width={width}
              height={height}
              rx={1}
              fill={
                highlighted
                  ? '#f2f2ef'
                  : tone === 'light'
                    ? '#bdbdb9'
                    : tone === 'outline'
                      ? 'transparent'
                      : '#1b1b20'
              }
              stroke={tone === 'outline' ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.24)'}
              strokeWidth={1}
            />
            {width > 18 && height > 10 ? (
              <>
                <rect
                  x={rect.x + 4}
                  y={rect.y + 4}
                  width={Math.min(width * 0.52, 30)}
                  height={2}
                  fill={highlighted || tone === 'light' ? 'rgba(11,11,13,0.55)' : 'rgba(245,245,242,0.46)'}
                />
                {height > 18 ? (
                  <>
                    <rect
                      x={rect.x + 4}
                      y={rect.y + 9}
                      width={Math.min(width * 0.7, 42)}
                      height={1.5}
                      fill={highlighted || tone === 'light' ? 'rgba(11,11,13,0.3)' : 'rgba(245,245,242,0.18)'}
                    />
                    <rect
                      x={rect.x + 4}
                      y={rect.y + 13}
                      width={Math.min(width * 0.48, 30)}
                      height={1.5}
                      fill={highlighted || tone === 'light' ? 'rgba(11,11,13,0.3)' : 'rgba(245,245,242,0.18)'}
                    />
                  </>
                ) : null}
              </>
            ) : null}
            {hasNotes && width > 10 && height > 8 ? (
              <circle
                cx={rect.x + width - 4}
                cy={rect.y + height - 4}
                r={1.4}
                fill={highlighted || tone === 'light' ? 'rgba(11,11,13,0.6)' : 'rgba(245,245,242,0.55)'}
              />
            ) : null}
          </g>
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
  onExport: (id: string) => void
  onDelete: (id: string) => void
}

export function BoardLibrary({
  boards,
  onOpen,
  onCreate,
  onRename,
  onDuplicate,
  onExport,
  onDelete,
}: BoardLibraryProps) {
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
            CodeCombine / Workspace
          </span>
          <h1>Мои дашборды</h1>
          <p>Собери схему из блоков и связей. Потом выгрузи её текстом для ИИ.</p>
        </div>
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
                  data-label="Переименовать"
                  aria-label={`Переименовать ${board.name}`}
                  onClick={() => onRename(board.id)}
                >
                  <PenIcon size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  title="Дублировать"
                  data-label="Дублировать"
                  aria-label={`Дублировать ${board.name}`}
                  onClick={() => onDuplicate(board.id)}
                >
                  <CopyIcon size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  title="Экспорт для ИИ"
                  data-label="Экспорт для ИИ"
                  aria-label={`Экспорт для ИИ ${board.name}`}
                  onClick={() => onExport(board.id)}
                >
                  <DownloadIcon size={15} />
                </button>
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  title="Удалить"
                  data-label="Удалить"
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
        <span>2026</span>
      </footer>
    </div>
  )
}
