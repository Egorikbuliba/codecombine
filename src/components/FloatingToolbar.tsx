import { useEffect, useRef, useState } from 'react'
import type { CanvasAppearance, CanvasTheme, Shape } from '../types'
import { BRUSHES, CANVAS_THEMES, SHAPES, SHAPE_SIZES, STROKE_COLORS } from '../types'
import { useSound } from '../lib/sound'
import type { BrushSettings } from './DrawLayer'
import {
  BrushIcon,
  ChevronUpIcon,
  ConnectorIcon,
  PaletteIcon,
  PlusIcon,
  TextIcon,
  TrashIcon,
  VolumeIcon,
  VolumeOffIcon,
} from './Icons'

interface FloatingToolbarProps {
  onAddBlock: (shape?: Shape) => void
  onToggleHeading: () => void
  headingMode: boolean
  connectTool: boolean
  onToggleConnect: () => void
  drawActive: boolean
  onToggleDraw: () => void
  brush: BrushSettings
  onBrushChange: (patch: Partial<BrushSettings>) => void
  appearance: CanvasAppearance
  onAppearanceChange: (patch: Partial<CanvasAppearance>) => void
  onClearStrokes: () => void
  strokesCount: number
}

type Panel = 'shapes' | 'theme' | null

export function FloatingToolbar({
  onAddBlock,
  onToggleHeading,
  headingMode,
  connectTool,
  onToggleConnect,
  drawActive,
  onToggleDraw,
  brush,
  onBrushChange,
  appearance,
  onAppearanceChange,
  onClearStrokes,
  strokesCount,
}: FloatingToolbarProps) {
  const [panel, setPanel] = useState<Panel>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const { muted, toggle } = useSound()

  useEffect(() => {
    if (!panel) return
    const onDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setPanel(null)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPanel(null)
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [panel])

  useEffect(() => {
    if (drawActive || headingMode || connectTool) setPanel(null)
  }, [drawActive, headingMode, connectTool])

  const togglePanel = (next: Exclude<Panel, null>) => {
    if (drawActive) onToggleDraw()
    if (headingMode) onToggleHeading()
    setPanel((previous) => (previous === next ? null : next))
  }

  const setTheme = (theme: CanvasTheme) => {
    onAppearanceChange({ theme })
    setPanel(null)
  }

  const uploadBackground = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return
    if (file.size > 2_400_000) {
      window.alert('Файл больше 2.4 МБ. Выбери изображение поменьше, чтобы оно поместилось в локальное хранилище.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAppearanceChange({ customBackground: reader.result })
        setPanel(null)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="floating-toolbar" ref={rootRef} role="toolbar" aria-label="Инструменты доски">
      {panel === 'shapes' ? (
        <div className="toolbar-popover shapes-popover">
          <div className="popover-title">Добавить фигуру</div>
          <div className="shapes-menu">
            {SHAPES.map((shape) => (
              <button
                key={shape.value}
                type="button"
                className="shape-menu-button"
                onClick={() => {
                  onAddBlock(shape.value)
                  setPanel(null)
                }}
              >
                <span className={`shape-glyph is-${shape.value}`} aria-hidden="true" />
                <span>{shape.label}</span>
                <small>
                  {SHAPE_SIZES[shape.value].width}×{SHAPE_SIZES[shape.value].height}
                </small>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {panel === 'theme' ? (
        <div className="toolbar-popover theme-popover">
          <div className="popover-title">Фон доски</div>
          <div className="theme-menu">
            {CANVAS_THEMES.map((theme) => (
              <button
                key={theme.value}
                type="button"
                className={`theme-option ${appearance.theme === theme.value ? 'is-active' : ''}`}
                onClick={() => setTheme(theme.value)}
              >
                <span className={`theme-swatch theme-${theme.value}`} aria-hidden="true" />
                <span>
                  <b>{theme.label}</b>
                  <small>{theme.note}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="popover-actions">
            <button type="button" className="chip-button" onClick={() => fileRef.current?.click()}>
              Загрузить своё
            </button>
            {appearance.customBackground ? (
              <button
                type="button"
                className="chip-button"
                onClick={() => onAppearanceChange({ customBackground: undefined })}
              >
                Убрать картинку
              </button>
            ) : null}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="visually-hidden"
            onChange={(event) => {
              uploadBackground(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </div>
      ) : null}

      {drawActive ? (
        <div className="brush-panel" aria-label="Настройки рисования">
          <div className="brush-row">
            {BRUSHES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`brush-button ${brush.kind === item.value ? 'is-active' : ''}`}
                onClick={() => onBrushChange({ kind: item.value })}
                title={item.note}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="brush-row brush-colors">
            {STROKE_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`swatch ${brush.color === color ? 'is-active' : ''}`}
                style={{ background: color }}
                onClick={() => onBrushChange({ color })}
                aria-label={`Цвет ${color}`}
              />
            ))}
            <label className="mini-color">
              <input
                type="color"
                value={brush.color}
                onChange={(event) => onBrushChange({ color: event.target.value })}
                aria-label="Свой цвет кисти"
              />
            </label>
          </div>
          <div className="brush-row brush-ranges">
            <label className="range-field compact">
              <span>Толщина</span>
              <input
                type="range"
                min={1}
                max={22}
                value={brush.width}
                onChange={(event) => onBrushChange({ width: Number(event.target.value) })}
              />
              <b>{brush.width}</b>
            </label>
            <label className="range-field compact">
              <span>Прозрачность</span>
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round(brush.opacity * 100)}
                onChange={(event) => onBrushChange({ opacity: Number(event.target.value) / 100 })}
              />
              <b>{Math.round(brush.opacity * 100)}%</b>
            </label>
            <label className="range-field compact">
              <span>Размытие</span>
              <input
                type="range"
                min={0}
                max={8}
                value={brush.blur}
                onChange={(event) => onBrushChange({ blur: Number(event.target.value) })}
              />
              <b>{brush.blur}</b>
            </label>
          </div>
          <button
            type="button"
            className="chip-button brush-clear"
            onClick={onClearStrokes}
            disabled={strokesCount === 0}
          >
            <TrashIcon size={12} />
            Очистить рисунок ({strokesCount})
          </button>
        </div>
      ) : null}

      <div className="toolbar-row">
        <button
          type="button"
          className={`tool-button ${panel === 'shapes' ? 'is-open' : ''}`}
          onClick={() => togglePanel('shapes')}
          aria-expanded={panel === 'shapes'}
          title="Фигуры"
        >
          <span className="tool-shape-stack" aria-hidden="true">
            <i />
            <i />
          </span>
          <span>Формы</span>
          <ChevronUpIcon size={10} className={`tool-caret ${panel === 'shapes' ? 'is-open' : ''}`} />
        </button>

        <button type="button" className="tool-button" onClick={() => { setPanel(null); onAddBlock('rectangle') }} title="Новый блок">
          <PlusIcon size={17} />
          <span>Блок</span>
        </button>

        <button
          type="button"
          className={`tool-button ${headingMode ? 'is-active' : ''}`}
          onClick={() => {
            setPanel(null)
            onToggleHeading()
          }}
          title="Поставить заголовок на поле"
        >
          <TextIcon size={16} />
          <span>Текст</span>
        </button>

        <button
          type="button"
          className={`tool-button ${connectTool ? 'is-active' : ''}`}
          onClick={() => {
            setPanel(null)
            onToggleConnect()
          }}
          title="Связь: клик по первому блоку, затем по второму (C или L)"
          aria-pressed={connectTool}
        >
          <ConnectorIcon size={16} />
          <span>Связь</span>
        </button>

        <button
          type="button"
          className={`tool-button ${drawActive ? 'is-active' : ''}`}
          onClick={() => {
            setPanel(null)
            onToggleDraw()
          }}
          title="Рисование поверх доски"
        >
          <BrushIcon size={16} />
          <span>Рисовать</span>
        </button>

        <span className="toolbar-sep" aria-hidden="true" />

        <button
          type="button"
          className={`tool-button ${panel === 'theme' ? 'is-open' : ''}`}
          onClick={() => togglePanel('theme')}
          aria-expanded={panel === 'theme'}
          title="Фон и тема"
        >
          <PaletteIcon size={16} />
          <span>Тема</span>
        </button>

        <button
          type="button"
          className="tool-button"
          onClick={toggle}
          title={muted ? 'Включить звук' : 'Выключить звук'}
          aria-pressed={muted}
        >
          {muted ? <VolumeOffIcon size={16} /> : <VolumeIcon size={16} />}
          <span>{muted ? 'Тихо' : 'Звук'}</span>
        </button>
      </div>
    </div>
  )
}
