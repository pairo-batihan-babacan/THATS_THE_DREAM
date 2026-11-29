/**
 * The PDFworks mark: a page with a folded corner and a green "PDF" tag.
 * Same artwork as app/icon.svg (the favicon), so the site and the browser tab match.
 */
export function LogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className={`${className} flex-shrink-0`} xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="7" fill="#1F4D36" />
      <path d="M8.5 4.5h10.2L24.5 10.3V27.5h-16z" fill="#F3F6EF" />
      <path d="M18.7 4.5v5.8h5.8z" fill="#9CCDB0" />
      <rect x="5" y="15.5" width="22" height="9" rx="2" fill="#2F7A52" />
      <text
        x="16" y="22.4" textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif" fontWeight="800" fontSize="6.6" letterSpacing=".2" fill="#FFFFFF"
      >PDF</text>
    </svg>
  )
}
