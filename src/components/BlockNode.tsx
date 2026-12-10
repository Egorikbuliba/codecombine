import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import type { AppNode, FontFamily } from '../types'
import { useBoardContext } from './BoardContext'

const fontMap: Record<FontFamily, string> = {
  sans: '"Inter", system-ui, sans-serif',
  mono: '"JetBrains Mono", Consolas, monospace',
  serif: 'Georgia, "Times New Roman", serif',
}

export function BlockNode({ id, data, selected }: NodeProps<AppNode>) {
  const {
    updateNodeData,
    editingNodeId,
    setEditingNodeId,
    connectFrom,
    startConnect,
    openNodeMenu,
  } = useBoardContext()

  const editing = editingNodeId === id
  const shape = data.shape ?? 'rectangle'
  const tone = data.tone ?? 'dark'
  const fontSize = data.fontSize ?? 14
  const fontFamily = data.fontFamily ?? 'sans'
  const highlighted = Boolean(data.highlighted)

  return (
    <div
      className={[
        'block-node',
        `shape-${shape}`,
        `tone-${tone}`,
        selected ? 'is-selected' : '',
        editing ? 'is-editing' : '',
        highlighted ? 'is-highlighted' : '',
        connectFrom === id ? 'is-connect-source' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          '--block-font-size': `${fontSize}px`,
          '--block-font-family': fontMap[fontFamily],
        } as React.CSSProperties
      }
      onContextMenu={(event) => openNodeMenu(event, id)}
      onDoubleClick={(event) => {
        event.stopPropagation()
        setEditingNodeId(id)
      }}
    >
      <div className="block-shape">
        <div className="block-body">
          {editing ? (
            <div
              className="block-editor nodrag nopan"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => event.stopPropagation()}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setEditingNodeId(null)
                }
              }}
            >
              <input
                className="block-title-input"
                value={String(data.title ?? '')}
                placeholder="Заголовок"
                autoFocus
                onChange={(event) => updateNodeData(id, { title: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingNodeId(null)
                }}
              />
              <textarea
                className="block-text-input"
                value={String(data.text ?? '')}
                placeholder="Напиши мысль"
                onChange={(event) => updateNodeData(id, { text: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingNodeId(null)
                }}
              />
            </div>
          ) : (
            <>
              <div className="block-title">{String(data.title || 'Без названия')}</div>
              {data.text ? <div className="block-text">{String(data.text)}</div> : null}
            </>
          )}
        </div>
      </div>

      <NodeResizer
        minWidth={150}
        minHeight={80}
        isVisible={selected && !editing}
        lineClassName="node-resize-line"
        handleClassName="node-resize-handle"
      />

      {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
        <Handle
          key={side}
          id={side}
          type="source"
          position={
            side === 'left'
              ? Position.Left
              : side === 'right'
                ? Position.Right
                : side === 'top'
                  ? Position.Top
                  : Position.Bottom
          }
          className="flow-handle"
          onClick={(event) => {
            event.stopPropagation()
            if (connectFrom === null) startConnect(id)
          }}
        />
      ))}
    </div>
  )
}
