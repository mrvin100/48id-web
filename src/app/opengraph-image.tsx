import { ImageResponse } from 'next/og'

export const alt = '48ID, one identity for the K48 community'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const ACCENT = '#C6F432'
const BACKGROUND = '#0B0D0A'

/** The preview shown when a link to the 48ID portal is shared. */
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        color: '#F4F4F0',
        backgroundColor: BACKGROUND,
        backgroundImage:
          'radial-gradient(circle, rgba(255,255,255,0.14) 1.5px, transparent 1.5px)',
        backgroundSize: '28px 28px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            border: `2px dashed ${ACCENT}`,
            color: ACCENT,
            fontSize: 20,
          }}
        >
          48
        </div>
        <div style={{ display: 'flex', fontSize: 26, letterSpacing: 2 }}>
          48ID
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 72,
            fontWeight: 600,
            lineHeight: 1.05,
            letterSpacing: -2,
          }}
        >
          One K48 identity, verified once, trusted everywhere.
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#A1A1AA' }}>
          Sign in once for 48hub and every K48 application.
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: 20,
          letterSpacing: 3,
          color: ACCENT,
        }}
      >
        KFOKAM48 · IDENTITY SERVICE
      </div>
    </div>,
    size
  )
}
