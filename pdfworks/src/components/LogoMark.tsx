export function LogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`${className} relative inline-block rounded-full bg-forest dark:bg-mint flex-shrink-0`}
    >
      <span className="absolute left-1/4 top-1/4 w-1/2 h-1/2 rounded-[50%_0_50%_0] bg-mint dark:bg-forest" />
    </span>
  )
}

