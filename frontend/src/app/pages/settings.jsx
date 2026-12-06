import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  User,
  BellRing,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { FormAlert, PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Avatar, Badge, Segmented, Switch } from '@/components/ui/display'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { useAuth } from '@/context/auth'
import { useTheme } from '@/context/theme'
import { useToast } from '@/context/toast'
import { api } from '@/lib/api'
import { passwordFormSchema, validate } from '@/lib/validation'
import { useFocusQuery } from '@/hooks/queries'
import { PageHeader } from '../components/page-header'
import { cn, formatMinutes, setDatePreference } from '@/lib/utils'

const TABS = [
  { value: 'profile', label: 'Profile', icon: User },
  { value: 'preferences', label: 'Preferences', icon: Palette },
  { value: 'notifications', label: 'Notifications', icon: BellRing },
  { value: 'security', label: 'Security', icon: ShieldCheck },
  { value: 'data', label: 'Data', icon: Download },
]

const TIMEZONES = [
  'Europe/Paris',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Madrid',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
  'UTC',
]

export default function SettingsPage() {
  const { user, update, refresh, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()

  const { data: focusData } = useFocusQuery()

  const [tab, setTab] = useState('profile')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const preferences = user?.preferences ?? {}

  const [profile, setProfile] = useState({
    name: user?.name ?? '',
    role: preferences.role ?? '',
    teamSize: preferences.teamSize ?? '',
    bio: preferences.bio ?? '',
  })

  const [password, setPassword] = useState({ currentPassword: '', password: '', confirm: '' })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordMessage, setPasswordMessage] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deletePending, setDeletePending] = useState(false)

  const savePreferences = async (patch, options = {}) => {
    try {
      const data = await api.patch('/api/me/preferences', patch)
      update(data.user)
      if (!options.silent) toast.success('Preference saved')
      return data.user
    } catch (caught) {
      toast.error('Could not save', caught.message)
      return null
    }
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    if (!profile.name.trim()) {
      setError('Your name cannot be empty.')
      return
    }

    setPending(true)
    setError('')
    try {
      const data = await api.patch('/api/me/profile', { name: profile.name.trim() })
      update(data.user)
      await savePreferences(
        {
          role: profile.role.trim() || null,
          teamSize: profile.teamSize.trim() || null,
          bio: profile.bio.trim() || null,
        },
        { silent: true },
      )
      toast.success('Profile updated')
    } catch (caught) {
      setError(caught.message)
    } finally {
      setPending(false)
    }
  }

  const changeTheme = async (nextTheme) => {
    setTheme(nextTheme)
    const data = await api.patch('/api/me/preferences', { theme: nextTheme }).catch(() => null)
    if (data?.user) update(data.user)
  }

  const submitPassword = async (event) => {
    event.preventDefault()
    const result = validate(passwordFormSchema, password)
    if (!result.success) {
      setPasswordErrors(result.errors)
      return
    }

    setPasswordErrors({})
    setPasswordMessage('')
    setPending(true)
    try {
      await api.patch('/api/auth/password', {
        currentPassword: result.data.currentPassword,
        password: result.data.password,
      })
      setPassword({ currentPassword: '', password: '', confirm: '' })
      setPasswordMessage('Password updated.')
      toast.success('Password updated')
    } catch (caught) {
      setPasswordMessage(caught.message)
    } finally {
      setPending(false)
    }
  }

  const deleteAccount = async () => {
    setDeletePending(true)
    try {
      await api.delete('/api/auth/account', { password: deletePassword })
      toast.info('Account deleted', 'Everything tied to this account was removed.')
      await refresh().catch(() => {})
      navigate('/')
    } catch (caught) {
      toast.error('Could not delete the account', caught.message)
      setDeletePending(false)
    }
  }

  const exportData = async () => {
    try {
      const data = await api.get('/api/me/export')
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `taskflow-export-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success('Export downloaded', 'Your tasks, projects and sessions are in the file.')
    } catch (caught) {
      toast.error('Export failed', caught.message)
    }
  }

  const section = (title, description, children) => (
    <section className="glass rounded-3xl p-5 sm:p-6">
      <h2 className="font-display text-base font-semibold tracking-tight text-ink">{title}</h2>
      {description ? <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p> : null}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Settings"
        title="Tune the experience."
        description="Everything here is stored on your account and applied wherever you sign in."
      />

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {TABS.map((entry) => {
          const active = tab === entry.value
          return (
            <button
              key={entry.value}
              type="button"
              onClick={() => setTab(entry.value)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                active
                  ? 'border-line/[0.30] bg-line/[0.12] text-ink'
                  : 'border-line/[0.12] text-muted hover:border-line/[0.25] hover:text-ink',
              )}
            >
              <entry.icon size={14} aria-hidden />
              {entry.label}
            </button>
          )
        })}
      </div>

      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        {tab === 'profile' ? (
          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            {section(
              'Your identity',
              'The name is shown across the workspace. Email changes require re-verification, so they are not exposed here.',
              <form onSubmit={saveProfile} className="flex flex-col gap-4" noValidate>
                <div className="flex items-center gap-3">
                  <Avatar name={user?.name} size={54} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
                    <p className="truncate text-xs text-faint">{user?.email}</p>
                  </div>
                  {user?.emailVerified ? (
                    <Badge tone="mint" className="ml-auto">
                      <CheckCircle2 size={10} aria-hidden />
                      Verified
                    </Badge>
                  ) : (
                    <Badge tone="amber" className="ml-auto">
                      <Mail size={10} aria-hidden />
                      Unverified
                    </Badge>
                  )}
                </div>

                <Field label="Name" htmlFor="settings-name">
                  <Input
                    id="settings-name"
                    value={profile.name}
                    onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Role" hint="Optional" htmlFor="settings-role">
                    <Input
                      id="settings-role"
                      value={profile.role}
                      onChange={(event) => setProfile((current) => ({ ...current, role: event.target.value }))}
                    />
                  </Field>
                  <Field label="Team size" hint="Optional" htmlFor="settings-team">
                    <Input
                      id="settings-team"
                      value={profile.teamSize}
                      onChange={(event) => setProfile((current) => ({ ...current, teamSize: event.target.value }))}
                    />
                  </Field>
                </div>

                <Field label="Bio" hint="Visible only to you" htmlFor="settings-bio">
                  <Textarea
                    id="settings-bio"
                    rows={2}
                    value={profile.bio}
                    onChange={(event) => setProfile((current) => ({ ...current, bio: event.target.value }))}
                  />
                </Field>

                {error ? <FormAlert>{error}</FormAlert> : null}

                <div className="flex justify-end">
                  <Button type="submit" variant="gradient" disabled={pending}>
                    {pending ? (
                      <>
                        <Loader2 size={15} className="animate-spin" aria-hidden />
                        Saving…
                      </>
                    ) : (
                      'Save profile'
                    )}
                  </Button>
                </div>
              </form>,
            )}

            {section(
              'Account at a glance',
              'Derived from your own data.',
              <dl className="flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Member since</dt>
                  <dd className="text-ink">
                    {user?.createdAt
                      ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(
                          new Date(user.createdAt),
                        )
                      : '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Goals</dt>
                  <dd className="text-right text-ink">
                    {preferences.goals?.length ? preferences.goals.join(' · ') : 'Not set yet'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Working hours</dt>
                  <dd className="text-ink">
                    {preferences.workStart} → {preferences.workEnd}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted">Working style</dt>
                  <dd className="capitalize text-ink">{preferences.workStyle ?? 'balanced'}</dd>
                </div>
              </dl>,
            )}
          </div>
        ) : null}

        {tab === 'preferences' ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {section('Appearance', 'Applied immediately and stored on your account.', <>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Theme">
                {[
                  { value: 'dark', label: 'Cosmic dark', icon: Moon, preview: 'bg-[#080711]' },
                  { value: 'light', label: 'Lavender light', icon: Sun, preview: 'bg-[#F6F3FC]' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={theme === option.value}
                    onClick={() => changeTheme(option.value)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                      theme === option.value ? 'border-accent/[0.45] bg-accent/[0.12]' : 'border-line/[0.16] hover:border-line/[0.30]',
                    )}
                  >
                    <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl border border-line/[0.20]', option.preview)}>
                      <option.icon size={15} className={theme === option.value ? 'text-accent2' : 'text-muted'} aria-hidden />
                    </span>
                    <span className="text-sm font-medium text-ink">{option.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Density</span>
                <Segmented
                  size="sm"
                  label="Interface density"
                  options={[
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'compact', label: 'Compact' },
                  ]}
                  value={preferences.density ?? 'comfortable'}
                  onChange={(value) => {
                    document.documentElement.dataset.density = value
                    savePreferences({ density: value })
                  }}
                />
              </div>

              <Switch
                checked={Boolean(preferences.reduceMotion)}
                onChange={(value) => {
                  document.documentElement.dataset.motion = value ? 'reduced' : 'full'
                  savePreferences({ reduceMotion: value })
                }}
                label="Reduce motion"
                description="Disables the 3D hero and most transitions across the product."
              />
            </>)}

            {section('Locale', 'Used by the calendar and every date label.', <>
              <Field label="Week starts on" htmlFor="settings-week-start">
                <Select
                  id="settings-week-start"
                  value={String(preferences.weekStart ?? 1)}
                  onChange={(event) => savePreferences({ weekStart: Number(event.target.value) })}
                >
                  <option value="1">Monday</option>
                  <option value="0">Sunday</option>
                  <option value="6">Saturday</option>
                </Select>
              </Field>

              <Field label="Date format" htmlFor="settings-date-format">
                <Select
                  id="settings-date-format"
                  value={preferences.dateFormat ?? 'dd/MM/yyyy'}
                  onChange={(event) => {
                    setDatePreference(event.target.value)
                    savePreferences({ dateFormat: event.target.value })
                  }}
                >
                  <option value="dd/MM/yyyy">31/12/2026</option>
                  <option value="MM/dd/yyyy">12/31/2026</option>
                  <option value="yyyy-MM-dd">2026-12-31</option>
                </Select>
              </Field>

              <Field label="Timezone" htmlFor="settings-timezone">
                <Select
                  id="settings-timezone"
                  value={preferences.timezone ?? 'Europe/Paris'}
                  onChange={(event) => savePreferences({ timezone: event.target.value })}
                >
                  {TIMEZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone.replace('_', ' ')}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Language"
                hint="Saved to your profile. The workspace interface currently ships in English."
                htmlFor="settings-language"
              >
                <Select
                  id="settings-language"
                  value={preferences.language ?? 'en'}
                  onChange={(event) => savePreferences({ language: event.target.value })}
                >
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </Select>
              </Field>
            </>)}
          </div>
        ) : null}

        {tab === 'notifications' ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {section('Delivery', 'Stored per account and applied to the notification centre.', <>
              <Switch
                checked={Boolean(preferences.inAppNotifications ?? true)}
                onChange={(value) => savePreferences({ inAppNotifications: value })}
                label="In-app notifications"
                description="Due today, overdue tasks and project deadlines inside TaskFlow."
              />
              <Switch
                checked={Boolean(preferences.emailNotifications ?? true)}
                onChange={(value) => savePreferences({ emailNotifications: value })}
                label="Email notifications"
                description="Saved as a preference. Email delivery requires an SMTP provider in this environment."
              />
              <Field label="Remind me before a due task" htmlFor="settings-lead">
                <Select
                  id="settings-lead"
                  value={String(preferences.reminderLeadMinutes ?? 30)}
                  onChange={(event) => savePreferences({ reminderLeadMinutes: Number(event.target.value) })}
                >
                  {[0, 5, 15, 30, 60, 120, 240].map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes === 0 ? 'At the exact time' : `${minutes} minutes before`}
                    </option>
                  ))}
                </Select>
              </Field>
            </>)}

            {section('How it works', 'Generated from your own data, never invented.', <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-muted">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent2" aria-hidden />
                A task due today creates a “Due today” notification once.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 w-1.5 h-1.5 mt-1.5 shrink-0 rounded-full bg-magenta" aria-hidden />
                Past-due tasks create one “Overdue” entry per date, then stay quiet.
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-azure" aria-hidden />
                Project deadlines inside three days raise a project alert.
              </li>
            </ul>)}
          </div>
        ) : null}

        {tab === 'security' ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {section('Change password', 'Your current password is required. Other sessions stay signed in.', <form onSubmit={submitPassword} className="flex flex-col gap-4" noValidate>
              <PasswordInput
                label="Current password"
                autoComplete="current-password"
                value={password.currentPassword}
                onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))}
                error={passwordErrors.currentPassword}
              />
              <PasswordInput
                label="New password"
                autoComplete="new-password"
                value={password.password}
                onChange={(event) => setPassword((current) => ({ ...current, password: event.target.value }))}
                error={passwordErrors.password}
                hint="At least 8 characters."
              />
              <PasswordInput
                label="Confirm new password"
                autoComplete="new-password"
                value={password.confirm}
                onChange={(event) => setPassword((current) => ({ ...current, confirm: event.target.value }))}
                error={passwordErrors.confirm}
              />
              {passwordMessage ? (
                <p
                  role="status"
                  className={cn(
                    'rounded-xl border px-3.5 py-2.5 text-sm',
                    passwordMessage === 'Password updated.'
                      ? 'border-success/[0.30] bg-success/[0.10] text-success'
                      : 'border-danger/[0.30] bg-danger/[0.10] text-danger',
                  )}
                >
                  {passwordMessage}
                </p>
              ) : null}
              <div className="flex justify-end">
                <Button type="submit" variant="gradient" disabled={pending}>
                  <KeyRound size={15} aria-hidden />
                  Update password
                </Button>
              </div>
            </form>)}

            {section('Sessions & account', 'Signing out ends this device session. Deleting removes everything permanently.', <>
              <Button
                variant="outline"
                onClick={async () => {
                  await signOut()
                  navigate('/')
                }}
              >
                <LogOut size={15} aria-hidden />
                Sign out
              </Button>

              <div className="rounded-2xl border border-danger/[0.25] bg-danger/[0.07] p-4">
                <p className="inline-flex items-center gap-2 text-sm font-medium text-danger">
                  <AlertTriangle size={15} aria-hidden />
                  Delete account
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Every task, project, tag, focus session and preference tied to this account is
                  removed immediately.
                </p>
                <Button variant="danger" size="sm" className="mt-3" onClick={() => setDeleteOpen(true)}>
                  Delete my account
                </Button>
              </div>
            </>)}
          </div>
        ) : null}

        {tab === 'data' ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {section('Export', 'A portable JSON file with your tasks, projects, tags and focus history.', <>
              <Button variant="glass" onClick={exportData}>
                <Download size={15} aria-hidden />
                Download my data
              </Button>
              <p className="text-xs leading-relaxed text-muted">
                The export is generated server-side from your own rows only. Nothing from another
                account can be included.
              </p>
            </>)}

            {section('Your totals', 'Counted from this account.', <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted">Focus logged this week</dt>
                <dd className="text-ink">{formatMinutes(focusData?.stats?.weekMinutes ?? 0)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Account email</dt>
                <dd className="truncate text-ink">{user?.email}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted">Email verified</dt>
                <dd className="text-ink">{user?.emailVerified ? 'Yes' : 'Not yet'}</dd>
              </div>
            </dl>)}
          </div>
        ) : null}
      </motion.div>

      <Modal
        open={deleteOpen}
        onClose={deletePending ? undefined : () => setDeleteOpen(false)}
        title="Delete your account?"
        description="This removes your tasks, projects, tags, focus sessions and preferences permanently."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deletePending}>
              Keep my account
            </Button>
            <Button
              variant="danger"
              onClick={deleteAccount}
              disabled={deletePending || !deletePassword}
            >
              {deletePending ? 'Deleting…' : 'Delete forever'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-muted">
            Type your password to confirm. There is no undo and no recovery window.
          </p>
          <PasswordInput
            label="Password"
            data-autofocus
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            autoComplete="current-password"
          />
        </div>
      </Modal>
    </div>
  )
}
