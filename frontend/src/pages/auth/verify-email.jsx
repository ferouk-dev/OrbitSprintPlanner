import { ArrowRight, CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AuthShell } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth'
import { api } from '@/lib/api'

export default function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { user, refresh } = useAuth()
  const [state, setState] = useState({ status: 'idle', message: '' })
  const started = useRef(false)

  useEffect(() => {
    document.title = 'Verify your email — TaskFlow'
  }, [])

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    setState({ status: 'loading', message: '' })

    api
      .post('/api/auth/verify-email', { token })
      .then(() => {
        setState({ status: 'success', message: '' })
        if (user) refresh().catch(() => {})
      })
      .catch((error) => setState({ status: 'error', message: error.message }))
  }, [token, user, refresh])

  const signedIn = Boolean(user)
  const next = signedIn ? (user.onboardedAt ? '/app' : '/onboarding') : '/signin'

  return (
    <AuthShell
      title="Email verification"
      subtitle="Verification keeps reminders and password recovery attached to you."
      footer={
        <Link to={next} className="font-medium text-accent2 transition hover:text-ink">
          {signedIn ? 'Continue to TaskFlow' : 'Go to sign in'}
        </Link>
      }
    >
      <div className="flex flex-col gap-5">
        {state.status === 'loading' ? (
          <p className="inline-flex items-center gap-2 text-sm text-muted" role="status">
            <Loader2 size={16} className="animate-spin" aria-hidden />
            Verifying your link…
          </p>
        ) : null}

        {state.status === 'success' ? (
          <>
            <div className="flex items-start gap-3 rounded-2xl border border-success/[0.25] bg-success/[0.10] px-4 py-3.5">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />
              <p className="text-sm leading-relaxed text-ink">
                Your email is verified. Reminders and account recovery are now fully active.
              </p>
            </div>
            <Link to={next}>
              <Button variant="gradient" size="lg" className="w-full group">
                Continue
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Button>
            </Link>
          </>
        ) : null}

        {(state.status === 'error' || !token) ? (
          <>
            <div className="flex items-start gap-3 rounded-2xl border border-danger/[0.30] bg-danger/[0.10] px-4 py-3.5">
              <XCircle size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden />
              <p className="text-sm leading-relaxed text-ink">
                {state.message ||
                  'This verification link is incomplete or has already been used.'}
              </p>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              {signedIn
                ? 'Ask for a fresh link from inside your workspace verification banner.'
                : 'Sign in, then request a new verification link from your workspace.'}
            </p>
            <Link to={next}>
              <Button variant="outline" size="lg" className="w-full">
                {signedIn ? 'Back to workspace' : 'Go to sign in'}
              </Button>
            </Link>
          </>
        ) : null}
      </div>
    </AuthShell>
  )
}
