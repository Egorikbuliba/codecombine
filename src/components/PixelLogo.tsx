interface PixelLogoProps {
  size?: number
  animated?: boolean
  className?: string
}

const CELLS: [number, number][] = [
  [1, 1], [2, 1], [3, 1], [4, 1],
  [1, 2], [1, 3], [1, 4],
  [2, 4], [3, 4], [4, 4],
  [7, 1], [8, 1], [9, 1], [10, 1],
  [10, 2], [10, 3], [10, 4],
  [7, 4], [8, 4], [9, 4],
  [1, 7], [2, 7], [3, 7], [4, 7],
  [1, 8], [1, 9], [1, 10],
  [2, 10], [3, 10], [4, 10],
  [7, 7], [8, 7], [9, 7], [10, 7],
  [10, 8], [10, 9], [10, 10],
  [7, 10], [8, 10], [9, 10],
  [5, 5], [6, 6], [5, 6], [6, 5],
]

export function PixelLogo({ size = 32, animated = false, className = '' }: PixelLogoProps) {
  return (
    <svg
      className={`pixel-logo ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 12 12"
      role="img"
      aria-label="CodeCombine"
      shapeRendering="crispEdges"
    >
      {CELLS.map(([x, y], index) => (
        <rect
          key={`${x}-${y}`}
          x={x + 0.04}
          y={y + 0.04}
          width={0.92}
          height={0.92}
          className={animated ? 'pixel-cell' : undefined}
          style={animated ? { animationDelay: `${index * 22}ms` } : undefined}
        />
      ))}
    </svg>
  )
}
