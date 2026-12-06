import { motion } from 'framer-motion'
import { useId } from 'react'

import { cn } from '@/lib/utils'

const linePath = (points) => {
  if (!points.length) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index]
    const next = points[index + 1]
    const midX = (current.x + next.x) / 2
    path += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`
  }
  return path
}

export function AreaChart({
  data = [],
  valueKey = 'value',
  labelKey = 'label',
  height = 200,
  className,
  colorFrom = '#A78BFA',
  colorTo = '#8B5CF6',
}) {
  const gradientId = useId().replace(/:/g, '')
  const width = 640
  const top = 18
  const bottom = 26
  const left = 6
  const right = 6
  const max = Math.max(1, ...data.map((entry) => Number(entry[valueKey]) || 0))
  const innerWidth = width - left - right
  const innerHeight = height - top - bottom
  const stepX = data.length > 1 ? innerWidth / (data.length - 1) : 0

  const points = data.map((entry, index) => ({
    x: left + index * stepX,
    y: top + innerHeight * (1 - (Number(entry[valueKey]) || 0) / max),
    entry,
  }))

  const path = linePath(points)
  const area = points.length
    ? `${path} L ${points[points.length - 1].x} ${height - bottom} L ${points[0].x} ${height - bottom} Z`
    : ''

  return (
    <div className={cn('w-full', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Activity over time">
        <defs>
          <linearGradient id={`fill-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorFrom} stopOpacity="0.38" />
            <stop offset="100%" stopColor={colorTo} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`stroke-${gradientId}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={colorFrom} />
            <stop offset="100%" stopColor="#F472B6" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1={left}
            x2={width - right}
            y1={top + innerHeight * ratio}
            y2={top + innerHeight * ratio}
            stroke="rgb(var(--line) / 0.1)"
            strokeDasharray="3 7"
          />
        ))}

        {area ? <motion.path d={area} fill={`url(#fill-${gradientId})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} /> : null}
        {path ? (
          <motion.path
            d={path}
            fill="none"
            stroke={`url(#stroke-${gradientId})`}
            strokeWidth={2.4}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          />
        ) : null}

        {points.map((point, index) => (
          <g key={`${point.entry[labelKey] ?? index}`}>
            {index === points.length - 1 && Number(point.entry[valueKey]) > 0 ? (
              <circle cx={point.x} cy={point.y} r={4} fill="#F472B6" stroke="#0B0814" strokeWidth={2} />
            ) : null}
            {data.length <= 14 || index % Math.ceil(data.length / 10) === 0 ? (
              <text
                x={Math.min(Math.max(point.x, 18), width - 18)}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                fill="rgb(var(--ink-faint))"
              >
                {point.entry[labelKey]}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </div>
  )
}

export function WeeklyBars({ data = [], valueKey = 'value', labelKey = 'label', className }) {
  const max = Math.max(1, ...data.map((entry) => Number(entry[valueKey]) || 0))

  return (
    <div className={cn('flex h-40 items-end gap-2.5', className)} role="img" aria-label="Weekly activity">
      {data.map((entry, index) => {
        const value = Number(entry[valueKey]) || 0
        const ratio = value / max
        return (
          <div key={entry[labelKey] ?? index} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <span className="text-[10px] font-medium text-faint">{value || ''}</span>
            <motion.div
              initial={{ height: 4, opacity: 0.4 }}
              animate={{ height: `${Math.max(6, ratio * 100)}%`, opacity: 1 }}
              transition={{ duration: 0.6, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'w-full max-w-[2.6rem] rounded-t-lg rounded-b-sm',
                value
                  ? 'bg-[linear-gradient(180deg,rgb(var(--accent-2)/0.95),rgb(var(--accent)/0.5))]'
                  : 'bg-line/[0.12]',
              )}
            />
            <span className="truncate text-[10px] uppercase tracking-[0.12em] text-faint">
              {entry[labelKey]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function HorizontalBars({ data = [], valueKey = 'value', labelKey = 'label', colorKey, className }) {
  const max = Math.max(1, ...data.map((entry) => Number(entry[valueKey]) || 0))

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {data.map((entry, index) => (
        <div key={entry.id ?? entry[labelKey] ?? index} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate text-muted">{entry[labelKey]}</span>
            <span className="font-medium text-ink">{Number(entry[valueKey]) || 0}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/[0.10]">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${((Number(entry[valueKey]) || 0) / max) * 100}%` }}
              transition={{ duration: 0.7, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{
                background: entry[colorKey]
                  ? entry[colorKey]
                  : 'linear-gradient(90deg, rgb(var(--accent-2)), rgb(var(--accent-3)))',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export function Donut({ value = 0, label = 'Completion', caption, size = 168, className }) {
  const gradientId = useId().replace(/:/g, '')
  const thickness = 14
  const radius = (size - thickness) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(1, value))

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`${label}: ${Math.round(clamped * 100)} percent`}>
          <defs>
            <linearGradient id={`donut-${gradientId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="55%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgb(var(--line) / 0.14)" strokeWidth={thickness} />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#donut-${gradientId})`}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - clamped) }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-semibold text-ink">{Math.round(clamped * 100)}%</span>
          <span className="text-[11px] uppercase tracking-[0.18em] text-faint">{label}</span>
        </div>
      </div>
      {caption ? <p className="mt-3 text-xs text-muted">{caption}</p> : null}
    </div>
  )
}
