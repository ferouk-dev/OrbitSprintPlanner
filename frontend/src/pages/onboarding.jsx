import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock4,
  Gauge,
  Loader2,
  Moon,
  Palette,
  Sparkles,
  Sun,
  User,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/display'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { useAuth } from '@/context/auth'
import { useTheme } from '@/context/theme'
import { useToast } from '@/context/toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

const STEPS = [
  { key: 'welcome', label: 'Welcome', icon: Sparkles },
  { key: 'identity', label: 'About you', icon: User },
  { key: 'style', label: 'Working style', icon: Gauge },
  { key: 'hours', label: 'Hours', icon: Clock4 },
  { key: 'notifications', label: 'Notifications', icon: Moon },
  { key: 'theme', label: 'Interface', icon: Palette },
]

const STYLE_OPTIONS = [
  { value: 'deep_work', title: 'Deep work', description: 'Long, protected blocks with few interruptions.' },
  { value: 'sprints', title: 'Sprints', description: 'Short bursts, rapid iteration, visible progress.' },
  { value: 'balanced', title: 'Balanced', description: 'A steady mix of planning and execution.' },
  { value: 'reactive', title: 'Reactive', description: 'You live in the inbox and the urgent list.' },
]

const LEAD_OPTIONS = [0, 5, 15, 30, 60, 120]

const parseTime = (value, fallback) => (/^\d{2}:\d{2}$/.test(value ?? '') ? value : fallback)

export default function OnboardingPage() {
  const { user, update } = useAuth()
  const { setTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(() => {
    const prefs = user?.preferences ?? {}
    return {
      name: user?.name ?? '',
      role: prefs.role ?? '',
      teamSize: prefs.teamSize ?? '',
      bio: prefs.bio ?? '',
      workStyle: prefs.workStyle ?? 'balanced',
      workStart: parseTime(prefs.workStart, '09:00'),
      workEnd: parseTime(prefs.workEnd, '18:00'),
      inAppNotifications: prefs.inAppNotifications ?? true,
      emailNotifications: prefs.emailNotifications ?? true,
      reminderLeadMinutes: prefs.reminderLeadMinutes ?? 30,
      theme: prefs.theme ?? 'dark',
      density: prefs.density ?? 'comfortable',
      reduceMotion: prefs.reduceMotion ?? false,
    }
  })

  useEffect(() => {
    document.title = 'Set up your workspace — TaskFlow'
  }, [])

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }))

  const current = STEPS[step]
  const isLast = step === STEPS.length - 1
  const progress = useMemo(() => (step + 1) / STEPS.length, [step])

  const payloadFor = (key) => {
    if (key === 'identity') {
      return {
        name: form.name.trim(),
        role: form.role.trim() || null,
        teamSize: form.teamSize.trim() || null,
        bio: form.bio.trim() || null,
      }
    }
    if (key === 'style') return { workStyle: form.workStyle }
    if (key === 'hours') {
      return {
        workStart: form.workStart,
        workEnd: form.workEnd,
      }
    }
    if (key === 'notifications') {
      return {
        inAppNotifications: form.inAppNotifications,
        emailNotifications: form.emailNotifications,
        reminderLeadMinutes: form.reminderLeadMinutes,
      }
    }
    if (key === 'theme') {
      return {
        theme: form.theme,
        density: form.density,
        reduceMotion: form.reduceMotion,
      }
    }
    return null
  }

  const persist = async (key) => {
    const payload = payloadFor(key)
    if (!payload) return null

    if (key === 'identity') {
      const { name, ...preferences } = payload
      if (name && name !== user.name) {
        const data = await api.patch('/api/me/profile', { name })
        update(data.user)
      }
      if (Object.keys(preferences).length) {
        const data = await api.patch('/api/me/preferences', preferences)
        update(data.user)
      }
      return null
    }

    const data = await api.patch('/api/me/preferences', payload)
    update(data.user)
    if (key === 'theme') setTheme(form.theme)
    return data.user
  }

  const goNext = async () => {
    if (current.key === 'identity' && !form.name.trim()) {
      setError('Tell us your name so the workspace can greet you.')
      return
    }
    if (current.key === 'hours' && form.workEnd <= form.workStart) {
      setError('Your end time should be later than your start time.')
      return
    }

    setError('')
    setPending(true)
    try {
      if (!isLast) await persist(current.key)
      if (isLast) {
        await persist('theme')
        const data = await api.post('/api/me/onboarding', {
          preferences: {
            theme: form.theme,
            density: form.density,
            reduceMotion: form.reduceMotion,
            workStyle: form.workStyle,
            workStart: form.workStart,
            workEnd: form.workEnd,
            inAppNotifications: form.inAppNotifications,
            emailNotifications: form.emailNotifications,
            reminderLeadMinutes: form.reminderLeadMinutes,
          },
        })
        update(data.user)
        toast.success('Workspace ready', 'Your preferences are saved.')
        navigate('/app', { replace: true })
        return
      }
      setStep((value) => Math.min(STEPS.length - 1, value + 1))
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  const goBack = () => {
    setError('')
    setStep((value) => Math.max(0, value - 1))
  }

  const skip = async () => {
    setError('')
    setPending(true)
    try {
      if (!isLast) setStep((value) => Math.min(STEPS.length - 1, value + 1))
      else {
        const data = await api.post('/api/me/onboarding', { preferences: {} })
        update(data.user)
        navigate('/app', { replace: true })
      }
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  const preferDark = form.theme === 'dark'

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-bg">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(100%_70%_at_50%_-10%,rgb(var(--accent)/0.26),transparent_62%)]" />
        <div className="halo -left-20 top-1/3 h-80 w-80 bg-magenta/[0.25]" />
        <div className="halo -right-10 top-10 h-72 w-72 bg-azure/[0.20]" />
        <div className="absolute inset-0 grid-lines opacity-40" />
        <div className="absolute inset-0 noise" />
      </div>

      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-5 py-8 sm:px-8">
        <header className="flex items-center justify-between">
          <Logo size={30} />
          <span className="text-xs text-faint">
            Step {step + 1} of {STEPS.length}
          </span>
        </header>

        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-line/[0.12]">
          <motion.div
            className="h-full rounded-full bg-[linear-gradient(90deg,rgb(var(--accent-2)),rgb(var(--accent)),rgb(var(--accent-3)))]"
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        <ol className="mt-4 flex flex-wrap items-center gap-2" aria-label="Setup progress">
          {STEPS.map((entry, index) => {
            const done = index < step
            const active = index === step
            return (
              <li key={entry.key} className="flex items-center gap-2">
                <span
                  aria-current={active ? 'step' : undefined}
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-full border text-[11px] transition',
                    active
                      ? 'border-accent2/[0.60] bg-accent/[0.25] text-ink'
                      : done
                        ? 'border-success/[0.40] bg-success/[0.15] text-success'
                        : 'border-line/[0.16] text-faint',
                  )}
                >
                  {done ? <Check size={12} aria-hidden /> : index + 1}
                </span>
                <span className="hidden text-[11px] uppercase tracking-[0.16em] text-faint sm:inline">
                  {entry.label}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="mt-8 flex-1">
          <AnimatePresence mode="wait">
            <motion.section
              key={current.key}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="glass rounded-3xl p-6 sm:p-8"
              aria-labelledby="onboarding-title"
            >
              <span className="eyebrow inline-flex items-center gap-2">
                <current.icon size={13} className="text-accent2" aria-hidden />
                {current.label}
              </span>

              {current.key === 'welcome' ? (
                <div className="mt-4">
                  <h1 id="onboarding-title" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                    Welcome to your universe, {form.name.split(' ')[0] || 'traveller'}.
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
                    Five quick choices shape how TaskFlow looks and plans with you. Every step is
                    optional, and you can change all of it later from Settings.
                  </p>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                    {[
                      { title: 'Plan', body: 'Tasks, projects and a calendar that agree.' },
                      { title: 'Focus', body: 'Timed deep work sessions and real streaks.' },
                      { title: 'Measure', body: 'Analytics computed from your own effort.' },
                    ].map((entry) => (
                      <li key={entry.title} className="glass-row rounded-2xl p-3.5">
                        <p className="text-sm font-medium text-ink">{entry.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{entry.body}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {current.key === 'identity' ? (
                <div className="mt-4 flex flex-col gap-4">
                  <h1 id="onboarding-title" className="font-display text-xl font-semibold tracking-tight">
                    How should the workspace address you?
                  </h1>
                  <Field label="Name" htmlFor="onboarding-name">
                    <Input
                      id="onboarding-name"
                      value={form.name}
                      onChange={(event) => set('name')(event.target.value)}
                      autoComplete="name"
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Role" hint="Optional" htmlFor="onboarding-role">
                      <Input
                        id="onboarding-role"
                        value={form.role}
                        placeholder="Product designer"
                        onChange={(event) => set('role')(event.target.value)}
                      />
                    </Field>
                    <Field label="Team size" hint="Optional" htmlFor="onboarding-team">
                      <Select
                        id="onboarding-team"
                        value={form.teamSize}
                        onChange={(event) => set('teamSize')(event.target.value)}
                      >
                        <option value="">Just me for now</option>
                        <option value="solo">Solo</option>
                        <option value="2-5">2–5 people</option>
                        <option value="6-20">6–20 people</option>
                        <option value="21+">21+ people</option>
                      </Select>
                    </Field>
                  </div>
                  <Field label="Short bio" hint="Optional, shown only to you" htmlFor="onboarding-bio">
                    <Textarea
                      id="onboarding-bio"
                      rows={2}
                      value={form.bio}
                      placeholder="What are you building this quarter?"
                      onChange={(event) => set('bio')(event.target.value)}
                    />
                  </Field>
                </div>
              ) : null}

              {current.key === 'style' ? (
                <div className="mt-4">
                  <h1 id="onboarding-title" className="font-display text-xl font-semibold tracking-tight">
                    How do you do your best work?
                  </h1>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Working style">
                    {STYLE_OPTIONS.map((option) => {
                      const selected = form.workStyle === option.value
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => set('workStyle')(option.value)}
                          className={cn(
                            'rounded-2xl border p-4 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                            selected
                              ? 'border-accent/[0.45] bg-accent/[0.12]'
                              : 'border-line/[0.16] bg-line/[0.04] hover:border-line/[0.30]',
                          )}
                        >
                          <span className="flex items-center justify-between">
                            <span className="text-sm font-medium text-ink">{option.title}</span>
                            <span
                              className={cn(
                                'inline-flex h-4 w-4 items-center justify-center rounded-full border',
                                selected ? 'border-accent2 bg-accent2 text-[#160B26]' : 'border-line/[0.30]',
                              )}
                              aria-hidden
                            >
                              {selected ? <Check size={10} strokeWidth={3} /> : null}
                            </span>
                          </span>
                          <span className="mt-1.5 block text-xs leading-relaxed text-muted">
                            {option.description}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : null}

              {current.key === 'hours' ? (
                <div className="mt-4">
                  <h1 id="onboarding-title" className="font-display text-xl font-semibold tracking-tight">
                    When is your day?
                  </h1>
                  <p className="mt-2 text-sm text-muted">
                    Used for the focus view and for suggesting realistic sessions.
                  </p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Start of day" htmlFor="onboarding-start">
                      <Input
                        id="onboarding-start"
                        type="time"
                        value={form.workStart}
                        onChange={(event) => set('workStart')(event.target.value)}
                      />
                    </Field>
                    <Field label="End of day" htmlFor="onboarding-end">
                      <Input
                        id="onboarding-end"
                        type="time"
                        value={form.workEnd}
                        onChange={(event) => set('workEnd')(event.target.value)}
                      />
                    </Field>
                  </div>
                  <p className="mt-4 text-xs text-muted">
                    {parseTime(form.workStart, '09:00')} → {parseTime(form.workEnd, '18:00')} ·{' '}
                    {(() => {
                      const [startHour, startMinute] = form.workStart.split(':').map(Number)
                      const [endHour, endMinute] = form.workEnd.split(':').map(Number)
                      const minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute)
                      return minutes > 0 ? `${Math.round((minutes / 60) * 10) / 10} hours available` : 'Check your times'
                    })()}
                  </p>
                </div>
              ) : null}

              {current.key === 'notifications' ? (
                <div className="mt-4">
                  <h1 id="onboarding-title" className="font-display text-xl font-semibold tracking-tight">
                    How should we reach you?
                  </h1>
                  <div className="mt-5 flex flex-col gap-5">
                    <Switch
                      checked={form.inAppNotifications}
                      onChange={set('inAppNotifications')}
                      label="In-app notifications"
                      description="Due soon, overdue and project deadlines inside your notification centre."
                    />
                    <Switch
                      checked={form.emailNotifications}
                      onChange={set('emailNotifications')}
                      label="Email notifications"
                      description="Stored as a preference now; used wherever email delivery is configured."
                    />
                    <Field label="Remind me before a due task" htmlFor="onboarding-lead">
                      <Select
                        id="onboarding-lead"
                        value={String(form.reminderLeadMinutes)}
                        onChange={(event) => set('reminderLeadMinutes')(Number(event.target.value))}
                      >
                        {LEAD_OPTIONS.map((minutes) => (
                          <option key={minutes} value={minutes}>
                            {minutes === 0 ? 'At the exact time' : `${minutes} minutes before`}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                </div>
              ) : null}

              {current.key === 'theme' ? (
                <div className="mt-4">
                  <h1 id="onboarding-title" className="font-display text-xl font-semibold tracking-tight">
                    Shape the interface.
                  </h1>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Theme">
                    {[
                      { value: 'dark', label: 'Cosmic dark', icon: Moon, preview: 'bg-[#080711]' },
                      { value: 'light', label: 'Lavender light', icon: Sun, preview: 'bg-[#F6F3FC]' },
                    ].map((option) => {
                      const selected = form.theme === option.value
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            set('theme')(option.value)
                            setTheme(option.value)
                          }}
                          className={cn(
                            'flex items-center gap-3 rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                            selected ? 'border-accent/[0.45] bg-accent/[0.12]' : 'border-line/[0.16] hover:border-line/[0.30]',
                          )}
                        >
                          <span className={cn('flex h-12 w-12 items-center justify-center rounded-xl border border-line/[0.20]', option.preview)}>
                            <option.icon
                              size={16}
                              className={selected ? 'text-accent2' : 'text-muted'}
                              aria-hidden
                            />
                          </span>
                          <span className="text-sm font-medium text-ink">{option.label}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-6 flex flex-col gap-5">
                    <div>
                      <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-muted">
                        Density
                      </p>
                      <div className="flex gap-2">
                        {[
                          { value: 'comfortable', label: 'Comfortable' },
                          { value: 'compact', label: 'Compact' },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={form.density === option.value}
                            onClick={() => set('density')(option.value)}
                            className={cn(
                              'rounded-full border px-4 py-1.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                              form.density === option.value
                                ? 'border-accent/[0.50] bg-accent/[0.20] text-ink'
                                : 'border-line/[0.18] text-muted hover:text-ink',
                            )}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Switch
                      checked={form.reduceMotion}
                      onChange={set('reduceMotion')}
                      label="Reduce motion"
                      description="Turns off the 3D hero and heavy transitions inside the workspace."
                    />
                  </div>
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="mt-5 rounded-xl border border-danger/[0.30] bg-danger/[0.10] px-3.5 py-2.5 text-sm text-danger">
                  {error}
                </p>
              ) : null}

              <div className="mt-8 flex flex-col-reverse items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  {step > 0 ? (
                    <Button variant="ghost" size="sm" onClick={goBack} disabled={pending}>
                      <ArrowLeft size={15} aria-hidden />
                      Back
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="sm" onClick={skip} disabled={pending}>
                    Skip remaining
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="gradient"
                    size="lg"
                    onClick={goNext}
                    disabled={pending}
                    className="group flex-1 sm:flex-none"
                  >
                    {pending ? (
                      <>
                        <Loader2 size={16} className="animate-spin" aria-hidden />
                        Saving…
                      </>
                    ) : isLast ? (
                      <>
                        Enter TaskFlow
                        <ArrowRight
                          size={16}
                          className="transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </>
                    ) : (
                      <>
                        Continue
                        <ArrowRight
                          size={16}
                          className="transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </motion.section>
          </AnimatePresence>
        </div>

        <p className="mt-6 text-center text-xs text-faint">
          Every choice here is editable later in Settings · {preferDark ? 'Dark' : 'Light'} theme
          previewed live
        </p>
      </div>
    </main>
  )
}
