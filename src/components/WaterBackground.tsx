import { useEffect, useRef } from 'react'

interface WaterBackgroundProps {
  active?: boolean
}

interface Ripple {
  x: number
  y: number
  radius: number
  alpha: number
}

export function WaterBackground({ active = false }: WaterBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    const ripples: Ripple[] = []
    let lastPoint = { x: 0, y: 0 }
    let frame = 0

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (time: number) => {
      context.fillStyle = '#050505'
      context.fillRect(0, 0, width, height)

      const drift = time * 0.00016
      const lines = 8
      for (let index = 0; index < lines; index += 1) {
        const base = height * (0.12 + index * 0.105)
        context.beginPath()
        for (let x = -20; x <= width + 20; x += 10) {
          const y =
            base +
            Math.sin(x * 0.0055 + drift * (1 + index * 0.12) + index * 0.8) * (10 + index * 3) +
            Math.sin(x * 0.019 - drift * 0.7 + index) * 2.5
          if (x <= -20) context.moveTo(x, y)
          else context.lineTo(x, y)
        }
        context.strokeStyle = `rgba(255, 255, 255, ${0.016 + index * 0.0035})`
        context.lineWidth = 1
        context.stroke()
      }

      for (let index = ripples.length - 1; index >= 0; index -= 1) {
        const ripple = ripples[index]
        ripple.radius += 0.95
        ripple.alpha *= 0.992
        if (ripple.alpha < 0.003 || ripple.radius > 240) {
          ripples.splice(index, 1)
          continue
        }
        context.beginPath()
        context.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2)
        context.strokeStyle = `rgba(255, 255, 255, ${ripple.alpha})`
        context.lineWidth = 1
        context.stroke()

        if (ripple.radius > 22) {
          context.beginPath()
          context.arc(ripple.x, ripple.y, ripple.radius - 18, 0, Math.PI * 2)
          context.strokeStyle = `rgba(255, 255, 255, ${ripple.alpha * 0.35})`
          context.stroke()
        }
      }

      frame = window.requestAnimationFrame(draw)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!active || reduced) return
      const dx = event.clientX - lastPoint.x
      const dy = event.clientY - lastPoint.y
      if (dx * dx + dy * dy < 900) return
      lastPoint = { x: event.clientX, y: event.clientY }
      ripples.push({
        x: event.clientX,
        y: event.clientY,
        radius: 6,
        alpha: 0.075,
      })
      if (ripples.length > 14) ripples.shift()
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    if (reduced) {
      draw(0)
      window.cancelAnimationFrame(frame)
    } else {
      frame = window.requestAnimationFrame(draw)
    }

    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.cancelAnimationFrame(frame)
    }
  }, [active])

  return <canvas ref={canvasRef} className="water-background" aria-hidden="true" />
}
