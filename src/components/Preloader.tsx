import { useEffect } from 'react'
import { PixelLogo } from './PixelLogo'

export function Preloader({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 1250)
    return () => window.clearTimeout(timer)
  }, [onDone])

  return (
    <div className="preloader" role="status" aria-label="Загрузка CodeCombine">
      <div className="preloader-grid" aria-hidden="true" />
      <div className="preloader-inner">
        <PixelLogo size={132} animated />
        <div className="preloader-word">CODECOMBINE</div>
        <div className="preloader-bar" aria-hidden="true">
          <span />
        </div>
        <div className="preloader-note">собираем пиксели</div>
      </div>
    </div>
  )
}
