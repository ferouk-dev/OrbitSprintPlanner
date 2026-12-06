import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Suspense, lazy } from 'react'

import { Logo } from '@/components/brand/logo'
import { SceneFallback } from '@/components/three/scene-fallback'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

const HeroScene = lazy(() => import('@/components/three/hero-scene'))

const POINTS = [
  'Sign in and your session persists across reloads on this device.',
  'Every task, project and focus session is scoped to your account.',
  'Keyboard-first: ⌘K from anywhere once you are inside.',
]

export function AuthShell({ title, subtitle, children, footer, aside, wide = false }) {
  const reduced = useReducedMotion()

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-bg">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_20%_-10%,rgb(var(--accent)/0.28),transparent_60%)]" />
        <div className="halo -left-24 top-1/4 h-80 w-80 bg-magenta/[0.25]" />
        <div className="halo -right-16 bottom-0 h-96 w-96 bg-azure/[0.20]" />
        <div className="absolute inset-0 grid-lines opacity-50" />
        <div className="absolute inset-0 noise" />
      </div>

      <div className="mx-auto grid min-h-screen w-full max-w-7xl items-center gap-12 px-5 py-8 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:px-10">
        <section className="relative hidden flex-col justify-center lg:flex">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 -z-10 rounded-full bg-[radial-gradient(circle,rgb(var(--accent)/0.22),transparent_68%)]" />
            {reduced ? (
              <SceneFallback size="sm" />
            ) : (
              <Suspense fallback={<SceneFallback size="sm" />}>
                <HeroScene />
              </Suspense>
            )}
          </div>

          <div className="mt-4 max-w-md">
            <span className="eyebrow">Your focus. Your universe.</span>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.025em]">
              {aside ?? 'A calm system for the work that matters.'}
            </h2>
            <ul className="mt-6 flex flex-col gap-3">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent2" aria-hidden />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={cn('mx-auto w-full', wide ? 'max-w-lg' : 'max-w-md')}>
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link to="/" className="rounded-lg">
              <Logo size={30} />
            </Link>
            <Link to="/" className="text-xs text-muted transition hover:text-ink">
              Back to landing
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="glass relative overflow-hidden rounded-3xl p-6 sm:p-8"
          >
            <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--accent-2)/0.7),transparent)]" />
            <Link to="/" className="mb-6 hidden w-fit rounded-lg lg:inline-flex">
              <Logo size={30} />
            </Link>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
            ) : null}
            <div className="mt-7">{children}</div>
          </motion.div>

          {footer ? <div className="mt-5 text-center text-sm text-muted">{footer}</div> : null}
        </section>
      </div>
    </main>
  )
}
