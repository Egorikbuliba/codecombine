import { useEffect, useRef, useState } from 'react'
import { FONTS } from '../types'
import { LinkIcon, XIcon } from './Icons'

export type TextFormatAction =
  | 'font'
  | 'size'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'color'
  | 'link'

const SIZES = [
  { value: '12', label: 'Маленький', short: 'S' },
  { value: '15', label: 'Обычный', short: 'M' },
  { value: '20', label: 'Крупный', short: 'L' },
  { value: '26', label: 'Заголовок', short: 'XL' },
]

const COLORS = [
  '#f2f2ef',
  '#b8b8b2',
  '#7c7c76',
  '#3a3a44',
  '#0b0b0d',
  '#e2675a',
  '#e8c64e',
  '#9fd356',
  '#6fb7ff',
  '#c792ff',
]

interface TextFormatMenuProps {
  x: number
  y: number
  field: 'title' | 'text'
  onApply: (action: TextFormatAction, value?: string) => void
  onClose: () => void
}

export function TextFormatMenu({ x, y, field, onApply, onClose }: TextFormatMenuProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [url, setUrl] = useState('https://')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  useEffect(() => {
    if (linkOpen) inputRef.current?.focus()
  }, [linkOpen])

  const width = 268
  const height = linkOpen ? 420 : 396
  const left = Math.max(8, Math.min(x, window.innerWidth - width - 10))
  const top = Math.max(8, Math.min(y, window.innerHeight - height - 10))

  const apply = (action: TextFormatAction, value?: string) => {
    onApply(action, value)
    onClose()
  }

  const submitLink = () => {
    const clean = url.trim()
    if (!clean || clean === 'https://') return
    const safe = /^(https?:\/\/|mailto:)/i.test(clean)
      ? clean
      : `https://${clean.replace(/^\/+/, '')}`
    apply('link', safe)
  }

  return (
    <div
      ref={ref}
      className="text-menu"
      style={{ left, top, width }}
      role="menu"
      aria-label="Формат текста"
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        event.stopPropagation()
        const target = event.target as HTMLElement
        if (target.tagName !== 'INPUT') event.preventDefault()
      }}
    >
      <div className="text-menu-head">
        <span>Формат · {field === 'title' ? 'заголовок' : 'текст'}</span>
        <button type="button" className="text-menu-close" onClick={onClose} aria-label="Закрыть">
          <XIcon size={12} />
        </button>
      </div>

      <div className="text-menu-section">
        <span className="text-menu-label">Шрифт</span>
        <div className="text-menu-fonts">
          {FONTS.map((font) => (
            <button key={font.value} type="button" onClick={() => apply('font', font.value)}>
              {font.label}
            </button>
          ))}
        </div>
      </div>

      <div className="text-menu-section">
        <span className="text-menu-label">Размер</span>
        <div className="text-menu-sizes">
          {SIZES.map((size) => (
            <button
              key={size.value}
              type="button"
              title={size.label}
              onClick={() => apply('size', size.value)}
            >
              {size.short}
            </button>
          ))}
        </div>
      </div>

      <div className="text-menu-section text-menu-inline">
        <span className="text-menu-label">Начертание</span>
        <div className="text-menu-marks">
          <button type="button" className="is-bold" onClick={() => apply('bold')} title="Жирный">
            B
          </button>
          <button type="button" className="is-italic" onClick={() => apply('italic')} title="Курсив">
            I
          </button>
          <button type="button" className="is-underline" onClick={() => apply('underline')} title="Подчёркнутый">
            U
          </button>
        </div>
      </div>

      <div className="text-menu-section">
        <span className="text-menu-label">Цвет выделенного</span>
        <div className="text-menu-colors">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className="text-menu-color"
              style={{ background: color }}
              onClick={() => apply('color', color)}
              aria-label={`Цвет ${color}`}
            />
          ))}
          <label className="text-menu-color text-menu-color-custom" title="Свой цвет">
            <input
              type="color"
              defaultValue="#f2f2ef"
              onChange={(event) => apply('color', event.target.value)}
              aria-label="Свой цвет текста"
            />
          </label>
        </div>
      </div>

      {linkOpen ? (
        <div className="text-menu-link-row">
          <input
            ref={inputRef}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submitLink()
            }}
            placeholder="https://"
            aria-label="Адрес ссылки"
          />
          <button type="button" onClick={submitLink}>
            Вставить
          </button>
        </div>
      ) : (
        <button type="button" className="text-menu-link" onClick={() => setLinkOpen(true)}>
          <LinkIcon size={13} />
          Вставить ссылку
        </button>
      )}
    </div>
  )
}
