import {
  ArrowRight,
  CornerDownLeft,
  LogOut,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Badge } from '@/components/ui/display'
import { Modal } from '@/components/ui/overlay'
import { useAuth } from '@/context/auth'
import { useTheme } from '@/context/theme'
import { useSearchQuery } from '@/hooks/queries'
import { ALL_NAV } from './nav-items'
import { cn, priorityMeta } from '@/lib/utils'

export function CommandPalette({ open, onClose, onNewTask }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()
  const { signOut } = useAuth()

  const { data, isFetching } = useSearchQuery(open ? query : '')

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
    }
  }, [open])

  const actions = useMemo(
    () => [
      {
        id: 'new-task',
        label: 'Create a new task',
        hint: 'N',
        icon: Plus,
        run: () => onNewTask(),
      },
      ...ALL_NAV.map((item) => ({
        id: item.to,
        label: `Go to ${item.label}`,
        icon: item.icon,
        run: () => navigate(item.to),
      })),
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`,
        icon: theme === 'dark' ? Sun : Moon,
        run: toggle,
      },
      {
        id: 'signout',
        label: 'Sign out of TaskFlow',
        icon: LogOut,
        run: async () => {
          await signOut()
          navigate('/')
        },
      },
    ],
    [navigate, onNewTask, signOut, theme, toggle],
  )

  const filteredActions = actions.filter((action) =>
    action.label.toLowerCase().includes(query.trim().toLowerCase()),
  )

  const tasks = data?.tasks ?? []
  const projects = data?.projects ?? []
  const rows = [
    ...filteredActions.map((action) => ({ kind: 'action', ...action })),
    ...tasks.map((task) => ({
      kind: 'task',
      id: task.id,
      label: task.title,
      hint: task.projectName ?? undefined,
      task,
      run: () => navigate(`/app/tasks?task=${task.id}`),
    })),
    ...projects.map((project) => ({
      kind: 'project',
      id: project.id,
      label: project.name,
      hint: 'Project',
      run: () => navigate(`/app/projects/${project.id}`),
    })),
  ]

  const commit = (row) => {
    if (!row) return
    onClose()
    row.run()
  }

  useEffect(() => {
    setActive(0)
  }, [query])

  return (
    <Modal open={open} onClose={onClose} size="md" className="max-w-xl">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-line/[0.18] bg-line/[0.06] px-3.5">
          <Search size={16} className="text-faint" aria-hidden />
          <input
            data-autofocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActive((current) => Math.min(rows.length - 1, current + 1))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActive((current) => Math.max(0, current - 1))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                commit(rows[active])
              }
            }}
            placeholder="Search tasks, projects or actions…"
            aria-label="Command palette search"
            className="h-12 w-full bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none"
          />
          {isFetching ? (
            <span className="text-[10px] uppercase tracking-[0.16em] text-faint">searching</span>
          ) : null}
        </div>

        <div className="max-h-[50vh] overflow-y-auto">
          {rows.length ? (
            <ul className="flex flex-col gap-0.5">
              {rows.map((row, index) => (
                <li key={`${row.kind}-${row.id}`}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => commit(row)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
                      index === active ? 'bg-line/[0.12] text-ink' : 'text-muted hover:bg-line/[0.08]',
                    )}
                  >
                    {row.kind === 'action' ? (
                      <row.icon size={15} className="text-accent2" aria-hidden />
                    ) : row.kind === 'task' ? (
                      <span
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          row.task.status === 'done' ? 'bg-success' : 'bg-accent2',
                        )}
                        aria-hidden
                      />
                    ) : (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-magenta" aria-hidden />
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm">{row.label}</span>
                    {row.kind === 'task' && row.task.priority ? (
                      <Badge tone={priorityMeta(row.task.priority).tone}>
                        {priorityMeta(row.task.priority).label}
                      </Badge>
                    ) : null}
                    {row.hint ? (
                      <span className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-faint">
                        {row.hint}
                      </span>
                    ) : null}
                    {index === active ? (
                      <CornerDownLeft size={13} className="text-faint" aria-hidden />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-10 text-center text-sm text-muted">
              Nothing in orbit matches “{query}”.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/[0.10] pt-3 text-[11px] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <ArrowRight size={12} aria-hidden />
            ↑ ↓ to move · Enter to open
          </span>
          <span>Esc to close</span>
        </div>
      </div>
    </Modal>
  )
}
