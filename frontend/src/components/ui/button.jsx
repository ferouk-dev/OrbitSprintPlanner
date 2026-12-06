import { forwardRef } from 'react'

import { cn } from '@/lib/utils'

const BASE =
  'inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.70] focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50'

const VARIANTS = {
  primary:
    'bg-accent text-white shadow-[0_18px_45px_-20px_rgb(var(--accent)/0.95)] hover:bg-accent2 hover:shadow-[0_22px_55px_-18px_rgb(var(--accent-2)/0.9)] active:scale-[0.98]',
  gradient:
    'bg-[linear-gradient(118deg,#C4B5FD,#A78BFA_44%,#F472B6)] text-[#1B0A2B] shadow-[0_20px_55px_-22px_rgb(var(--accent)/0.9)] hover:brightness-110 active:scale-[0.98]',
  glass:
    'glass text-ink hover:border-line/[0.35] hover:bg-white/[0.09] active:scale-[0.98]',
  outline:
    'border border-line/[0.25] text-ink hover:border-line/[0.45] hover:bg-line/[0.10] active:scale-[0.98]',
  ghost: 'text-muted hover:bg-line/[0.10] hover:text-ink',
  subtle: 'bg-line/[0.10] text-ink hover:bg-line/[0.20]',
  danger: 'border border-danger/[0.30] bg-danger/[0.15] text-danger hover:bg-danger/[0.25]',
}

const SIZES = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-7 text-[15px]',
}

export const Button = forwardRef(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      {...props}
    >
      {children}
    </button>
  )
})

export const IconButton = forwardRef(function IconButton(
  { className, label, size = 'md', type = 'button', children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center rounded-full text-muted transition duration-200 hover:bg-line/[0.12] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.70]',
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
})
