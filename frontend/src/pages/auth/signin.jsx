import { ArrowRight, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { AuthShell } from '@/components/auth/auth-shell'
import { FormAlert, PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/display'
import { Field, Input } from '@/components/ui/field'
import { useAuth } from '@/context/auth'
import { useToast } from '@/context/toast'
import { signinFormSchema, validate } from '@/lib/validation'

export default function SignInPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()

  const [values, setValues] = useState({ email: '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  const onSubmit = async (event) => {
    event.preventDefault()
    const result = validate(signinFormSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setFormError('')
    setPending(true)

    try {
      const user = await signIn({
        email: result.data.email,
        password: result.data.password,
        remember: values.remember,
      })
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`)
      const from = location.state?.from
      navigate(from?.startsWith('/app') ? from : user.onboardedAt ? '/app' : '/onboarding', {
        replace: true,
      })
    } catch (error) {
      setFormError(error.message)
      toast.error('Could not sign you in', error.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up exactly where your focus left off."
      footer={
        <>
          New here?{' '}
          <Link to="/signup" className="font-medium text-accent2 transition hover:text-ink">
            Create your workspace
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <Field label="Email" error={errors.email} htmlFor="signin-email">
          <Input
            id="signin-email"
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
          id="signin-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          value={values.password}
          onChange={update('password')}
          error={errors.password}
        />

        <div className="flex items-center justify-between gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-muted">
            <Checkbox
              checked={values.remember}
              onChange={(next) => setValues((current) => ({ ...current, remember: next }))}
              label="Remember me on this device"
              size="sm"
            />
            <span>Remember me</span>
          </label>
          <Link
            to="/forgot-password"
            className="text-sm text-muted underline-offset-4 transition hover:text-ink hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" variant="gradient" disabled={pending} className="mt-1 w-full group">
          {pending ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden />
              Signing in…
            </>
          ) : (
            <>
              Sign in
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
