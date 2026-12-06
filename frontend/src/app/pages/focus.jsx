import { motion } from 'framer-motion'
import {
  Flame,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer as TimerIcon,
  Sparkles,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Skeleton } from '@/components/ui/display'
import { Field, Select } from '@/components/ui/field'
import { useToast } from '@/context/toast'
import { useFocusQuery, useSaveFocusSession, useTasksQuery } from '@/hooks/queries'
import { PageHeader } from '../components/page-header'
import { cn, formatMinutes, pluralize, todayKey } from '@/lib/utils'

const MODES = [
  { value: 'focus', label: 'Focus', minutes: 25, hint: 'Deep work block' },
  { value: 'short_break', label: 'Short break', minutes: 5, hint: 'Reset your eyes' },
  { value: 'long_break', label: 'Long break', minutes: 15, hint: 'Full recharge' },
]

const formatClock = (seconds) => {
  const safe = Math.max(0, seconds)
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}

function TimerDial({ remaining, total, label, immersive = false }) {
  const progress = total ? 1 - remaining / total : 0
  const radius = 88
  const circumference = 2 * Math.PI * radius

  return (
    <div
      className={cn(
        'relative flex items-center justify-center',
        immersive ? 'h-[19rem] w-[19rem] sm:h-[24rem] sm:w-[24rem]' : 'h-[16rem] w-[16rem] sm:h-[19rem] sm:w-[19rem]',
      )}
    >
      <span className="absolute inset-[-8%] rounded-full border border-line/[0.10]" aria-hidden />
      <span className="absolute inset-[-16%] animate-orbit rounded-full border border-line/[0.10]" aria-hidden>
        <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-accent2 shadow-[0_0_14px_4px_rgb(167,139,250/0.55)]" />
      </span>
      <span className="absolute inset-[-24%] rounded-full border border-magenta/[0.12]" aria-hidden />

      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id="focus-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="55%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r={radius} fill="none" stroke="rgb(var(--line) / 0.14)" strokeWidth="5" />
        <motion.circle
          cx="100"
          cy="100"
          r={radius}
          fill="none"
          stroke="url(#focus-ring)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: circumference * (1 - progress) }}
          transition={{ duration: 0.6, ease: 'linear' }}
        />
      </svg>

      <div className="relative text-center">
        <p
          className={cn(
            'font-display font-semibold tracking-tight text-ink',
            immersive ? 'text-6xl sm:text-7xl' : 'text-5xl',
          )}
        >
          {formatClock(remaining)}
        </p>
        <p className="mt-2 text-[11px] uppercase tracking-[0.26em] text-faint">{label}</p>
      </div>
    </div>
  )
}

export default function FocusPage() {
  const toast = useToast()
  const { data, isLoading } = useFocusQuery()
  const { data: tasksData } = useTasksQuery({ view: 'open', limit: 120 })
  const saveSession = useSaveFocusSession()

  const [mode, setMode] = useState('focus')
  const [remaining, setRemaining] = useState(MODES[0].minutes * 60)
  const [running, setRunning] = useState(false)
  const [immersive, setImmersive] = useState(false)
  const [taskId, setTaskId] = useState('')
  const [focusCount, setFocusCount] = useState(0)

  const activeMode = MODES.find((entry) => entry.value === mode) ?? MODES[0]
  const total = activeMode.minutes * 60
  const startedRef = useRef(null)
  const finishedRef = useRef(false)

  const logSession = useCallback(
    (completed) => {
      saveSession.mutate(
        {
          taskId: taskId || null,
          mode,
          durationMinutes: activeMode.minutes,
          completed,
          startedAt: startedRef.current ?? undefined,
        },
        {
          onSuccess: () => {
            if (completed) {
              toast.success(
                mode === 'focus' ? 'Focus session logged' : 'Break complete',
                `${activeMode.minutes} minutes · ${mode === 'focus' ? 'deep work' : 'recovery'}`,
              )
            }
          },
          onError: (error) => toast.error('Could not save the session', error.message),
        },
      )
    },
    [activeMode.minutes, mode, saveSession, taskId, toast],
  )

  useEffect(() => {
    if (!running) return undefined

    if (!startedRef.current) startedRef.current = new Date().toISOString()
    finishedRef.current = false

    const interval = window.setInterval(() => {
      setRemaining((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearInterval(interval)
  }, [running])

  useEffect(() => {
    if (remaining !== 0 || !running || finishedRef.current) return
    finishedRef.current = true
    setRunning(false)
    logSession(true)

    if (mode === 'focus') {
      const nextCount = focusCount + 1
      setFocusCount(nextCount)
      const nextMode = nextCount % 4 === 0 ? 'long_break' : 'short_break'
      setMode(nextMode)
      setRemaining((MODES.find((entry) => entry.value === nextMode) ?? MODES[1]).minutes * 60)
    } else {
      setMode('focus')
      setRemaining(MODES[0].minutes * 60)
    }
    startedRef.current = null
  }, [remaining, running, mode, focusCount, logSession])

  useEffect(() => {
    if (!immersive) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setImmersive(false)
      if (event.key === ' ') {
        event.preventDefault()
        setRunning((current) => !current)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [immersive])

  const selectMode = (next) => {
    const entry = MODES.find((item) => item.value === next) ?? MODES[0]
    setMode(next)
    setRunning(false)
    setRemaining(entry.minutes * 60)
    startedRef.current = null
    finishedRef.current = false
  }

  const toggle = () => {
    if (remaining === 0) {
      setRemaining(total)
      startedRef.current = null
    }
    setRunning((current) => !current)
  }

  const reset = () => {
    setRunning(false)
    setRemaining(total)
    startedRef.current = null
    finishedRef.current = false
  }

  const skip = () => {
    setRunning(false)
    setMode(mode === 'focus' ? 'short_break' : 'focus')
    const next = MODES.find((entry) => entry.value === (mode === 'focus' ? 'short_break' : 'focus'))
    setRemaining((next ?? MODES[0]).minutes * 60)
    startedRef.current = null
    finishedRef.current = false
    toast.info('Skipped ahead', 'The next block is ready when you are.')
  }

  const stats = data?.stats
  const sessions = data?.sessions ?? []
  const tasks = tasksData?.tasks ?? []
  const today = todayKey()

  const controls = (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Button size="lg" variant="gradient" onClick={toggle} className="min-w-[9.5rem]">
        {running ? (
          <>
            <Pause size={17} aria-hidden />
            Pause
          </>
        ) : (
          <>
            <Play size={17} aria-hidden />
            {remaining === total ? 'Start' : 'Resume'}
          </>
        )}
      </Button>
      <Button size="lg" variant="glass" onClick={reset}>
        <RotateCcw size={16} aria-hidden />
        Reset
      </Button>
      <Button size="lg" variant="ghost" onClick={skip}>
        <SkipForward size={16} aria-hidden />
        Skip
      </Button>
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Focus mode"
        title="One task. One timer."
        description="Immersive deep work sessions with honest logging, real streaks and nothing else on screen."
        actions={
          <Button variant="glass" onClick={() => setImmersive(true)}>
            <Maximize2 size={15} aria-hidden />
            Distraction-free
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="relative overflow-hidden rounded-3xl border border-line/[0.14] bg-[radial-gradient(120%_100%_at_50%_0%,rgb(var(--accent)/0.2),transparent_60%)] p-6 sm:p-8">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="halo left-1/2 top-[-20%] h-72 w-72 -translate-x-1/2 bg-accent/[0.30]" />
            <div className="absolute inset-0 noise" />
          </div>

          <div className="relative flex flex-col items-center gap-6">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {MODES.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  onClick={() => selectMode(entry.value)}
                  aria-pressed={mode === entry.value}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                    mode === entry.value
                      ? 'border-accent/[0.50] bg-accent/[0.20] text-ink'
                      : 'border-line/[0.16] text-muted hover:border-line/[0.30] hover:text-ink',
                  )}
                >
                  {entry.label}
                  <span className="ml-1.5 text-[10px] text-faint">{entry.minutes}m</span>
                </button>
              ))}
            </div>

            <TimerDial remaining={remaining} total={total} label={activeMode.hint} />

            {controls}

            <div className="w-full max-w-sm">
              <Field label="Attach a task" hint="Logged with this session." htmlFor="focus-task">
                <Select id="focus-task" value={taskId} onChange={(event) => setTaskId(event.target.value)}>
                  <option value="">No specific task</option>
                  {tasks.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Focus stats
              </h2>
              <Flame size={16} className="text-magenta" aria-hidden />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="glass-row rounded-2xl p-3.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-faint">Today</p>
                <p className="mt-1 font-display text-xl font-semibold text-ink">
                  {formatMinutes(stats?.todayMinutes ?? 0)}
                </p>
              </div>
              <div className="glass-row rounded-2xl p-3.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-faint">This week</p>
                <p className="mt-1 font-display text-xl font-semibold text-ink">
                  {formatMinutes(stats?.weekMinutes ?? 0)}
                </p>
              </div>
              <div className="glass-row rounded-2xl p-3.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-faint">Streak</p>
                <p className="mt-1 font-display text-xl font-semibold text-ink">
                  {stats?.streak ?? 0}
                  <span className="ml-1 text-xs font-medium text-muted">days</span>
                </p>
              </div>
              <div className="glass-row rounded-2xl p-3.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-faint">Sessions</p>
                <p className="mt-1 font-display text-xl font-semibold text-ink">
                  {stats?.totalSessions ?? 0}
                </p>
              </div>
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-faint">
              <Sparkles size={12} aria-hidden />
              Streak grows when you complete tasks or focus blocks on a day.
            </p>
          </section>

          <section className="glass flex min-h-0 flex-1 flex-col rounded-3xl p-5">
            <div className="flex items-center gap-2">
              <History size={15} className="text-accent2" aria-hidden />
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Session history
              </h2>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                </div>
              ) : sessions.length ? (
                <ul className="flex flex-col gap-2">
                  {sessions.slice(0, 12).map((session) => (
                    <li
                      key={session.id}
                      className="flex items-center gap-2.5 rounded-xl border border-line/[0.10] bg-line/[0.03] px-3 py-2"
                    >
                      <TimerIcon
                        size={13}
                        className={session.mode === 'focus' ? 'text-accent2' : 'text-azure'}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] text-ink">
                          {session.mode === 'focus' ? 'Deep work' : session.mode === 'short_break' ? 'Short break' : 'Long break'}
                          {session.taskTitle ? ` · ${session.taskTitle}` : ''}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-faint">
                          {session.endedOn === today ? 'Today' : session.endedOn} ·{' '}
                          {session.durationMinutes} min
                        </span>
                      </span>
                      <Badge tone={session.completed ? 'mint' : 'neutral'}>
                        {session.completed ? 'Completed' : 'Stopped'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  compact
                  icon={TimerIcon}
                  title="No sessions yet"
                  description="Start the timer and your history writes itself."
                />
              )}
            </div>

            {saveSession.isPending ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-faint" role="status">
                <Loader2 size={12} className="animate-spin" aria-hidden />
                Saving session…
              </p>
            ) : null}
          </section>
        </div>
      </div>

      <p className="text-[11px] text-faint">
        {pluralize(focusCount, 'focus block')} completed in this sitting · sessions are saved to your
        account, not this device.
      </p>

      {immersive ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-bg"
          role="dialog"
          aria-modal="true"
          aria-label="Distraction-free focus mode"
        >
          <div aria-hidden className="absolute inset-0">
            <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_50%_0%,rgb(var(--accent)/0.26),transparent_62%)]" />
            <div className="halo left-1/2 top-1/4 h-[30rem] w-[30rem] -translate-x-1/2 bg-accent/[0.25]" />
            <div className="absolute inset-0 noise" />
          </div>

          <button
            type="button"
            onClick={() => setImmersive(false)}
            className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-line/[0.20] px-3 py-1.5 text-xs text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
            aria-label="Leave distraction-free mode"
          >
            <Minimize2 size={13} aria-hidden />
            Exit
          </button>

          <div className="relative flex flex-col items-center gap-8">
            <TimerDial remaining={remaining} total={total} label={activeMode.label} immersive />
            {controls}
            <p className="text-xs text-faint">
              {taskId
                ? `Focused on: ${tasks.find((task) => task.id === taskId)?.title ?? 'a task'}`
                : 'Nothing else needs to exist right now.'}
            </p>
          </div>
        </motion.div>
      ) : null}
    </div>
  )
}
