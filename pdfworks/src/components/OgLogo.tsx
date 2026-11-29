/**
 * The same mark as LogoMark / icon.svg, built from shapes plus an absolutely positioned
 * label so it renders inside next/og (satori does not draw text inside an inline svg).
 */
export function OgLogo({ size = 96 }: { size?: number }) {
  const k = size / 32
  return (
    <div style={{ position: 'relative', display: 'flex', width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <rect width="32" height="32" rx="7" fill="#1F4D36" />
        <path d="M8.5 4.5h10.2L24.5 10.3V27.5h-16z" fill="#F3F6EF" />
        <path d="M18.7 4.5v5.8h5.8z" fill="#9CCDB0" />
        <rect x="5" y="15.5" width="22" height="9" rx="2" fill="#2F7A52" />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 5 * k,
          top: 15.5 * k,
          width: 22 * k,
          height: 9 * k,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontSize: 6.6 * k,
          fontWeight: 800,
          letterSpacing: 0.2 * k,
        }}
      >
        PDF
      </div>
    </div>
  )
}
