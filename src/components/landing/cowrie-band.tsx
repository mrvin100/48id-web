import { cn } from '@/lib/utils'

/**
 * A strip of cowrie shells drawn in dots, between two dotted edges.
 * Cowries were used as money across West and Central Africa, and still
 * stand for exchange and trust, which is what an identity service is
 * about. The strip drifts slowly sideways, stops when the visitor asks
 * for reduced motion, and is hidden from assistive technology.
 */
const STEP = 4
const TILE = { cols: 16, rows: 11 }
const WIDTH = TILE.cols * STEP * 2

type Dot = { x: number; y: number; accent?: boolean }

function cowrie(offset: number): Dot[] {
  const dots: Dot[] = []
  const cx = 8
  const cy = 5
  // Shell outline: an ellipse of dots.
  for (let a = 0; a < 360; a += 20) {
    const r = (a * Math.PI) / 180
    dots.push({
      x: offset + Math.round(cx + 5 * Math.cos(r)),
      y: Math.round(cy + 3.4 * Math.sin(r)),
    })
  }
  // The slit along the middle, with its teeth above and below.
  for (let x = cx - 3; x <= cx + 3; x++) {
    dots.push({ x: offset + x, y: cy, accent: true })
  }
  for (let x = cx - 2; x <= cx + 2; x += 2) {
    dots.push({ x: offset + x, y: cy - 1 }, { x: offset + x, y: cy + 1 })
  }
  return dots
}

function edges(offset: number): Dot[] {
  const dots: Dot[] = []
  for (let x = 0; x < TILE.cols; x++) {
    dots.push({ x: offset + x, y: 0 }, { x: offset + x, y: TILE.rows - 1 })
  }
  return dots
}

function diamond(offset: number): Dot[] {
  const cx = 8
  const cy = 5
  const dots: Dot[] = [{ x: offset + cx, y: cy, accent: true }]
  for (let d = 1; d <= 2; d++) {
    dots.push(
      { x: offset + cx + d, y: cy },
      { x: offset + cx - d, y: cy },
      { x: offset + cx, y: cy + d },
      { x: offset + cx, y: cy - d }
    )
  }
  return dots
}

// Deduplicated so no dot is drawn twice.
const DOTS = Array.from(
  new Map(
    [...edges(0), ...cowrie(0), ...edges(TILE.cols), ...diamond(TILE.cols)].map(
      dot => [`${dot.x}:${dot.y}`, dot]
    )
  ).values()
)

export function CowrieBand({ className }: { className?: string }) {
  const id = 'cowrie-motif'
  const height = TILE.rows * STEP
  return (
    <div
      aria-hidden="true"
      className={cn(
        'text-foreground/25 pointer-events-none overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]',
        className
      )}
      style={{ height }}
    >
      <svg
        className="motif-drift block h-full"
        style={{ width: `calc(100% + ${WIDTH}px)` }}
        role="presentation"
      >
        <defs>
          <pattern
            id={id}
            width={WIDTH}
            height={height}
            patternUnits="userSpaceOnUse"
          >
            {DOTS.map((dot, index) => (
              <circle
                key={index}
                cx={dot.x * STEP + STEP / 2}
                cy={dot.y * STEP + STEP / 2}
                r={dot.accent ? 1.4 : 1}
                className={dot.accent ? 'fill-id-ink' : 'fill-current'}
              />
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}
