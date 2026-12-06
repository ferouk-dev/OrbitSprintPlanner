export const cn = (...values) => values.filter(Boolean).join(' ')

let dateFormatPreference = 'dd/MM/yyyy'
let dateLocale = 'en-GB'

export function setDatePreference(pattern) {
  dateFormatPreference = pattern ?? 'dd/MM/yyyy'
  dateLocale = pattern === 'MM/dd/yyyy' ? 'en-US' : 'en-GB'
}

export const getDatePreference = () => dateFormatPreference

const pad = (value) => String(value).padStart(2, '0')

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromKey(key) {
  if (!key) return null
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

export function startOfWeek(date, weekStartsOn = 1) {
  const next = new Date(date)
  const diff = (next.getDay() - weekStartsOn + 7) % 7
  next.setDate(next.getDate() - diff)
  next.setHours(0, 0, 0, 0)
  return next
}

export function isSameDay(a, b) {
  return dateKey(a) === dateKey(b)
}

export const todayKey = () => dateKey(new Date())

export function formatDay(key, options = {}) {
  const date = typeof key === 'string' ? fromKey(key) : key
  if (!date) return ''
  return new Intl.DateTimeFormat(dateLocale, {
    day: '2-digit',
    month: 'short',
    ...options,
  }).format(date)
}

export function formatLongDay(key) {
  const date = typeof key === 'string' ? fromKey(key) : key
  if (!date) return ''
  return new Intl.DateTimeFormat(dateLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
}

export function formatMonth(date) {
  return new Intl.DateTimeFormat(dateLocale, { month: 'long', year: 'numeric' }).format(date)
}

export function relativeDay(key) {
  if (!key) return null
  const today = todayKey()
  const target = fromKey(key)
  const diff = Math.round((target - fromKey(today)) / 86_400_000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff < 0) return `${Math.abs(diff)} days ago`
  if (diff < 7) return formatDay(key, { weekday: 'short' })
  return formatDay(key)
}

export function isOverdue(task, today = todayKey()) {
  return Boolean(task.dueDate && task.status !== 'done' && task.dueDate < today)
}

export const PRIORITIES = [
  { value: 'low', label: 'Low', tone: 'azure' },
  { value: 'medium', label: 'Medium', tone: 'violet' },
  { value: 'high', label: 'High', tone: 'amber' },
  { value: 'urgent', label: 'Urgent', tone: 'rose' },
]

export const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

export const RECURRENCES = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Every weekday' },
  { value: 'weekly', label: 'Every week' },
  { value: 'monthly', label: 'Every month' },
]

export const priorityMeta = (value) =>
  PRIORITIES.find((entry) => entry.value === value) ?? PRIORITIES[1]

export const statusMeta = (value) =>
  STATUSES.find((entry) => entry.value === value) ?? STATUSES[0]

export const PROJECT_COLORS = {
  violet: 'rgb(139 92 246)',
  magenta: 'rgb(244 114 182)',
  azure: 'rgb(96 165 250)',
  mint: 'rgb(74 222 128)',
  amber: 'rgb(251 191 36)',
  slate: 'rgb(148 163 184)',
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`

export function formatMinutes(minutes) {
  if (!minutes) return '0m'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return `${rest}m`
  if (!rest) return `${hours}h`
  return `${hours}h ${rest}m`
}
