import { motion } from 'framer-motion'
import { ArrowRight, Command, Orbit, Sparkles, TimerReset, TrendingUp } from 'lucide-react'
import { Suspense, lazy } from 'react'
import { Link } from 'react-router-dom'

import { SceneFallback } from '@/components/three/scene-fallback'
import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

const HeroScene = lazy(() => import('@/components/three/hero-scene'))

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
}

const item = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
}

const FLOATING = [
  {
    icon: TimerReset,
    label: 'Deep work',
    value: '25:00 timer',
    position: 'left-0 top-6 sm:left-2 sm:top-10',
    delay: 0.5,
  },
  {
    icon: TrendingUp,
    label: 'Momentum',
    value: 'streak from real sessions',
    position: 'right-0 top-24 sm:right-2 sm:top-32',
    delay: 0.65,
  },
  {
    icon: Orbit,
    label: 'Today',
    value: 'tasks grouped by priority',
    position: 'bottom-6 left-1 sm:bottom-10 sm:left-6',
    delay: 0.8,
  },
]

export function Hero() {
  const reduced = useReducedMotion()

  return (
    <section id="top" className="relative isolate overflow-hidden pb-20 pt-32 sm:pb-24 sm:pt-36 lg:pt-40">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_-12%,rgb(var(--accent)/0.22),transparent_62%)]" />
        <div className="absolute inset-0 grid-lines opacity-30" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 sm:px-6 lg:grid-cols-[1.03fr_0.97fr] lg:gap-6 lg:px-10">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="relative z-10 max-w-2xl"
        >
          <motion.span variants={item} className="eyebrow inline-flex items-center gap-2">
            <Sparkles size={13} className="text-accent2" aria-hidden />
            Tasks, projects, focus and analytics
          </motion.span>

          <motion.h1
            variants={item}
            className="mt-5 font-display text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl lg:text-[4.25rem]"
          >
            Plan the week.
            <br />
            <span className="text-gradient">Do the work.</span>
          </motion.h1>

          <motion.p variants={item} className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Capture tasks in one place, plan them across list, board and calendar views, run focus
            sessions, and see progress built from your own data — not invented numbers.
          </motion.p>

          <motion.div variants={item} className="mt-9 flex flex-wrap items-center gap-3">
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
          </motion.div>

          <motion.div variants={item} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-faint">
            <span className="inline-flex items-center gap-2">
              <Command size={13} aria-hidden />
              Keyboard-first, ⌘K anywhere
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
              Private per-account data
            </span>
          </motion.div>
        </motion.div>

        <div className="relative flex min-h-[24rem] items-center justify-center sm:min-h-[30rem]">
          <div className="absolute inset-0 -z-10 rounded-full bg-[radial-gradient(circle,rgb(var(--accent)/0.22),transparent_65%)]" />

          {reduced ? (
            <SceneFallback />
          ) : (
            <Suspense fallback={<SceneFallback />}>
              <HeroScene />
            </Suspense>
          )}

          {FLOATING.map((card) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: card.delay, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={`glass absolute ${card.position} w-[10.5rem] rounded-2xl p-3.5 sm:w-44`}
            >
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-faint">
                <card.icon size={13} className="text-accent2" aria-hidden />
                {card.label}
              </div>
              <p className="mt-1.5 text-[13px] font-medium leading-snug text-ink">{card.value}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
