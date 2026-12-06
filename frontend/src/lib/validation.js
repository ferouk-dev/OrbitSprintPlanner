import { z } from 'zod'

export const emailField = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .max(160)
  .email('That email address does not look right.')

export const signinFormSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
})

export const signupFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Tell us your name.').max(60, 'Keep it under 60 characters.'),
    email: emailField,
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .max(200, 'That password is too long.'),
    confirm: z.string().min(1, 'Repeat your password.'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'The two passwords do not match.',
  })

export const emailFormSchema = z.object({ email: emailField })

export const resetFormSchema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters.').max(200, 'That password is too long.'),
    confirm: z.string().min(1, 'Repeat your password.'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'The two passwords do not match.',
  })

export const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    password: z.string().min(8, 'Use at least 8 characters.').max(200, 'That password is too long.'),
    confirm: z.string().min(1, 'Repeat your new password.'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'The two passwords do not match.',
  })

export function validate(schema, values) {
  const result = schema.safeParse(values)
  if (result.success) return { success: true, data: result.data, errors: {} }

  const errors = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !errors[key]) errors[key] = issue.message
  }
  return { success: false, data: null, errors }
}
