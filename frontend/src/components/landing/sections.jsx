import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Command,
  Columns3,
  Flame,
  FolderKanban,
  Globe2,
  History,
  Layers,
  ListChecks,
  Lock,
  MousePointerClick,
  Rocket,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/display'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

const reveal = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
}

const inView = { once: true, margin: '-90px' }

function SectionHeading({ eyebrow, title, description, align = 'left' }) {
  return (
    <motion.div
      variants={reveal}
      initial="hidden"
      whileInView="show"
      viewport={inView}
      className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}
    >
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.02em] sm:text-[2.6rem]">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-relaxed text-muted">{description}</p>
      ) : null}
    </motion.div>
  )
}

const FEATURES = [
  {
    icon: Layers,
    title: 'One task, three views',
    body: 'List, board and calendar read the same data. Move a card, check a box or reschedule a week and nothing drifts out of sync.',
    span: 'sm:col-span-2',
  },
  {
    icon: Timer,
    title: 'Focus sessions',
    body: 'Pomodoro sessions with short and long breaks, a distraction-free surface, and a session history that feeds your streak.',
    span: '',
  },
  {
    icon: BarChart3,
    title: 'Analytics from your data',
    body: 'Completion rates, focus minutes and weekly trends computed from your own tasks and sessions.',
    span: '',
  },
  {
    icon: FolderKanban,
    title: 'Projects with deadlines',
    body: 'Deadlines, colours and icons, live completion percentages, and every task assigned to its project.',
    span: 'sm:col-span-2',
  },
  {
    icon: Trash2,
    title: 'Archive and restore',
    body: 'Archive, trash, restore and recurring tasks. Nothing disappears by accident and everything can come back.',
    span: '',
  },
  {
    icon: ShieldCheck,
    title: 'Private by default',
    body: 'Every request is scoped to your account on the server. Tasks and projects are never shared or listed across users.',
    span: '',
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="relative scroll-mt-24 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionHeading
          eyebrow="What's included"
          title="Six surfaces, one workspace."
          description="Capture, plan, execute, measure, recover and protect — all reading the same tasks."
        />

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <motion.article
              key={feature.title}
              variants={reveal}
              initial="hidden"
              whileInView="show"
              viewport={inView}
              transition={{ delay: index * 0.04 }}
              className={cn(
                'glass lift group relative overflow-hidden rounded-3xl p-6 sm:p-7',
                feature.span,
              )}
            >
              <div className="absolute -right-10 -top-14 h-32 w-32 rounded-full bg-accent/[0.15] blur-2xl transition-opacity duration-300 group-hover:opacity-100 opacity-60" />
              <span className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line/[0.20] bg-line/[0.08] text-accent2">
                <feature.icon size={19} aria-hidden />
              </span>
              <h3 className="relative mt-5 font-display text-lg font-semibold tracking-tight text-ink">
                {feature.title}
              </h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  {
    icon: Rocket,
    title: 'Create your orbit',
    body: 'Sign up, shape your preferences in a short onboarding, and open a workspace that already knows your rhythm.',
  },
  {
    icon: CalendarDays,
    title: 'Plan the week',
    body: 'Capture tasks in one keystroke, group them into projects, then spread them across a list, board or calendar.',
  },
  {
    icon: Zap,
    title: 'Enter focus',
    body: 'Run a 25-minute session, log it, and watch analytics and streaks turn your effort into visible momentum.',
  },
]

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative scroll-mt-24 py-24 sm:py-28">
      <div aria-hidden className="absolute inset-x-0 top-1/2 -z-10 h-64 -translate-y-1/2 bg-[radial-gradient(60%_100%_at_50%_50%,rgb(var(--accent)/0.14),transparent)]" />
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionHeading
          eyebrow="Getting started"
          title="Set up in about a minute."
          description="Sign up, choose your rhythm, then work the way you already do — in list, board or calendar."
          align="center"
        />

        <div className="relative mt-14 grid gap-4 md:grid-cols-3">
          <div aria-hidden className="absolute left-[16%] right-[16%] top-[3.4rem] hidden h-px bg-[linear-gradient(90deg,transparent,rgb(var(--line)/0.4),transparent)] md:block" />
          {STEPS.map((step, index) => (
            <motion.div
              key={step.title}
              variants={reveal}
              initial="hidden"
              whileInView="show"
              viewport={inView}
              transition={{ delay: index * 0.08 }}
              className="glass lift relative rounded-3xl p-7 text-center"
            >
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line/[0.22] bg-[linear-gradient(150deg,rgb(var(--accent)/0.35),rgb(var(--accent-3)/0.16))] text-ink">
                <step.icon size={21} aria-hidden />
              </span>
              <span className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.28em] text-faint">
                Step {index + 1}
              </span>
              <h3 className="mt-2 font-display text-lg font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

const SHOWCASE_TABS = [
  { value: 'workspace', label: 'Workspace', icon: ListChecks },
  { value: 'board', label: 'Board', icon: Columns3 },
  { value: 'focus', label: 'Focus', icon: Timer },
]

function WorkspacePreview() {
  return (
    <div className="grid gap-3 sm:grid-cols-[1.15fr_0.85fr]">
      <div className="flex flex-col gap-3">
        <div className="glass-row rounded-2xl p-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-faint">Today</p>
          <p className="mt-1 font-display text-lg font-semibold text-ink">Good evening — 3 of 5 done</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Total', value: '24' },
            { label: 'Completed', value: '17' },
            { label: 'Pending', value: '7' },
            { label: 'Overdue', value: '1' },
          ].map((tile) => (
            <div key={tile.label} className="glass-row rounded-2xl p-3.5">
              <p className="text-[10px] uppercase tracking-[0.16em] text-faint">{tile.label}</p>
              <p className="mt-1 font-display text-xl font-semibold text-ink">{tile.value}</p>
            </div>
          ))}
        </div>
        <div className="glass-row flex items-center gap-3 rounded-2xl px-4 py-3">
          <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
          <p className="truncate text-sm text-muted">Ship the onboarding flow</p>
          <span className="ml-auto text-[11px] text-faint">Today</span>
        </div>
      </div>
      <div className="glass-row flex flex-col gap-2 rounded-2xl p-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-faint">Weekly productivity</p>
        <div className="mt-1 flex h-28 items-end gap-2">
          {[38, 62, 44, 78, 55, 88, 66].map((height, index) => (
            <span
              key={index}
              style={{ height: `${height}%` }}
              className="flex-1 rounded-t-md bg-[linear-gradient(180deg,rgb(var(--accent-2)/0.9),rgb(var(--accent)/0.35))]"
            />
          ))}
        </div>
        <p className="mt-1 text-xs text-faint">Completed tasks per day</p>
      </div>
    </div>
  )
}

function BoardPreview() {
  const columns = [
    { title: 'To do', tone: 'text-faint', items: ['Draft the launch note', 'Review Q1 metrics'] },
    { title: 'In progress', tone: 'text-azure', items: ['Rebuild the settings page'] },
    { title: 'Done', tone: 'text-success', items: ['Weekly planning', 'Focus streak 12 days'] },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {columns.map((column) => (
        <div key={column.title} className="glass-row flex flex-col gap-2 rounded-2xl p-3">
          <p className={cn('px-1 text-[11px] font-semibold uppercase tracking-[0.18em]', column.tone)}>
            {column.title}
          </p>
          {column.items.map((task) => (
            <div key={task} className="rounded-xl border border-line/[0.12] bg-line/[0.06] p-3">
              <p className="text-[13px] leading-snug text-ink">{task}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent2" aria-hidden />
                <span className="text-[10px] uppercase tracking-[0.14em] text-faint">Medium</span>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function FocusPreview() {
  return (
    <div className="grid gap-3 sm:grid-cols-[0.9fr_1.1fr]">
      <div className="glass-row flex flex-col items-center justify-center rounded-2xl p-6">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-line/[0.16]" />
          <span className="absolute inset-2 rounded-full border-2 border-transparent border-t-accent2 border-r-magenta/[0.70]" />
          <div className="text-center">
            <p className="font-display text-4xl font-semibold tracking-tight text-ink">25:00</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.24em] text-faint">Deep work</p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <span className="rounded-full border border-line/[0.20] px-3 py-1 text-[11px] text-ink">Focus</span>
          <span className="rounded-full border border-line/[0.12] px-3 py-1 text-[11px] text-faint">Short break</span>
          <span className="rounded-full border border-line/[0.12] px-3 py-1 text-[11px] text-faint">Long break</span>
        </div>
      </div>
      <div className="glass-row flex flex-col gap-3 rounded-2xl p-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-faint">Session history</p>
        {[
          { title: 'Deep work · 25 min', time: 'Today, 14:20' },
          { title: 'Deep work · 25 min', time: 'Today, 09:40' },
          { title: 'Long break · 15 min', time: 'Yesterday' },
        ].map((session) => (
          <div key={session.time} className="flex items-center gap-2.5 border-b border-line/[0.08] pb-2 last:border-none">
            <CheckCircle2 size={14} className="text-success" aria-hidden />
            <p className="min-w-0 flex-1 truncate text-[13px] text-ink">{session.title}</p>
            <span className="text-[11px] text-faint">{session.time}</span>
          </div>
        ))}
        <div className="mt-auto flex items-center gap-2 text-xs text-muted">
          <Flame size={14} className="text-magenta" aria-hidden />
          Streak grows with every completed session
        </div>
      </div>
    </div>
  )
}

export function ShowcaseSection() {
  const [tab, setTab] = useState('workspace')

  return (
    <section id="showcase" className="relative scroll-mt-24 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Inside the product"
            title="One workspace. Three angles."
            description="The same data, rendered with the detail each decision needs."
          />
          <Segmented options={SHOWCASE_TABS} value={tab} onChange={setTab} label="Product preview" />
        </div>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="glass relative mt-10 overflow-hidden rounded-[2rem] p-3 sm:p-5"
        >
          <div className="mb-3 flex items-center gap-2 px-2 pt-1">
            <span className="h-2.5 w-2.5 rounded-full bg-danger/[0.70]" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/[0.70]" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-success/[0.70]" aria-hidden />
            <span className="ml-3 rounded-full border border-line/[0.14] bg-line/[0.06] px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-faint">
              taskflow / {tab}
            </span>
          </div>
          <div className="rounded-2xl border border-line/[0.10] bg-[#0A0814]/60 p-3 sm:p-4">
            {tab === 'workspace' ? <WorkspacePreview /> : null}
            {tab === 'board' ? <BoardPreview /> : null}
            {tab === 'focus' ? <FocusPreview /> : null}
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function Counter({ value }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!value) {
      setDisplay(0)
      return undefined
    }
    let frame = 0
    const start = performance.now()
    const duration = 1100
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      setDisplay(Math.round(value * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <>{new Intl.NumberFormat('en-GB').format(display)}</>
}

export function StatsSection() {
  const { data } = useQuery({
    queryKey: ['public-stats'],
    queryFn: () => api.get('/api/public/stats'),
    staleTime: 60_000,
  })

  const stats = [
    { label: 'Tasks completed', value: data?.tasksCompleted ?? 0, icon: CheckCircle2 },
    { label: 'Focus minutes logged', value: data?.focusMinutes ?? 0, icon: Timer },
    { label: 'Tasks captured', value: data?.tasksCreated ?? 0, icon: Sparkles },
  ]

  return (
    <section className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="glass relative overflow-hidden rounded-[2rem] p-8 sm:p-12">
          <div aria-hidden className="halo -right-10 -top-16 h-72 w-72 bg-accent/[0.35]" />
          <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <span className="eyebrow">Platform totals</span>
              <h2 className="mt-4 font-display text-2xl font-semibold leading-tight tracking-[-0.02em] sm:text-3xl">
                Counted from real accounts.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Completed tasks, logged focus minutes and everything captured so far — read straight
                from the TaskFlow database. Nothing here is mocked.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {stats.map((stat) => (
                <div key={stat.label} className="glass-row rounded-2xl p-4">
                  <stat.icon size={16} className="text-accent2" aria-hidden />
                  <p className="mt-3 font-display text-2xl font-semibold text-ink">
                    <Counter value={stat.value} />
                  </p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-faint">{stat.label}</p>
                </div>
              ))
              }
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function FinalCtaSection() {
  return (
    <section className="relative py-24 sm:py-28">
      <div className="mx-auto max-w-5xl px-6 lg:px-10">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="show"
          viewport={inView}
          className="glass relative overflow-hidden rounded-[2.2rem] px-8 py-14 text-center sm:px-14"
        >
          <div aria-hidden className="halo left-1/2 top-[-30%] h-80 w-80 -translate-x-1/2 bg-accent/[0.45]" />
          <div aria-hidden className="absolute inset-0 grid-lines opacity-40" />
          <div className="relative">
            <span className="eyebrow">Get started</span>
            <h2 className="mx-auto mt-4 max-w-xl font-display text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-[2.9rem]">
              Start with this week.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Create an account, pick your rhythm, and open a workspace built around the tasks you
              already have.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/signup">
                <Button size="lg" variant="gradient" className="group">
                  Create account
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Button>
              </Link>
              <Link to="/signin">
                <Button size="lg" variant="glass">
                  Log in
                </Button>
              </Link>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-xs text-faint">
              <Command size={13} aria-hidden />
              Press ⌘K inside the workspace to move without the mouse
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Showcase', href: '#showcase' },
      { label: 'Log in', href: '/signin' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Create an account', href: '/signup' },
      { label: 'Log in', href: '/signin' },
    ],
  },
]

export function LandingFooter() {
  return (
    <footer className="relative border-t border-line/[0.10] py-14">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo size={32} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              A task manager for planning, focus and progress. Your tasks and sessions, kept in one
              place.
            </p>
            <p className="mt-5 inline-flex items-center gap-2 text-xs text-faint">
              <Globe2 size={13} aria-hidden />
              Designed for deep work, everywhere
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-faint">
                  {column.title}
                </h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith('#') ? (
                        <a
                          href={link.href}
                          className="text-sm text-muted transition hover:text-ink"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link to={link.href} className="text-sm text-muted transition hover:text-ink">
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line/[0.10] pt-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} TaskFlow. Your focus, your universe.</p>
          <p className="inline-flex items-center gap-2">
            <Lock size={12} aria-hidden />
            Sessions and data are isolated per account
            <span aria-hidden>·</span>
            <MousePointerClick size={12} aria-hidden />
            Accessible by keyboard
          </p>
        </div>
      </div>
    </footer>
  )
}
