import { useEffect, useRef } from 'react'

type Cell = { x: number; y: number; shade: number; order: number }
type Scene = { cells: Cell[]; squash?: number }

const PALETTE = ['#1b1b1b', '#1f1f20', '#232324', '#262626']
const ASSEMBLE = 1500
const ANIMATE = 3400
const DISSOLVE = 900
const GAP = 420
const TOTAL = ASSEMBLE + ANIMATE + DISSOLVE + GAP
const MORPH = 3300

function hash(x: number, y: number): number {
  let value = Math.imul(x + 97, 374761393) + Math.imul(y + 31, 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

function ease(value: number): number {
  const clamped = Math.max(0, Math.min(1, value))
  return clamped * clamped * (3 - 2 * clamped)
}

function makeScene(entries: Array<[number, number, number]>, order: 'hash' | 'grow' = 'hash'): Cell[] {
  const seen = new Map<string, Cell>()
  for (const [x, y, shade] of entries) {
    const key = `${x}:${y}`
    const existing = seen.get(key)
    if (existing && existing.shade >= shade) continue
    const orderValue =
      order === 'grow' ? Math.min(1, Math.max(0, (14 - y + 16) / 32)) : hash(x, y)
    seen.set(key, { x, y, shade, order: orderValue })
  }
  return [...seen.values()]
}

function addLine(list: Array<[number, number, number]>, x0: number, y0: number, x1: number, y1: number, shade: number) {
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let error = dx + dy
  let x = x0
  let y = y0
  for (let guard = 0; guard < 200; guard += 1) {
    list.push([x, y, shade])
    if (x === x1 && y === y1) break
    const doubled = error * 2
    if (doubled >= dy) {
      error += dy
      x += sx
    }
    if (doubled <= dx) {
      error += dx
      y += sy
    }
  }
}

function addRect(list: Array<[number, number, number]>, x0: number, y0: number, x1: number, y1: number, shade: number) {
  for (let x = x0; x <= x1; x += 1) {
    list.push([x, y0, shade])
    list.push([x, y1, shade])
  }
  for (let y = y0; y <= y1; y += 1) {
    list.push([x0, y, shade])
    list.push([x1, y, shade])
  }
}

/* ---------------- objects ---------------- */

function hourglass(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  const half = 7
  const top = -13
  const bottom = 13
  addLine(entries, -half, top, 0, 0, 1)
  addLine(entries, half, top, 0, 0, 1)
  addLine(entries, -half, bottom, 0, 0, 1)
  addLine(entries, half, bottom, 0, 0, 1)
  for (let x = -half - 1; x <= half + 1; x += 1) {
    entries.push([x, top - 1, 2])
    entries.push([x, bottom + 1, 2])
  }

  const cycle = (time % 1 + 1) % 1
  const flipped = cycle > 0.5
  const progress = flipped ? (cycle - 0.5) / 0.5 : cycle / 0.5
  const remaining = Math.max(0, 1 - progress)
  const topRows = Math.round(remaining * 10)
  const bottomRows = Math.round(progress * 9)

  for (let row = 0; row < topRows; row += 1) {
    const y = top + 1 + row
    const span = Math.max(0, 5 - Math.floor(row * 0.55))
    for (let x = -span; x <= span; x += 1) entries.push([x, y, 3])
  }
  for (let row = 0; row < bottomRows; row += 1) {
    const y = bottom - 1 - row
    const span = Math.max(0, 1 + Math.floor(row * 0.72))
    for (let x = -span; x <= span; x += 1) entries.push([x, y, 3])
  }
  const streamY = Math.round(-2 + ((time * 9) % 5))
  if (remaining > 0.02 && progress < 0.99) {
    entries.push([0, streamY, 3], [0, streamY + 1, 3], [1, streamY + 2, 2])
  }

  const cells = makeScene(entries)
  const squash = progress < 0.16 ? Math.abs(Math.cos(progress * 19)) * 0.75 + 0.25 : 1
  return { cells, squash }
}

const shapeKinds = ['triangle', 'triangleRound', 'square', 'squareRound', 'diamond', 'circle'] as const

function shapeCells(kind: (typeof shapeKinds)[number], size = 10): Array<[number, number, number]> {
  const entries: Array<[number, number, number]> = []
  const rounded = kind.endsWith('Round')
  for (let y = -size; y <= size; y += 1) {
    for (let x = -size; x <= size; x += 1) {
      let inside = false
      if (kind.startsWith('triangle')) {
        const level = y + size
        const half = (level / (size * 2)) * (size - 0.5)
        inside = Math.abs(x) <= half && level >= 1
        if (rounded && level < 4 && Math.abs(x) > half - 2) inside = false
        if (rounded && level > size * 2 - 3 && Math.abs(x) > size - 4) inside = false
      } else if (kind.startsWith('square')) {
        inside = Math.abs(x) <= size - 2 && Math.abs(y) <= size - 2
        if (rounded && Math.abs(x) > size - 4 && Math.abs(y) > size - 4) inside = false
      } else if (kind === 'diamond') {
        inside = Math.abs(x) + Math.abs(y) <= size - 1
      } else {
        inside = x * x + y * y <= (size - 1.2) * (size - 1.2)
      }
      if (inside) entries.push([x, y, hash(x, y) > 0.86 ? 2 : 1])
    }
  }
  return entries
}

function morphScene(time: number): Scene {
  const slot = MORPH / shapeKinds.length
  const index = Math.floor((time % (MORPH / 1000)) / (slot / 1000)) % shapeKinds.length
  const local = ((time * 1000) % slot) / slot
  const nextIndex = (index + 1) % shapeKinds.length
  const current = shapeCells(shapeKinds[index])
  const next = shapeCells(shapeKinds[nextIndex])
  if (local < 0.7) return { cells: makeScene(current) }

  const mix = ease((local - 0.7) / 0.3)
  const cells = new Map<string, Cell>()
  for (const [x, y, shade] of current) {
    if (hash(x, y) > mix) cells.set(`${x}:${y}`, { x, y, shade, order: hash(x, y) })
  }
  for (const [x, y, shade] of next) {
    if (hash(x + 7, y + 3) < mix) cells.set(`${x}:${y}`, { x, y, shade, order: hash(x + 7, y + 3) })
  }
  return { cells: [...cells.values()] }
}

function treeScene(): Scene {
  const entries: Array<[number, number, number]> = []
  for (let y = 15; y >= -13; y -= 1) {
    entries.push([-1, y, 2], [0, y, 2])
    if (y < 10) entries.push([1, y, 2])
  }
  addLine(entries, 0, -2, -5, -7, 2)
  addLine(entries, 0, -6, 5, -11, 2)
  addLine(entries, 0, 3, -6, -2, 2)
  addLine(entries, 1, 6, 7, 1, 2)

  const clusters: Array<[number, number, number]> = [
    [-5, -7, 3],
    [5, -11, 3],
    [-6, -2, 2.6],
    [7, 1, 2.4],
    [-1, -9, 2.2],
    [2, -4, 2],
    [-8, -6, 1.8],
    [8, -9, 1.6],
  ]
  for (const [cx, cy, radius] of clusters) {
    for (let y = Math.ceil(cy - radius); y <= Math.floor(cy + radius); y += 1) {
      for (let x = Math.ceil(cx - radius); x <= Math.floor(cx + radius); x += 1) {
        const distance = (x - cx) ** 2 + (y - cy) ** 2
        if (distance <= radius * radius && hash(x, y) > 0.18) {
          entries.push([x, y, hash(x, y) > 0.72 ? 3 : 1])
        }
      }
    }
  }
  const cells = makeScene(entries, 'grow')
  for (const cell of cells) cell.order = Math.min(1, Math.max(0, (16 - cell.y) / 30))
  return { cells }
}

function schemaScene(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  addRect(entries, -12, -7, -3, -1, 1)
  addRect(entries, 3, 1, 12, 7, 1)
  for (let x = -10; x <= -5; x += 1) entries.push([x, -4, 2])
  for (let x = 5; x <= 10; x += 1) entries.push([x, 4, 2])

  const line: Array<[number, number, number]> = []
  addLine(line, -3, -4, 0, -4, 2)
  addLine(line, 0, -4, 0, 4, 2)
  addLine(line, 0, 4, 3, 4, 2)
  const reveal = ease((time - 0.25) / 0.6)
  for (let index = 0; index < Math.round(line.length * reveal); index += 1) {
    entries.push(line[index])
  }
  if (reveal > 0.9) {
    entries.push([3, 4, 3], [2, 3, 3], [2, 5, 3])
  }
  const pulse = Math.round((Math.sin(time * 5) + 1) * 0.5)
  const moving = Math.round(reveal * (line.length - 1))
  if (reveal > 0.2 && line[moving]) {
    entries.push([line[moving][0], line[moving][1], 3])
    if (pulse > 0) entries.push([line[moving][0] + 1, line[moving][1], 2])
  }
  return { cells: makeScene(entries) }
}

function houseScene(time: number): Scene {  const entries: Array<[number, number, number]> = []
  addRect(entries, -7, -2, 7, 10, 1)
  addLine(entries, -8, -2, 0, -9, 1)
  addLine(entries, 8, -2, 0, -9, 1)
  for (let x = -6; x <= 6; x += 1) entries.push([x, -3, 2])
  addRect(entries, -2, 4, 1, 10, 2)
  addRect(entries, 3, 2, 5, 4, 2)
  entries.push([0, 10, 2], [-7, 10, 2], [7, 10, 2])

  const descend = Math.max(0, Math.min(1, (time - 0.55) / 0.5))
  const drop = descend < 0.5 ? descend * 2 : (1 - descend) * 2
  const spiderY = Math.round(-8 + drop * 16)
  for (let y = -8; y < spiderY; y += 1) entries.push([0, y, 1])
  const wiggle = Math.round(Math.sin(time * 7) * 1)
  entries.push([wiggle - 1, spiderY, 3], [wiggle, spiderY, 3], [wiggle - 1, spiderY + 1, 2])
  entries.push([wiggle - 2, spiderY - 1, 2], [wiggle + 1, spiderY - 1, 2])
  entries.push([wiggle - 2, spiderY + 2, 2], [wiggle + 1, spiderY + 2, 2])
  return { cells: makeScene(entries) }
}

function bulbScene(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  const on = Math.sin(time * 3.2) > -0.25
  for (let y = -9; y <= 2; y += 1) {
    for (let x = -8; x <= 8; x += 1) {
      const distance = Math.sqrt(x * x + (y + 3) * (y + 3))
      if (distance > 6.4 && distance <= 7.8) entries.push([x, y, 1])
    }
  }
  for (let y = 3; y <= 5; y += 1) {
    for (let x = -3; x <= 3; x += 1) entries.push([x, y, 2])
  }
  for (let x = -4; x <= 4; x += 1) {
    entries.push([x, 6, 2], [x, 7, 2])
  }
  const filament = on ? 3 : 2
  entries.push([-2, -3, filament], [-1, -4, filament], [0, -3, filament], [1, -2, filament], [2, -1, filament])
  if (on) {
    addLine(entries, -11, -3, -9, -3, 3)
    addLine(entries, 9, -3, 11, -3, 3)
    addLine(entries, 0, -13, 0, -11, 3)
    addLine(entries, -8, -10, -7, -9, 2)
    addLine(entries, 8, -10, 7, -9, 2)
  }
  return { cells: makeScene(entries) }
}

function diskScene(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  addRect(entries, -9, -9, 9, 9, 1)
  addLine(entries, 9, -9, 6, -9, 1)
  addRect(entries, -3, -9, 3, -4, 2)
  addRect(entries, -7, 0, 7, 6, 2)
  const progress = Math.min(1, Math.max(0, time / 2.1))
  const filled = Math.round(14 * progress)
  for (let step = 0; step < filled; step += 1) {
    entries.push([-7 + step, 4, 3])
  }
  if (Math.floor(time * 4) % 2 === 0) entries.push([7, -6, 3], [8, -6, 2])
  return { cells: makeScene(entries) }
}

function chatScene(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  addRect(entries, -10, -8, 10, 4, 1)
  addLine(entries, -5, 5, -4, 8, 1)
  addLine(entries, -4, 8, 1, 5, 1)
  const active = Math.floor((time * 2.2) % 3)
  for (let dot = 0; dot < 3; dot += 1) {
    const x = -5 + dot * 5
    const shade = dot === active ? 3 : 2
    entries.push([x, -2, shade], [x + 1, -2, shade], [x, -1, shade], [x + 1, -1, shade])
    if (dot === active) entries.push([x - 1, -3, 2], [x + 2, -3, 2])
  }
  return { cells: makeScene(entries) }
}

const SCENES: Array<(time: number) => Scene> = [
  hourglass,
  morphScene,
  treeScene,
  schemaScene,
  houseScene,
  bulbScene,
  diskScene,
  chatScene,
]

/* ---------------- component ---------------- */

export function PixelBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let start = performance.now()
    let width = 0
    let height = 0
    let dpr = 1
    let cell = 12

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      cell = width > 1280 ? 13 : width > 960 ? 12 : width > 640 ? 10 : 8
    }

    const drawScene = (scene: Scene, progress: number, originX: number, originY: number) => {
      const squash = scene.squash ?? 1
      context.save()
      if (squash !== 1) {
        context.translate(originX, originY)
        context.scale(squash, 1)
        context.translate(-originX, -originY)
      }
      for (const item of scene.cells) {
        if (item.order > progress) continue
        context.fillStyle = PALETTE[Math.min(item.shade, PALETTE.length - 1)]
        context.fillRect(
          Math.round(originX + item.x * cell),
          Math.round(originY + item.y * cell),
          Math.max(2, cell - 2),
          Math.max(2, cell - 2),
        )
      }
      context.restore()
    }

    const render = (now: number) => {
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)

      const elapsed = Math.max(0, now - start)
      const index = Math.floor(elapsed / TOTAL) % SCENES.length
      const local = Math.max(0, elapsed % TOTAL)
      const scene = SCENES[index] ?? SCENES[0]
      const sceneTime = Math.max(0, Math.min((ANIMATE - 80) / 1000, (local - ASSEMBLE) / 1000))

      let progress = 1
      if (local < ASSEMBLE) progress = ease(local / ASSEMBLE)
      else if (local < ASSEMBLE + ANIMATE) progress = 1
      else if (local < ASSEMBLE + ANIMATE + DISSOLVE) progress = 1 - ease((local - ASSEMBLE - ANIMATE) / DISSOLVE)
      else progress = 0

      const originX = width * (width > 900 ? 0.72 : 0.62)
      const bob = Math.sin(elapsed / 900) * cell * 0.3
      const originY = height * 0.5 + bob
      const sceneData = scene(sceneTime)

      const haloRadius = 18 * cell
      const halo = context.createRadialGradient(originX, originY, 0, originX, originY, haloRadius)
      halo.addColorStop(0, `rgba(38, 38, 38, ${0.3 * progress})`)
      halo.addColorStop(1, 'rgba(5, 5, 5, 0)')
      context.fillStyle = halo
      context.fillRect(originX - haloRadius, originY - haloRadius, haloRadius * 2, haloRadius * 2)

      drawScene(sceneData, progress, originX, originY)

      if (!reduced) frame = window.requestAnimationFrame(render)
    }

    resize()
    const observer = new ResizeObserver(() => {
      resize()
      if (reduced) {
        start = performance.now()
        render(performance.now())
      }
    })
    observer.observe(canvas)

    if (reduced) {
      start = performance.now() - ASSEMBLE
      render(performance.now())
    } else {
      frame = window.requestAnimationFrame(render)
    }

    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return <canvas ref={canvasRef} className="pixel-background" aria-hidden="true" />
}
