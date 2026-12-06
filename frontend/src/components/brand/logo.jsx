import { cn } from '@/lib/utils'

export function Logo({ size = 34, showWord = true, className }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="relative inline-flex shrink-0" style={{ width: size, height: size }} aria-hidden>
        <svg viewBox="0 0 40 40" width={size} height={size}>
          <defs>
            <radialGradient id="logo-core" cx="34%" cy="30%" r="78%">
              <stop offset="0%" stopColor="#E9D5FF" />
              <stop offset="52%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#4C1D95" />
            </radialGradient>
            <linearGradient id="logo-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="20" r="8.2" fill="url(#logo-core)" />
          <ellipse
            cx="20"
            cy="20"
            rx="15.5"
            ry="6"
            fill="none"
            stroke="url(#logo-ring)"
            strokeWidth="1.7"
            transform="rotate(-24 20 20)"
            opacity="0.9"
          />
          <circle cx="31.4" cy="11.4" r="1.9" fill="#C4B5FD" />
        </svg>
      </span>
      {showWord ? (
        <span className="font-display text-[17px] font-semibold tracking-tight text-ink">
          Task<span className="text-gradient">Flow</span>
        </span>
      ) : null}
    </span>
  )
}
