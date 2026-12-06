import { motion } from 'framer-motion'
import { Check, Loader2 } from 'lucide-react'
import { useId } from 'react'

import { cn, initials, priorityMeta, STATUSES } from '@/lib/utils'

const TONES = {
  violet: 'border-line/[0.25] bg-accent/[0.12] text-accent2',
  magenta: 'border-magenta/[0.25] bg-magenta/[0.12] text-magenta',
  azure: 'border-azure/[0.25] bg-azure/[0.12] text-azure',
  amber: 'border-warning/[0.25] bg-warning/[0.12] text-warning',
  rose: 'border-danger/[0.25] bg-danger/[0.12] text-danger',
  mint: 'border-success/[0.25] bg-success/[0.12] text-success',
  neutral: 'border-line/[0.16] bg-line/[0.08] text-muted',
}

export function Badge({ tone = 'violet', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        TONES[tone] ?? TONES.violet,
        className,
      )}
    >
      {children}
    </span>
  )
}

export function PriorityBadge({ priority }) {
  const meta = priorityMeta(priority)
  return <Badge tone={meta.tone}>{meta.label}</Badge>
}

export function StatusBadge({ status }) {
  const label = STATUSES.find((entry) => entry.value === status)?.label ?? 'To do'
  const tone = status === 'done' ? 'mint' : status === 'in_progress' ? 'azure' : 'neutral'
  return <Badge tone={tone}>{label}</Badge>
}

export function Avatar({ name = '', size = 36, className }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-line/[0.25] bg-[linear-gradient(140deg,rgb(var(--accent)/0.55),rgb(var(--accent-3)/0.35))] font-display font-semibold text-white',
        className,
      )}
    >
      {initials(name) || 'T'}
    </span>
  )
}

export function Segmented({ options, value, onChange, label, className, size = 'md' }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-line/[0.16] bg-line/[0.06] p-1',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative rounded-full font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
              size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-1.5 text-[13px]',
              active ? 'text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {active ? (
              <motion.span
                layoutId={`segmented-${label ?? 'group'}`}
                className="absolute inset-0 rounded-full border border-line/[0.25] bg-white/[0.09]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            ) : null}
            <span className="relative flex items-center gap-1.5">
              {option.icon ? <option.icon size={13} aria-hidden /> : null}
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl border border-line/[0.10] bg-line/[0.06]',
        className,
      )}
    />
  )
}

export function Spinner({ label = 'Loading', className }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm text-muted', className)} role="status">
      <Loader2 size={16} className="animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className, compact = false }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed border-line/[0.18] bg-line/[0.03] px-6 text-center',
        compact ? 'py-8' : 'py-14',
        className,
      )}
    >
      {Icon ? (
        <span className="glass mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl text-accent2">
          <Icon size={22} aria-hidden />
        </span>
      ) : null}
      <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Switch({ checked, onChange, label, description, id }) {
  const generated = useId()
  const switchId = id ?? generated
  return (
    <div className="flex items-center justify-between gap-6">
      <span className="min-w-0">
        <label htmlFor={switchId} className="block text-sm font-medium text-ink">
          {label}
        </label>
        {description ? (
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{description}</span>
        ) : null}
      </span>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
          checked ? 'border-accent/[0.50] bg-accent/[0.70]' : 'border-line/[0.25] bg-line/[0.12]',
        )}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm',
            checked ? 'left-[1.6rem]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  )
}

export function Checkbox({ checked, onChange, label, className, size = 'md' }) {
  const count = size === 'sm' ? 20 : 24
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation()
        onChange(!checked)
      }}
      style={{ width: count, height: count }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
        checked
          ? 'border-success/[0.50] bg-success/[0.25] text-success'
          : 'border-line/[0.30] bg-transparent text-transparent hover:border-line/[0.60]',
        className,
      )}
    >
      <motion.span
        initial={false}
        animate={{ scale: checked ? 1 : 0.6, opacity: checked ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 26 }}
      >
        <Check size={size === 'sm' ? 12 : 14} strokeWidth={3} aria-hidden />
      </motion.span>
    </button>
  )
}

export function ProgressRing({ value = 0, size = 68, thickness = 6, label, tone = 'accent' }) {
  const gradientId = useId().replace(/:/g, '')
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(1, value))

  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={tone === 'magenta' ? '#F472B6' : '#A78BFA'} />
            <stop offset="100%" stopColor={tone === 'magenta' ? '#A78BFA' : '#8B5CF6'} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(var(--line) / 0.16)"
          strokeWidth={thickness}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="absolute font-display text-[13px] font-semibold text-ink">
        {label ?? `${Math.round(clamped * 100)}%`}
      </span>
    </span>
  )
}
