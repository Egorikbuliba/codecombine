import { useEffect, useRef } from 'react'

type Cell = { x: number; y: number; shade: number; order: number }
type Scene = { cells: Cell[] }

const PALETTE = ['#0f0f11', '#121214', '#161618', '#1a1a1d', '#1e1e22']
const ASSEMBLE = 1100
const HOLD = 7600
const DISSOLVE = 900
const GAP = 1400
const TOTAL = ASSEMBLE + HOLD + DISSOLVE + GAP

function hash(x: number, y: number): number {
  let value = Math.imul(x + 97, 374761393) + Math.imul(y + 31, 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

function ease(value: number): number {
  const clamped = Math.max(0, Math.min(1, value))
  return clamped * clamped * (3 - 2 * clamped)
}

function makeScene(
  entries: Array<[number, number, number]>,
  order: 'diagonal' | 'bottom-up' = 'diagonal',
): Cell[] {
  const seen = new Map<string, Cell>()
  if (entries.length === 0) return []
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const [x, y] of entries) {
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const spanX = Math.max(1, maxX - minX)
  const spanY = Math.max(1, maxY - minY)
  for (const [x, y, shade] of entries) {
    const key = `${x}:${y}`
    const existing = seen.get(key)
    if (existing && existing.shade >= shade) continue
    const orderValue =
      order === 'bottom-up'
        ? (maxY - y) / spanY
        : ((x - minX) / spanX + (y - minY) / spanY) * 0.5
    seen.set(key, { x, y, shade, order: Math.max(0, Math.min(1, orderValue)) })
  }
  return [...seen.values()]
}

function addLine(
  list: Array<[number, number, number]>,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  shade: number,
) {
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

function addRect(
  list: Array<[number, number, number]>,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  shade: number,
) {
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
  const half = 10
  const top = -16
  const bottom = 16

  for (let x = -half - 2; x <= half + 2; x += 1) {
    entries.push([x, top - 1, 2], [x, bottom + 1, 2])
    if ((x + half) % 3 !== 0) {
      entries.push([x, top - 2, 1], [x, bottom + 2, 1])
    }
  }

  addLine(entries, -half - 1, top, -1, 0, 3)
  addLine(entries, half + 1, top, 1, 0, 3)
  addLine(entries, -half - 1, bottom, -1, 0, 3)
  addLine(entries, half + 1, bottom, 1, 0, 3)
  entries.push([-1, 0, 3], [1, 0, 3])

  /* inner half-width of the glass at a given row, so sand never pokes out */
  const inner = (y: number) => {
    if (y < 0) return ((half + 1) * Math.abs(y)) / Math.abs(top)
    if (y > 0) return ((half + 1) * y) / bottom
    return 1
  }

  const progress = Math.min(1, Math.max(0, time / 8.4))
  const sand = 4

  /* upper chamber: sand sits at the bottom and drains down */
  const upperStart = Math.round(top + 1 + progress * (Math.abs(top) - 1))
  for (let y = upperStart; y <= -1; y += 1) {
    const width = Math.floor(inner(y) - 1.3)
    if (width <= 0) {
      entries.push([0, y, sand])
      continue
    }
    for (let x = -width; x <= width; x += 1) entries.push([x, y, sand])
  }

  /* lower chamber: a cone-shaped pile rising from the bottom */
  const pileHeight = Math.round(progress * (bottom - 3))
  const pileTop = bottom - 2 - pileHeight
  for (let y = pileTop; y <= bottom - 2; y += 1) {
    const cone = Math.floor((y - pileTop) * 0.8) + 1
    const width = Math.min(cone, Math.floor(inner(y) - 1.3))
    if (width <= 0) {
      entries.push([0, y, sand])
      continue
    }
    for (let x = -width; x <= width; x += 1) entries.push([x, y, sand])
  }

  /* falling grain, only while the glass is running */
  if (progress > 0.02 && progress < 0.985) {
    const grain = Math.floor(time * 9) % 3
    const start = 1
    const end = Math.max(2, pileTop - 1)
    for (let y = start; y < end; y += 3) entries.push([0, y, sand])
    entries.push([0, start + (grain % Math.max(2, end - start)), sand])
  }

  return { cells: makeScene(entries) }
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
  return { cells: makeScene(entries, 'bottom-up') }
}

function schemaScene(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  addRect(entries, -13, -7, -4, -1, 2)
  addRect(entries, 3, 1, 12, 7, 2)
  for (let x = -11; x <= -6; x += 1) entries.push([x, -4, 3])
  for (let x = 5; x <= 10; x += 1) entries.push([x, 4, 3])

  const line: Array<[number, number, number]> = []
  addLine(line, -4, -4, 0, -4, 3)
  addLine(line, 0, -4, 0, 4, 3)
  addLine(line, 0, 4, 3, 4, 3)
  const reveal = ease((time - 0.4) / 1.6)
  for (let index = 0; index < Math.round(line.length * reveal); index += 1) {
    entries.push(line[index])
  }
  if (reveal > 0.92) entries.push([3, 4, 4], [2, 3, 4], [2, 5, 4])

  return { cells: makeScene(entries) }
}

function diskScene(time: number): Scene {
  const entries: Array<[number, number, number]> = []
  addRect(entries, -9, -9, 9, 9, 2)
  addLine(entries, 9, -9, 6, -9, 2)
  addRect(entries, -3, -9, 3, -4, 3)
  addRect(entries, -7, 0, 7, 6, 3)
  const progress = Math.min(1, Math.max(0, time / 6.2))
  const filled = Math.round(14 * progress)
  for (let step = 0; step < filled; step += 1) entries.push([-7 + step, 4, 5])
  if (Math.floor(time * 1.4) % 2 === 0) entries.push([7, -6, 4], [8, -6, 2])
  return { cells: makeScene(entries) }
}

const SCENES: Array<(time: number) => Scene> = [hourglass, treeScene, schemaScene, diskScene]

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
      cell = width > 1440 ? 14 : width > 1100 ? 12 : width > 820 ? 11 : 9
    }

    const drawScene = (scene: Scene, progress: number, originX: number, originY: number) => {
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
    }

    const render = (now: number) => {
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)

      const elapsed = Math.max(0, now - start)
      const index = Math.floor(elapsed / TOTAL) % SCENES.length
      const local = Math.max(0, elapsed % TOTAL)
      const scene = SCENES[index] ?? SCENES[0]

      let progress = 1
      if (local < ASSEMBLE) progress = ease(local / ASSEMBLE)
      else if (local < ASSEMBLE + HOLD) progress = 1
      else if (local < ASSEMBLE + HOLD + DISSOLVE) {
        progress = 1 - ease((local - ASSEMBLE - HOLD) / DISSOLVE)
      } else progress = 0

      /* fade the whole scene with the cycle so it never pops */
      const fade =
        local < ASSEMBLE
          ? ease(local / ASSEMBLE)
          : local > ASSEMBLE + HOLD
            ? 1 - ease((local - ASSEMBLE - HOLD) / (DISSOLVE + GAP))
            : 1

      if (progress > 0 && fade > 0.01) {
        const sceneTime = Math.max(0, (local - ASSEMBLE) / 1000)
        const originX = Math.round(width - (13 * cell + 20))
        const originY = Math.round(height - (18 * cell + 20))
        context.globalAlpha = Math.max(0, Math.min(1, fade))
        drawScene(scene(sceneTime), progress, originX, originY)
        context.globalAlpha = 1
      }

      if (!reduced) frame = window.requestAnimationFrame(render)
    }

    resize()
    const observer = new ResizeObserver(() => {
      resize()
      if (reduced) {
        start = performance.now() - ASSEMBLE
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
