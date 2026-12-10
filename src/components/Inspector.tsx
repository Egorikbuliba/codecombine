import { useRef } from 'react'
import type { AppEdge, AppNode, EdgeData, FontFamily, NodeData, Shape, Tone } from '../types'
import { BLOCK_COLORS, EDGE_COLORS, FONTS, SHAPES, TONES } from '../types'
import { CircleIcon, DiamondIcon, EyeIcon, EyeOffIcon, LinkIcon, SquareIcon, TriangleIcon, XIcon } from './Icons'
import { VoiceNotePlayer } from './VoiceNotePlayer'

interface InspectorProps {
  node: AppNode | null
  edge: AppEdge | null
  onUpdateNode: (id: string, patch: Partial<NodeData>) => void
  onDeleteNode: (id: string) => void
  onDuplicateNode: (id: string) => void
  onUngroup: (id: string) => void
  onUpdateEdge: (id: string, patch: Partial<EdgeData>) => void
  onDeleteEdge: (id: string) => void
  onClose: () => void
}

const SYMBOLS = [
  '→', '←', '↑', '↓', '◆', '◇', '●', '○', '■', '□', '★', '☆',
  '✓', '✕', '!', '?', '⚡', '🔥', '💡', '📌', '📎', '⚠', '✅', '❌',
  '🧠', '🚀', '📈', '📉', '🎯', '🕒', '🔗', '🔒', '💬', '📝', '📊', '🧩',
  '⚙', '☕', '⚑', '※', '∞', '≈', '±', '×', '÷', '↔', '⇄', '⟶',
]

function ShapeIcon({ shape }: { shape: Shape }) {
  if (shape === 'circle') return <CircleIcon size={15} />
  if (shape === 'diamond') return <DiamondIcon size={15} />
  if (shape === 'triangle') return <TriangleIcon size={15} />
  return <SquareIcon size={15} />
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="inspector-section">
      <div className="inspector-section-title">
        <span>{title}</span>
      </div>
      <div className="inspector-section-body">{children}</div>
    </section>
  )
}

function ColorField({
  label,
  value,
  fallback,
  onChange,
  onReset,
}: {
  label: string
  value?: string
  fallback: string
  onChange: (value: string) => void
  onReset: () => void
}) {
  const safeValue = value && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
  return (
    <div className="color-field">
      <span>{label}</span>
      <input
        type="color"
        value={safeValue}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
      />
      <span className="color-field-value">{value ?? 'по теме'}</span>
      <button type="button" className="mini-reset" onClick={onReset} aria-label={`Сбросить ${label}`}>
        <XIcon size={11} />
      </button>
    </div>
  )
}

export function Inspector({
  node,
  edge,
  onUpdateNode,
  onDeleteNode,
  onDuplicateNode,
  onUngroup,
  onUpdateEdge,
  onDeleteEdge,
  onClose,
}: InspectorProps) {
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const titleRef = useRef<HTMLInputElement | null>(null)

  if (!node && !edge) return null

  const insertSnippet = (snippet: string, target: 'text' | 'title' = 'text') => {
    if (!node) return
    const field = target === 'text' ? textRef.current : titleRef.current
    const current = String(target === 'text' ? node.data.text ?? '' : node.data.title ?? '')
    const start = field?.selectionStart ?? current.length
    const end = field?.selectionEnd ?? current.length
    const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`
    onUpdateNode(node.id, target === 'text' ? { text: next } : { title: next })
    window.requestAnimationFrame(() => {
      if (!field) return
      field.focus()
      const cursor = start + snippet.length
      field.setSelectionRange(cursor, cursor)
    })
  }

  const insertLink = () => {
    if (!node) return
    const field = textRef.current
    const current = String(node.data.text ?? '')
    const start = field?.selectionStart ?? current.length
    const end = field?.selectionEnd ?? current.length
    const label = current.slice(start, end) || 'ссылка'
    const answer = window.prompt('Адрес ссылки', 'https://')
    if (!answer) return
    const trimmed = answer.trim()
    const safe = /^(https?:\/\/|mailto:)/i.test(trimmed)
      ? trimmed
      : `https://${trimmed.replace(/^\/+/, '')}`
    insertSnippet(`[${label}](${safe})`)
  }

  return (
    <aside className="inspector" aria-label="Настройки">
      <div className="inspector-head">
        <div>
          <span className="eyebrow">{node?.type === 'group' ? 'Группа' : edge ? 'Связь' : 'Блок'}</span>
          <h2>{node ? String(node.data.title || 'Без названия') : 'Настройки связи'}</h2>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Закрыть настройки">
          <XIcon size={16} />
        </button>
      </div>

      {node ? (
        <div className="inspector-body">
          {node.type === 'group' ? (
            <>
              <label className="field">
                <span>Название группы</span>
                <input
                  value={String(node.data.title ?? '')}
                  onChange={(event) => onUpdateNode(node.id, { title: event.target.value })}
                />
              </label>
              <p className="hint">Группа двигается вместе с блоками внутри.</p>
              <button type="button" className="button button-ghost" onClick={() => onUngroup(node.id)}>
                Разгруппировать
              </button>
              <button type="button" className="button button-danger" onClick={() => onDeleteNode(node.id)}>
                Удалить группу
              </button>
            </>
          ) : (
            <>
              <Section title="Контент">
                <label className="field">
                  <span>Заголовок</span>
                  <input
                    ref={titleRef}
                    value={String(node.data.title ?? '')}
                    onChange={(event) => onUpdateNode(node.id, { title: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Текст</span>
                  <textarea
                    ref={textRef}
                    rows={5}
                    value={String(node.data.text ?? '')}
                    onChange={(event) => onUpdateNode(node.id, { text: event.target.value })}
                  />
                </label>
                <div className="text-tools">
                  <button type="button" className="chip-button" onClick={insertLink}>
                    <LinkIcon size={13} />
                    Ссылка в тексте
                  </button>
                  <span className="hint hint-inline">Выдели слово и нажми, чтобы вставить ссылку.</span>
                </div>
                <details className="symbols-box">
                  <summary>Символы и эмодзи</summary>
                  <div className="symbols-grid">
                    {SYMBOLS.map((symbol) => (
                      <button
                        key={symbol}
                        type="button"
                        className="symbol-button"
                        onClick={() => insertSnippet(symbol)}
                        title={`Вставить ${symbol}`}
                      >
                        {symbol}
                      </button>
                    ))}
                  </div>
                </details>
              </Section>

              <Section title="Типографика">
                <div className="field-row">
                  <label className="field">
                    <span>Шрифт</span>
                    <select
                      value={node.data.fontFamily ?? 'sans'}
                      onChange={(event) =>
                        onUpdateNode(node.id, { fontFamily: event.target.value as FontFamily })
                      }
                    >
                      {FONTS.map((font) => (
                        <option key={font.value} value={font.value}>
                          {font.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Размер</span>
                    <input
                      type="number"
                      min={9}
                      max={72}
                      value={node.data.fontSize ?? 14}
                      onChange={(event) =>
                        onUpdateNode(node.id, { fontSize: Number(event.target.value) || 14 })
                      }
                    />
                  </label>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={Boolean(node.data.bold)}
                    onChange={(event) => onUpdateNode(node.id, { bold: event.target.checked })}
                  />
                  <span>Жирный текст</span>
                </label>
              </Section>

              <Section title="Форма и заливка">
                <div className="shape-grid">
                  {SHAPES.map((shape) => (
                    <button
                      key={shape.value}
                      type="button"
                      className={`shape-button ${(node.data.shape ?? 'rectangle') === shape.value ? 'is-active' : ''}`}
                      onClick={() => onUpdateNode(node.id, { shape: shape.value })}
                      title={shape.label}
                      aria-label={shape.label}
                    >
                      <ShapeIcon shape={shape.value} />
                    </button>
                  ))}
                </div>
                <div className="segmented">
                  {TONES.map((tone) => (
                    <button
                      key={tone.value}
                      type="button"
                      className={`segment ${(node.data.tone ?? 'dark') === tone.value ? 'is-active' : ''}`}
                      onClick={() => onUpdateNode(node.id, { tone: tone.value as Tone })}
                    >
                      {tone.label}
                    </button>
                  ))}
                </div>
                <div className="swatch-row">
                  {BLOCK_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`swatch ${node.data.background === color ? 'is-active' : ''}`}
                      style={{ background: color }}
                      onClick={() => onUpdateNode(node.id, { background: color })}
                      aria-label={`Заливка ${color}`}
                    />
                  ))}
                </div>
                <ColorField
                  label="Свой фон"
                  value={node.data.background}
                  fallback="#0f0f13"
                  onChange={(background) => onUpdateNode(node.id, { background })}
                  onReset={() => onUpdateNode(node.id, { background: undefined })}
                />
                <ColorField
                  label="Обводка"
                  value={node.data.borderColor}
                  fallback="#2b2b31"
                  onChange={(borderColor) => onUpdateNode(node.id, { borderColor })}
                  onReset={() => onUpdateNode(node.id, { borderColor: undefined })}
                />
                <label className="range-field">
                  <span>Скругление</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.min(node.data.radius ?? 0, 100)}
                    onChange={(event) => onUpdateNode(node.id, { radius: Number(event.target.value) })}
                  />
                  <b>
                    {node.data.radius === undefined
                      ? '0'
                      : node.data.radius >= 100
                        ? 'макс'
                        : `${node.data.radius}px`}
                  </b>
                </label>
                <button
                  type="button"
                  className="chip-button"
                  onClick={() => onUpdateNode(node.id, { radius: undefined })}
                >
                  Вернуть прямые углы
                </button>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={Boolean(node.data.hideTitle)}
                    onChange={(event) => onUpdateNode(node.id, { hideTitle: event.target.checked })}
                  />
                  <span>Скрыть заголовок блока</span>
                </label>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={Boolean(node.data.highlighted)}
                    onChange={(event) => onUpdateNode(node.id, { highlighted: event.target.checked })}
                  />
                  <span>Инвертировать блок</span>
                </label>
              </Section>

              <Section title="Экспорт">
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={Boolean(node.data.excludeFromExport)}
                    onChange={(event) =>
                      onUpdateNode(node.id, { excludeFromExport: event.target.checked })
                    }
                  />
                  <span className="toggle-with-icon">
                    {node.data.excludeFromExport ? <EyeOffIcon size={14} /> : <EyeIcon size={14} />}
                    {node.data.excludeFromExport ? 'Исключён из экспорта' : 'Попадёт в экспорт'}
                  </span>
                </label>
                <p className="hint">Скрытые блоки остаются на доске, но не попадают в текст и Mermaid.</p>
              </Section>

              <Section title="Голос">
                {node.data.audio ? (
                  <VoiceNotePlayer
                    audio={node.data.audio}
                    onDelete={() => onUpdateNode(node.id, { audio: undefined })}
                  />
                ) : (
                  <p className="hint">Наведи на блок и нажми микрофон, чтобы записать заметку прямо в карточку.</p>
                )}
              </Section>

              <div className="inspector-actions">
                <button type="button" className="button button-ghost" onClick={() => onDuplicateNode(node.id)}>
                  Дублировать
                </button>
                <button type="button" className="button button-danger" onClick={() => onDeleteNode(node.id)}>
                  Удалить
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      {edge ? (
        <div className="inspector-body">
          <label className="field">
            <span>Подпись связи</span>
            <input
              value={String(edge.data?.label ?? '')}
              placeholder="Например, доход"
              onChange={(event) => onUpdateEdge(edge.id, { label: event.target.value })}
            />
          </label>

          <div className="field">
            <span>Цвет</span>
            <div className="color-row">
              {EDGE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`color-dot ${(edge.data?.color ?? EDGE_COLORS[2]) === color ? 'is-active' : ''}`}
                  style={{ background: color }}
                  onClick={() => onUpdateEdge(edge.id, { color })}
                  aria-label={`Цвет ${color}`}
                />
              ))}
            </div>
          </div>

          <button type="button" className="button button-danger" onClick={() => onDeleteEdge(edge.id)}>
            Удалить связь
          </button>
        </div>
      ) : null}
    </aside>
  )
}
