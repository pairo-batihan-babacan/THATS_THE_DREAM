import { ImageResponse } from 'next/og'
import { OgLogo } from '@/components/OgLogo'
import { getToolById } from '@/lib/tools-registry'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OgImage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool: toolId } = await params
  const tool = getToolById(toolId)
  // Unknown addresses get a cheap 404, so nobody can make the server draw images for made-up URLs.
  if (!tool) {
    return new Response('Not found', {
      status: 404,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
    })
  }
  const name = tool.name
  const description = tool.description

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

        {/* Tool name */}
        <div
          style={{
            fontSize: '72px',
            fontWeight: 800,
            color: '#ffffff',
            lineHeight: 1.05,
            letterSpacing: '-1.5px',
            marginBottom: '28px',
            maxWidth: '900px',
          }}
        >
          {name}
        </div>

        {/* Tool description */}
        <div
          style={{
            fontSize: '28px',
            color: '#B7CDBE',
            fontWeight: 400,
            maxWidth: '850px',
            lineHeight: 1.4,
            marginBottom: '48px',
          }}
        >
          {description}
        </div>

        {/* Footer badges */}
        <div style={{ display: 'flex', gap: '16px' }}>
          {['Free', 'No signup', 'Runs in your browser'].map((label) => (
            <div
              key={label}
              style={{
                backgroundColor: '#173A29',
                color: '#B7CDBE',
                fontSize: '22px',
                padding: '10px 20px',
                borderRadius: '8px',
                border: '1px solid #2D4A39',
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400' },
    },
  )
}
