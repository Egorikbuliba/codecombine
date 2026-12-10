import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import type { AppNode } from '../types'
import { FONT_STACKS } from '../types'
import { renderRichText } from '../lib/richText'
import { useSound } from '../lib/sound'
import { useVoiceRecorder } from '../lib/useVoiceRecorder'
import { useBoardContext } from './BoardContext'
import { EyeIcon, EyeOffIcon, MicIcon, StopIcon } from './Icons'
import { VoiceNotePlayer } from './VoiceNotePlayer'

function readableInk(color: string | undefined): string | undefined {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return undefined
  const value = color.slice(1)
  const red = parseInt(value.slice(0, 2), 16)
  const green = parseInt(value.slice(2, 4), 16)
  const blue = parseInt(value.slice(4, 6), 16)
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
  return luminance > 0.56 ? '#0b0b0d' : '#f2f2ef'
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
  const { play } = useSound()
  const recorder = useVoiceRecorder((note) => updateNodeData(id, { audio: note }))

  const editing = editingNodeId === id
  const shape = data.shape ?? 'rectangle'
  const tone = data.tone ?? 'dark'
  const fontSize = data.fontSize ?? 14
  const fontFamily = data.fontFamily ?? 'sans'
  const highlighted = Boolean(data.highlighted)
  const bold = Boolean(data.bold)
  const hidden = Boolean(data.excludeFromExport)
  const radius =
    data.radius === undefined ? undefined : data.radius >= 100 ? 9999 : Math.max(0, data.radius)
  const background = data.background
  const ink = readableInk(background)

  const shapeStyle: React.CSSProperties = {}
  if (background) shapeStyle.background = background
  if (data.borderColor) shapeStyle.borderColor = data.borderColor
  if (radius !== undefined) shapeStyle.borderRadius = radius
  if (ink) shapeStyle.color = ink

  return (
    <div
      className={[
        'block-node',
        `shape-${shape}`,
        `tone-${tone}`,
        `kind-${data.kind === 'heading' ? 'heading' : 'block'}`,
        selected ? 'is-selected' : '',
        editing ? 'is-editing' : '',
        highlighted ? 'is-highlighted' : '',
        hidden ? 'is-excluded' : '',
        connectFrom === id ? 'is-connect-source' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          '--block-font-size': `${fontSize}px`,
          '--block-font-family': FONT_STACKS[fontFamily] ?? FONT_STACKS.sans,
          '--block-title-weight': bold ? '700' : '600',
          '--block-text-weight': bold ? '700' : '400',
          '--block-fill': background,
        } as React.CSSProperties
      }
      onContextMenu={(event) => openNodeMenu(event, id)}
      onDoubleClick={(event) => {
        event.stopPropagation()
        setEditingNodeId(id)
      }}
    >
      <div className="block-shape" style={shapeStyle}>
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
                placeholder={data.kind === 'heading' ? 'Подпись или ссылка' : 'Напиши мысль'}
                onChange={(event) => updateNodeData(id, { text: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingNodeId(null)
                }}
              />
            </div>
          ) : (
            <>
              {data.hideTitle ? null : (
                <div className="block-title">{renderRichText(String(data.title || 'Без названия'))}</div>
              )}
              {data.text ? <div className="block-text">{renderRichText(String(data.text))}</div> : null}
            </>
          )}

          {recorder.recording ? (
            <button
              type="button"
              className="record-status nodrag nopan"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation()
                recorder.stop()
                play('record')
              }}
            >
              <span className="record-dot" aria-hidden="true" />
              {recorder.seconds} с · стоп
              <StopIcon size={12} />
            </button>
          ) : null}

          {recorder.error ? <div className="voice-error">{recorder.error}</div> : null}

          {data.audio ? (
            <VoiceNotePlayer
              audio={data.audio}
              onDelete={() => updateNodeData(id, { audio: undefined })}
            />
          ) : null}
        </div>

        <div className="block-tools">
          <button
            type="button"
            className={`block-tool nodrag nopan ${hidden ? 'is-active' : ''}`}
            title={hidden ? 'Вернуть в экспорт' : 'Исключить из экспорта'}
            aria-label={hidden ? 'Вернуть в экспорт' : 'Исключить из экспорта'}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              updateNodeData(id, { excludeFromExport: !hidden })
              play('toggle')
            }}
          >
            {hidden ? <EyeOffIcon size={13} /> : <EyeIcon size={13} />}
          </button>
          <button
            type="button"
            className={`block-tool nodrag nopan ${recorder.recording ? 'is-recording' : ''}`}
            title={recorder.recording ? 'Остановить запись' : 'Записать голос'}
            aria-label={recorder.recording ? 'Остановить запись' : 'Записать голос'}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation()
              play('record')
              if (recorder.recording) recorder.stop()
              else void recorder.start()
            }}
          >
            {recorder.recording ? <StopIcon size={13} /> : <MicIcon size={13} />}
          </button>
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
