import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AuthShell } from '@/components/auth/auth-shell'
import { FormAlert, PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth'
import { api } from '@/lib/api'
import { resetFormSchema, validate } from '@/lib/validation'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const { signOut } = useAuth()
  const token = params.get('token') ?? ''

  const [values, setValues] = useState({ password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    const result = validate(resetFormSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setFormError('')
    setPending(true)

    try {
      await api.post('/api/auth/reset-password', {
        token,
        password: result.data.password,
      })
      await signOut().catch(() => {})
      setDone(true)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setPending(false)
    }
  }

  if (!token) {
    return (
      <AuthShell
        title="This link is incomplete"
        subtitle="Open the reset link from your email exactly as it was sent to you."
      >
        <Link to="/forgot-password">
          <Button variant="gradient" className="w-full">
            Request a new link
          </Button>
        </Link>
      </AuthShell>
    )
  }

  if (done) {
    return (
      <AuthShell
        title="Password updated"
        subtitle="Every other session was signed out to keep your workspace safe."
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-3 rounded-2xl border border-success/[0.25] bg-success/[0.10] px-4 py-3.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />
            <p className="text-sm leading-relaxed text-ink">
              You can now sign in with your new password.
            </p>
          </div>
          <Link to="/signin">
            <Button variant="gradient" size="lg" className="w-full group">
              Go to sign in
              <ArrowRight
                size={16}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Button>
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use at least 8 characters. Every other session will be signed out."
      footer={
        <Link to="/signin" className="inline-flex items-center gap-1.5 font-medium text-accent2 hover:text-ink">
          <ArrowLeft size={14} aria-hidden />
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <PasswordInput
          id="reset-password"
          label="New password"
          autoComplete="new-password"
          placeholder="Choose a password"
          value={values.password}
          onChange={(event) => setValues((current) => ({ ...current, password: event.target.value }))}
          error={errors.password}
        />

        <PasswordInput
          id="reset-confirm"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={values.confirm}
          onChange={(event) => setValues((current) => ({ ...current, confirm: event.target.value }))}
          error={errors.confirm}
        />

        <Button type="submit" size="lg" variant="gradient" disabled={pending} className="w-full">
          {pending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden />
              Updating…
            </>
          ) : (
            'Update password'
          )}
        </Button>
      </form>
    </AuthShell>
  )
}
