import type { AppEdge, AppNode, EdgeData, FontFamily, NodeData, Shape, Tone } from '../types'
import { EDGE_COLORS, FONTS, SHAPES, TONES } from '../types'
import { CircleIcon, DiamondIcon, SquareIcon, TriangleIcon, XIcon } from './Icons'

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

function ShapeIcon({ shape }: { shape: Shape }) {
  if (shape === 'circle') return <CircleIcon size={15} />
  if (shape === 'diamond') return <DiamondIcon size={15} />
  if (shape === 'triangle') return <TriangleIcon size={15} />
  return <SquareIcon size={15} />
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
  if (!node && !edge) return null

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
          <label className="field">
            <span>Название</span>
            <input
              value={String(node.data.title ?? '')}
              onChange={(event) => onUpdateNode(node.id, { title: event.target.value })}
            />
          </label>

          {node.type === 'group' ? (
            <>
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
              <label className="field">
                <span>Текст</span>
                <textarea
                  rows={5}
                  value={String(node.data.text ?? '')}
                  onChange={(event) => onUpdateNode(node.id, { text: event.target.value })}
                />
              </label>

              <div className="field">
                <span>Форма</span>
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
              </div>

              <div className="field">
                <span>Заливка</span>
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
              </div>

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
                    min={10}
                    max={40}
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
                  checked={Boolean(node.data.highlighted)}
                  onChange={(event) => onUpdateNode(node.id, { highlighted: event.target.checked })}
                />
                <span>Выделить блок</span>
              </label>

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
