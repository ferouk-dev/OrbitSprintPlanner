import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { SceneFallback } from '@/components/three/scene-fallback'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth'

export default function NotFoundPage() {
  const { user } = useAuth()

  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-bg px-6 py-16 text-center">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_0%,rgb(var(--accent)/0.24),transparent_65%)]" />
        <div className="halo left-1/2 top-10 h-80 w-80 -translate-x-1/2 bg-accent/[0.35]" />
        <div className="absolute inset-0 grid-lines opacity-40" />
        <div className="absolute inset-0 noise" />
      </div>

      <Link to="/" className="mb-10 rounded-lg">
        <Logo size={32} />
      </Link>

      <div className="relative mb-10">
        <SceneFallback size="sm" />
        <span className="absolute inset-0 flex items-center justify-center font-display text-5xl font-semibold text-ink drop-shadow-[0_4px_30px_rgb(8_7_17/0.9)]">
          404
        </span>
      </div>

      <span className="eyebrow">Off the map</span>
      <h1 className="mt-4 max-w-lg font-display text-3xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
        This orbit does not exist.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The page drifted out of range. Head back to a surface that still knows where you are.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to={user ? '/app' : '/'}>
          <Button variant="gradient" className="group">
            <ArrowLeft
              size={16}
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden
            />
            {user ? 'Back to workspace' : 'Back to landing'}
          </Button>
        </Link>
        {!user ? (
          <Link to="/signup">
            <Button variant="glass">
              <Compass size={16} aria-hidden />
              Start your journey
            </Button>
          </Link>
        ) : null}
      </div>
    </main>
  )
}
