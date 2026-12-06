import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useId, useState } from 'react'

import { Field } from '@/components/ui/field'
import { cn } from '@/lib/utils'

export const PasswordInput = forwardRef(function PasswordInput(
  { label = 'Password', error, hint, className, id, ...props },
  ref,
) {
  const generated = useId()
  const inputId = id ?? generated
  const [visible, setVisible] = useState(false)

  return (
    <Field label={label} error={error} hint={hint} htmlFor={inputId} className={className}>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          className={cn(
            'h-11 w-full rounded-xl border border-line/[0.18] bg-line/[0.06] pl-3.5 pr-11 text-sm text-ink placeholder:text-faint transition duration-200 hover:border-line/[0.28] focus:border-accent2/[0.60] focus:bg-line/[0.1] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.40]',
            error && 'border-danger/[0.50]',
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-2 text-faint transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
        >
          {visible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
        </button>
      </div>
    </Field>
  )
})

export function FormAlert({ children, tone = 'danger' }) {
  if (!children) return null
  return (
    <p
      role="alert"
      className={cn(
        'rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed',
        tone === 'danger'
          ? 'border-danger/[0.30] bg-danger/[0.10] text-danger'
          : 'border-success/[0.30] bg-success/[0.10] text-success',
      )}
    >
      {children}
    </p>
  )
}
