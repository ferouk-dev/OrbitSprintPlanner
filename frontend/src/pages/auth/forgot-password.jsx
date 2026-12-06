import { ArrowLeft, ArrowRight, Loader2, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { AuthShell } from '@/components/auth/auth-shell'
import { FormAlert } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { api } from '@/lib/api'
import { emailFormSchema, validate } from '@/lib/validation'

export default function ForgotPasswordPage() {
  const [values, setValues] = useState({ email: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(null)

  const onSubmit = async (event) => {
    event.preventDefault()
    const result = validate(emailFormSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setFormError('')
    setPending(true)

    try {
      const data = await api.post('/api/auth/forgot-password', { email: result.data.email })
      setSent({ email: result.data.email, devResetPath: data.devResetPath })
    } catch (error) {
      setFormError(error.message)
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle={`If an account exists for ${sent.email}, a reset link is on its way.`}
        aside="Reset links expire after one hour and can only be used once."
        footer={
          <Link to="/signin" className="inline-flex items-center gap-1.5 font-medium text-accent2 hover:text-ink">
            <ArrowLeft size={14} aria-hidden />
            Back to sign in
          </Link>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-3 rounded-2xl border border-line/[0.18] bg-line/[0.06] px-4 py-3.5">
            <MailCheck size={18} className="mt-0.5 shrink-0 text-accent2" aria-hidden />
            <p className="text-sm leading-relaxed text-muted">
              Reset links are single-use and expire quickly. Resetting your password signs out every
              other session.
            </p>
          </div>

          {sent.devResetPath ? (
            <div className="glass-row rounded-2xl p-4">
              <p className="text-sm font-medium text-ink">Local development</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Email delivery is disabled here, so the reset link is surfaced directly instead of
                being sent.
              </p>
              <Link to={sent.devResetPath} className="mt-3 inline-block">
                <Button variant="outline" size="sm">
                  Open the reset link
                </Button>
              </Link>
            </div>
          ) : null}
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email tied to your workspace and we will send a single-use link."
      footer={
        <Link to="/signin" className="inline-flex items-center gap-1.5 font-medium text-accent2 hover:text-ink">
          <ArrowLeft size={14} aria-hidden />
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <Field label="Email" error={errors.email} htmlFor="forgot-email">
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@studio.com"
            value={values.email}
            onChange={(event) => setValues({ email: event.target.value })}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>

        <Button type="submit" size="lg" variant="gradient" disabled={pending} className="w-full group">
          {pending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden />
              Sending the link…
            </>
          ) : (
            <>
              Send reset link
              <ArrowRight
                size={16}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden
              />
            </>
          )}
        </Button>
      </form>
    </AuthShell>
  )
}
