import { ArrowRight, CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AuthShell } from '@/components/auth/auth-shell'
import { FormAlert, PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { useAuth } from '@/context/auth'
import { useToast } from '@/context/toast'
import { signupFormSchema, validate } from '@/lib/validation'

export default function SignUpPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)
  const [verification, setVerification] = useState(null)

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  const onSubmit = async (event) => {
    event.preventDefault()
    const result = validate(signupFormSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setFormError('')
    setPending(true)

    try {
      const data = await signUp({
        name: result.data.name,
        email: result.data.email,
        password: result.data.password,
      })
      toast.success('Your universe is ready')
      setVerification({
        email: result.data.email,
        devVerifyPath: data.devVerifyPath,
      })
    } catch (error) {
      setFormError(error.message)
      toast.error('Could not create your account', error.message)
    } finally {
      setPending(false)
    }
  }

  if (verification) {
    return (
      <AuthShell
        title="One last orbit"
        subtitle={`Your account exists. Confirm ${verification.email} to unlock every reminder.`}
        aside="Verification keeps password resets and reminders attached to the right person."
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-3 rounded-2xl border border-success/[0.25] bg-success/[0.10] px-4 py-3.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />
            <p className="text-sm leading-relaxed text-ink">
              Account created. You are already signed in on this device.
            </p>
          </div>

          <div className="glass-row rounded-2xl p-4">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-ink">
              <MailCheck size={16} className="text-accent2" aria-hidden />
              Email verification
            </p>
            {verification.devVerifyPath ? (
              <>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Email delivery is disabled in this local environment, so the verification link is
                  shown here instead of being sent to your inbox.
                </p>
                <Link to={verification.devVerifyPath} className="mt-3 inline-block">
                  <Button variant="outline" size="sm">
                    Open the verification link
                  </Button>
                </Link>
              </>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                We sent a verification link to {verification.email}. Open it on any device to finish
                setting up reminders and password recovery.
              </p>
            )}
          </div>

          <Button
            size="lg"
            variant="gradient"
            className="w-full group"
            onClick={() => navigate('/onboarding', { replace: true })}
          >
            Continue to setup
            <ArrowRight
              size={16}
              className="transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Create your universe"
      subtitle="One account for every task, project and focus session."
      aside="Shape the workspace to your rhythm in a short, skippable setup."
      footer={
        <>
          Already orbiting?{' '}
          <Link to="/signin" className="font-medium text-accent2 transition hover:text-ink">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <Field label="Name" error={errors.name} htmlFor="signup-name">
          <Input
            id="signup-name"
            name="name"
            autoComplete="name"
            placeholder="Mara Lindqvist"
            value={values.name}
            onChange={update('name')}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>

        <Field label="Email" error={errors.email} htmlFor="signup-email">
          <Input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@studio.com"
            value={values.email}
            onChange={update('email')}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>

        <PasswordInput
          id="signup-password"
          label="Password"
          hint="At least 8 characters."
          autoComplete="new-password"
          placeholder="Choose a password"
          value={values.password}
          onChange={update('password')}
          error={errors.password}
        />

        <PasswordInput
          id="signup-confirm"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={values.confirm}
          onChange={update('confirm')}
          error={errors.confirm}
        />

        <Button type="submit" size="lg" variant="gradient" disabled={pending} className="mt-1 w-full group">
          {pending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden />
              Creating your account…
            </>
          ) : (
            <>
              Start your journey
              <ArrowRight
                size={16}
                className="transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden
              />
            </>
          )}
        </Button>

        <p className="text-center text-xs leading-relaxed text-faint">
          Your tasks and projects stay private to this account. You can delete everything from
          Settings whenever you want.
        </p>
      </form>
    </AuthShell>
  )
}
