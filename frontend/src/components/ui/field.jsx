import { forwardRef, useId } from 'react'

import { cn } from '@/lib/utils'

const CONTROL =
  'w-full rounded-xl border border-line/[0.18] bg-line/[0.06] px-3.5 text-sm text-ink placeholder:text-faint transition duration-200 hover:border-line/[0.28] focus:border-accent2/[0.60] focus:bg-line/[0.1] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.40] disabled:opacity-60'

export function Field({ label, hint, error, children, className, htmlFor }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label ? (
        <label htmlFor={htmlFor} className="text-xs font-medium uppercase tracking-[0.16em] text-muted">
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-faint">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(CONTROL, 'h-11', className)} {...props} />
})

export const Textarea = forwardRef(function Textarea({ className, rows = 3, ...props }, ref) {
  return <textarea ref={ref} rows={rows} className={cn(CONTROL, 'py-2.5 leading-relaxed', className)} {...props} />
})

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(CONTROL, 'h-11 appearance-none pr-8', className)} {...props}>
      {children}
    </select>
  )
})

export function LabeledInput({ label, hint, error, className, id, ...props }) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <Field label={label} hint={hint} error={error} htmlFor={inputId} className={className}>
      <Input id={inputId} aria-invalid={Boolean(error)} {...props} />
    </Field>
  )
}

export function LabeledSelect({ label, hint, error, className, id, children, ...props }) {
  const generated = useId()
  const selectId = id ?? generated
  return (
    <Field label={label} hint={hint} error={error} htmlFor={selectId} className={className}>
      <Select id={selectId} {...props}>
        {children}
      </Select>
    </Field>
  )
}
