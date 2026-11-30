import { ImageResponse } from 'next/og'
import { OgLogo } from '@/components/OgLogo'

export const dynamic = 'force-dynamic'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          backgroundColor: '#0C1A12',
          padding: '80px',
        }}
      >
        {/* Logo + site name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '40px' }}>
          <OgLogo size={88} />
          <div style={{ fontSize: '44px', fontWeight: 700, color: '#CFE8D5', letterSpacing: '-0.5px' }}>
            PDFworks
          </div>
        </div>

        {/* Tagline */}
        <div
          style={{
            fontSize: '64px',
            fontWeight: 800,
            color: '#ffffff',
            lineHeight: 1.1,
            letterSpacing: '-1px',
            marginBottom: '32px',
            maxWidth: '900px',
          }}
        >
          Free PDF &amp; File Tools
        </div>

        {/* Sub-tagline */}
        <div
          style={{
            fontSize: '28px',
            color: '#B7CDBE',
            fontWeight: 400,
          }}
        >
          No signup · No tracking · Files never leave your device
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      // The picture never changes between deploys, so let the CDN keep it instead of redrawing it.
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400' },
    },
  )
}
