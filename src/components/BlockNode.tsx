import { useEffect, useRef } from 'react'
import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import type { AppNode } from '../types'
import { FONT_STACKS } from '../types'
import { plainOffsetToRaw, renderRichText } from '../lib/richText'
import { useSound } from '../lib/sound'
import { useBoardContext } from './BoardContext'
import { EyeIcon, EyeOffIcon } from './Icons'
import { BlockVoiceButton } from './BlockVoiceButton'
import { VoiceNoteList } from './VoiceNoteList'

function readableInk(color: string | undefined): string | undefined {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) return undefined
  const value = color.slice(1)
  const red = parseInt(value.slice(0, 2), 16)
  const green = parseInt(value.slice(2, 4), 16)
  const blue = parseInt(value.slice(4, 6), 16)
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255
  return luminance > 0.56 ? '#0b0b0d' : '#f2f2ef'
}

type Field = 'title' | 'text'

interface CaretSpot {
  field: Field
  offset: number
}

export function BlockNode({ id, data, selected }: NodeProps<AppNode>) {
  const {
    updateNodeData,
    editingNodeId,
    setEditingNodeId,
    connectFrom,
    startConnect,
    openNodeMenu,
    openTextMenu,
  } = useBoardContext()
  const { play } = useSound()
  const titleRef = useRef<HTMLInputElement | null>(null)
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const caretRef = useRef<CaretSpot | null>(null)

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
  const notes = data.audioNotes ?? []

  const shapeStyle: React.CSSProperties = {}
  if (background) shapeStyle.background = background
  if (data.borderColor) shapeStyle.borderColor = data.borderColor
  if (radius !== undefined) shapeStyle.borderRadius = radius
  if (ink) shapeStyle.color = ink

  useEffect(() => {
    if (!editing) return
    const field = caretRef.current?.field ?? (String(data.text ?? '') ? 'text' : 'title')
    const element = field === 'title' ? titleRef.current : textRef.current
    const offset = caretRef.current?.offset
    caretRef.current = null
    if (!element) return
    const raw = String(field === 'title' ? data.title ?? '' : data.text ?? '')
    const position = offset === undefined ? raw.length : plainOffsetToRaw(raw, offset)
    element.focus({ preventScroll: true })
    element.setSelectionRange(position, position)
    // Only when the editor appears; the caret is placed once, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  const captureCaret = (event: React.PointerEvent) => {
    if (editing) return
    const target = (event.target as HTMLElement).closest('.block-title, .block-text')
    if (!target) return
    const field: Field = target.classList.contains('block-title') ? 'title' : 'text'
    const range =
      typeof document.caretRangeFromPoint === 'function'
        ? document.caretRangeFromPoint(event.clientX, event.clientY)
        : null
    if (!range || !target.contains(range.startContainer)) return
    const before = range.cloneRange()
    before.selectNodeContents(target)
    before.setEnd(range.startContainer, range.startOffset)
    caretRef.current = { field, offset: before.toString().length }
  }

  const handleTextMenu = (event: React.MouseEvent, field: Field) => {
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed) return
    const text = selection.toString()
    if (!text.trim()) return
    const element = event.currentTarget as HTMLElement
    if (!element.contains(selection.anchorNode) || !element.contains(selection.focusNode)) return
    event.preventDefault()
    event.stopPropagation()
    const range = selection.getRangeAt(0)
    const before = range.cloneRange()
    before.selectNodeContents(element)
    before.setEnd(range.startContainer, range.startOffset)
    const start = before.toString().length
    openTextMenu(event, id, field, start, start + text.length, text)
  }

  const handleEditorMenu = (event: React.MouseEvent<HTMLInputElement | HTMLTextAreaElement>, field: Field) => {
    const element = event.currentTarget
    const start = element.selectionStart ?? 0
    const end = element.selectionEnd ?? 0
    if (start === end) return
    event.preventDefault()
    event.stopPropagation()
    openTextMenu(event, id, field, start, end, element.value.slice(start, end))
  }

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
      data-block-id={id}
      onPointerDown={captureCaret}
      onContextMenu={(event) => openNodeMenu(event, id)}
      onDoubleClick={(event) => {
        event.preventDefault()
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
              onContextMenu={(event) => event.stopPropagation()}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setEditingNodeId(null)
                }
              }}
            >
              <input
                ref={titleRef}
                className="block-title-input"
                value={String(data.title ?? '')}
                placeholder="Заголовок"
                data-editor-node={id}
                data-editor-field="title"
                onChange={(event) => updateNodeData(id, { title: event.target.value })}
                onContextMenu={(event) => handleEditorMenu(event, 'title')}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingNodeId(null)
                }}
              />
              <textarea
                ref={textRef}
                className="block-text-input"
                value={String(data.text ?? '')}
                placeholder={data.kind === 'heading' ? 'Подпись или ссылка' : 'Напиши мысль'}
                data-editor-node={id}
                data-editor-field="text"
                onChange={(event) => updateNodeData(id, { text: event.target.value })}
                onContextMenu={(event) => handleEditorMenu(event, 'text')}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingNodeId(null)
                }}
              />
            </div>
          ) : (
            <>
              {data.hideTitle ? null : (
                <div className="block-title" onContextMenu={(event) => handleTextMenu(event, 'title')}>
                  {renderRichText(String(data.title || 'Без названия'))}
                </div>
              )}
              {data.text ? (
                <div className="block-text" onContextMenu={(event) => handleTextMenu(event, 'text')}>
                  {renderRichText(String(data.text))}
                </div>
              ) : null}
            </>
          )}

          {notes.length > 0 ? (
            <div className="block-notes nodrag nopan nowheel" onPointerDown={(event) => event.stopPropagation()}>
              <VoiceNoteList notes={notes} compact />
            </div>
          ) : null}
        </div>
      </div>

      <div className="block-tools">
        <BlockVoiceButton
          notes={notes}
          onChange={(next) => updateNodeData(id, { audioNotes: next })}
        />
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
