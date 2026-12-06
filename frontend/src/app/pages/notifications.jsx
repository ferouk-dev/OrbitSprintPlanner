import { motion } from 'framer-motion'
import {
  Bell,
  BellRing,
  CalendarClock,
  CheckCheck,
  FolderKanban,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { EmptyState, Segmented, Skeleton } from '@/components/ui/display'
import { useNotificationAction, useNotificationsQuery } from '@/hooks/queries'
import { cn } from '@/lib/utils'
import { PageHeader } from '../components/page-header'

const TYPE_META = {
  due_soon: { icon: CalendarClock, tone: 'text-azure', label: 'Due today' },
  overdue: { icon: TriangleAlert, tone: 'text-danger', label: 'Overdue' },
  reminder: { icon: BellRing, tone: 'text-accent2', label: 'Reminder' },
  project_deadline: { icon: FolderKanban, tone: 'text-magenta', label: 'Project deadline' },
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState('unread')
  const { data, isLoading } = useNotificationsQuery()
  const action = useNotificationAction()

  const notifications = data?.notifications ?? []
  const visible = filter === 'unread' ? notifications.filter((item) => !item.readAt) : notifications
  const unread = data?.unread ?? 0

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Notification centre"
        title="Only what needs you."
        description="Due today, overdue, reminders and project deadlines are generated from your own dates."
        actions={
          <>
            <Segmented
              size="sm"
              label="Notification filter"
              options={[
                { value: 'unread', label: `Unread${unread ? ` (${unread})` : ''}` },
                { value: 'all', label: 'All' },
              ]}
              value={filter}
              onChange={setFilter}
            />
            <Button
              variant="glass"
              onClick={() => action.mutate({ action: 'read-all' })}
              disabled={!unread}
            >
              <CheckCheck size={15} aria-hidden />
              Mark all read
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : visible.length ? (
        <ul className="flex flex-col gap-2">
          {visible.map((notification, index) => {
            const meta = TYPE_META[notification.type] ?? {
              icon: Bell,
              tone: 'text-accent2',
              label: 'Notification',
            }
            const Icon = meta.icon
            return (
              <motion.li
                key={notification.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className={cn(
                  'group flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition',
                  notification.readAt
                    ? 'border-line/[0.10] bg-line/[0.02]'
                    : 'border-line/[0.18] bg-line/[0.05]',
                )}
              >
                <span className={cn('mt-0.5 shrink-0', meta.tone)}>
                  <Icon size={17} aria-hidden />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                    {notification.readAt ? null : (
                      <span className="h-1.5 w-1.5 rounded-full bg-accent2" aria-hidden />
                    )}
                    {notification.title}
                    <span className="rounded-full border border-line/[0.16] px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-faint">
                      {meta.label}
                    </span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{notification.body}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-faint">
                    <span>
                      {new Intl.DateTimeFormat('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(new Date(notification.createdAt))}
                    </span>
                    {notification.taskId ? (
                      <Link
                        to={`/app/tasks?task=${notification.taskId}`}
                        className="text-accent2 transition hover:text-ink"
                      >
                        Open the task
                      </Link>
                    ) : null}
                    {notification.projectId ? (
                      <Link
                        to={`/app/projects/${notification.projectId}`}
                        className="text-accent2 transition hover:text-ink"
                      >
                        Open the project
                      </Link>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  {notification.readAt ? null : (
                    <button
                      type="button"
                      onClick={() => action.mutate({ action: 'read', id: notification.id })}
                      className="rounded-full px-2 py-1 text-[11px] text-muted transition hover:text-ink"
                    >
                      Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => action.mutate({ action: 'remove', id: notification.id })}
                    aria-label="Dismiss notification"
                    className="rounded-full p-1.5 text-faint transition hover:text-ink"
                  >
                    <X size={14} aria-hidden />
                  </button>
                </div>
              </motion.li>
            )
          })}
        </ul>
      ) : (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'Nothing needs you right now. Overdue tasks and project deadlines appear here automatically.'
              : 'Give a task a due date or a project a deadline and reminders start flowing in.'
          }
          action={
            filter === 'unread' ? (
              <Button variant="glass" onClick={() => setFilter('all')}>
                See all history
              </Button>
            ) : (
              <Link to="/app/tasks">
                <Button variant="gradient">Plan a task</Button>
              </Link>
            )
          }
        />
      )}
    </div>
  )
}
