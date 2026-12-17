import { cn } from '@/lib/utils'

/**
 * A spider drawn in dots inside a dotted ring, after the spider of the
 * Cameroon Grassfields, a figure of wisdom in its art. Its legs move
 * slowly, it stops when the visitor asks for reduced motion, and it is
 * hidden from assistive technology.
 */
const SIZE = 320
const C = SIZE / 2

type Point = { x: number; y: number }

function ring(radius: number, count: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return { x: C + radius * Math.cos(a), y: C + radius * Math.sin(a) }
  })
}

function disc(cx: number, cy: number, radius: number): Point[] {
  const points: Point[] = []
  for (let y = -radius; y <= radius; y += 7) {
    for (let x = -radius; x <= radius; x += 7) {
      if (x * x + y * y <= radius * radius)
        points.push({ x: cx + x, y: cy + y })
    }
  }
  return points
}

function line(from: Point, to: Point, gap: number): Point[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  const steps = Math.max(1, Math.round(length / gap))
  return Array.from({ length: steps }, (_, i) => ({
    x: from.x + ((to.x - from.x) * (i + 1)) / steps,
    y: from.y + ((to.y - from.y) * (i + 1)) / steps,
  }))
}

/** Where each leg leaves the body, in degrees from the right. */
const LEG_ANGLES = [-62, -28, 8, 40]

/** A leg: out from the body to a raised knee, then down to the ring. */
function leg(side: 1 | -1, index: number) {
  const a = ((LEG_ANGLES[index] ?? 0) * Math.PI) / 180
  const start = {
    x: C + side * 20 * Math.cos(a),
    y: C + 4 + 20 * Math.sin(a),
  }
  const knee = {
    x: C + side * 84 * Math.cos(a - 0.35),
    y: C + 4 + 84 * Math.sin(a - 0.35) - 18,
  }
  const foot = {
    x: C + side * 122 * Math.cos(a + 0.12),
    y: C + 4 + 122 * Math.sin(a + 0.12),
  }
  return {
    origin: `${start.x}px ${start.y}px`,
    points: [...line(start, knee, 8), ...line(knee, foot, 8)],
  }
}

const LEGS = ([1, -1] as const).flatMap(side =>
  [0, 1, 2, 3].map(index => ({ side, index, ...leg(side, index) }))
)

const OUTER = ring(150, 84)
const INNER = ring(134, 56)
const HEAD = disc(C, C - 30, 14)
const BODY = disc(C, C + 12, 30)

export function SpiderMotif({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      role="presentation"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className={cn('text-foreground/30 pointer-events-none', className)}
    >
      {OUTER.map((p, i) => (
        <circle
          key={`o${i}`}
          cx={p.x}
          cy={p.y}
          r={1.4}
          className="fill-current"
        />
      ))}
      {INNER.map((p, i) => (
        <circle
          key={`i${i}`}
          cx={p.x}
          cy={p.y}
          r={1}
          className="fill-current opacity-60"
        />
      ))}
      {LEGS.map(({ side, index, origin, points }) => (
        <g
          key={`${side}${index}`}
          className="spider-leg"
          style={{
            transformOrigin: origin,
            animationDelay: `${index * 0.35 + (side === 1 ? 0 : 0.18)}s`,
            animationDirection: side === 1 ? 'normal' : 'reverse',
          }}
        >
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={2} className="fill-current" />
          ))}
        </g>
      ))}
      {HEAD.map((p, i) => (
        <circle
          key={`h${i}`}
          cx={p.x}
          cy={p.y}
          r={2.2}
          className="fill-id-ink"
        />
      ))}
      {BODY.map((p, i) => (
        <circle
          key={`b${i}`}
          cx={p.x}
          cy={p.y}
          r={2.2}
          className="fill-current"
        />
      ))}
      <circle cx={C} cy={C + 12} r={3.6} className="fill-id-ink" />
    </svg>
  )
}
