import { motion } from 'framer-motion'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Flame,
  FolderKanban,
  ListTodo,
  Loader2,
  Plus,
  Sparkles,
  Timer,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { AreaChart, WeeklyBars } from '@/components/charts/charts'
import { Badge, Checkbox, EmptyState, PriorityBadge, ProgressRing, Skeleton } from '@/components/ui/display'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth'
import { useToast } from '@/context/toast'
import {
  useAnalyticsQuery,
  useCompleteTask,
  useFocusQuery,
  useProjectsQuery,
  useTasksQuery,
} from '@/hooks/queries'
import { TaskDialog } from '../components/task-dialog'
import {
  cn,
  formatDay,
  formatMinutes,
  fromKey,
  isOverdue,
  pluralize,
  relativeDay,
  todayKey,
} from '@/lib/utils'

const greetingFor = (hour) => {
  if (hour < 5) return 'Still in orbit'
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function KpiCard({ icon: Icon, label, value, tone, hint, loading }) {
  return (
    <div className="glass relative overflow-hidden rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <span className={cn('inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line/[0.18] bg-line/[0.08]', tone)}>
          <Icon size={15} aria-hidden />
        </span>
        {hint ? <span className="text-[10px] uppercase tracking-[0.14em] text-faint">{hint}</span> : null}
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-7 w-16" />
      ) : (
        <p className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink">{value}</p>
      )}
      <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-faint">{label}</p>
    </div>
  )
}

function TodayTask({ task, onToggle, onEdit }) {
  const overdue = isOverdue(task)
  const done = task.status === 'done'
  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-xl border px-3 py-2.5 transition',
        done ? 'border-line/[0.08] bg-line/[0.02]' : 'border-line/[0.12] bg-line/[0.04]',
      )}
    >
      <Checkbox
        checked={done}
        onChange={() => onToggle(task)}
        label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        size="sm"
      />
      <button
        type="button"
        onClick={() => onEdit(task)}
        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
      >
        <span className={cn('block truncate text-sm', done ? 'text-faint line-through' : 'text-ink')}>
          {task.title}
        </span>
        <span className={cn('mt-0.5 flex items-center gap-2 text-[11px]', overdue ? 'text-danger' : 'text-faint')}>
          {task.dueTime ? <span>{task.dueTime}</span> : <span>Any time</span>}
          {task.project ? <span className="truncate">· {task.project.name}</span> : null}
        </span>
      </button>
      <PriorityBadge priority={task.priority} />
    </li>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const today = todayKey()

  const { data: analytics, isLoading: analyticsLoading } = useAnalyticsQuery(7)
  const { data: todayData, isLoading: todayLoading } = useTasksQuery({ view: 'today', limit: 60 })
  const { data: upcomingData, isLoading: upcomingLoading } = useTasksQuery({
    view: 'upcoming',
    limit: 5,
  })
  const { data: projectsData, isLoading: projectsLoading } = useProjectsQuery()
  const { data: focusData } = useFocusQuery()
  const completeTask = useCompleteTask()

  const [editing, setEditing] = useState(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const toggle = (task) => {
    const completed = task.status !== 'done'
    completeTask.mutate(
      { id: task.id, completed },
      {
        onSuccess: (data) => {
          if (completed && data.nextTask) {
            toast.success('Task complete', `The next occurrence is set for ${data.nextTask.dueDate}.`)
          } else {
            toast.success(completed ? 'Task complete' : 'Task reopened', task.title)
          }
        },
        onError: (error) => toast.error('Could not update the task', error.message),
      },
    )
  }

  const openTask = (task) => {
    setEditing(task)
    setDialogOpen(true)
  }

  const weekly = (analytics?.daily ?? []).map((entry) => ({
    label: new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(fromKey(entry.date)),
    value: entry.completed,
    focusMinutes: entry.focusMinutes,
  }))

  const stats = analytics?.totals
  const todayTasks = todayData?.tasks ?? []
  const upcoming = (upcomingData?.tasks ?? []).slice(0, 5)
  const projects = (projectsData?.projects ?? []).slice(0, 3)
  const doneToday = todayTasks.filter((task) => task.status === 'done').length

  const todayDate = new Date()
  const greeting = greetingFor(todayDate.getHours())

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="eyebrow flex items-center gap-2">
            <Sparkles size={13} className="text-accent2" aria-hidden />
            {new Intl.DateTimeFormat('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }).format(todayDate)}
          </span>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[2rem]">
            {greeting}, {user?.name?.split(' ')[0] ?? 'traveller'}.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            {todayTasks.length
              ? `${doneToday} of ${todayTasks.length} tasks handled today. ${pluralize(upcoming.length, 'deadline')} on the horizon.`
              : 'Your day is clear. Capture the first task or open a project to plan ahead.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus size={15} aria-hidden />
            New task
          </Button>
          <Link to="/app/focus">
            <Button variant="gradient">
              <Timer size={15} aria-hidden />
              Enter focus
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={ListTodo} label="Total tasks" value={stats?.total ?? 0} loading={analyticsLoading} tone="text-accent2" />
        <KpiCard
          icon={CheckCircle2}
          label="Completed"
          value={stats?.completed ?? 0}
          loading={analyticsLoading}
          tone="text-success"
          hint={stats ? `${Math.round((stats.completionRate ?? 0) * 100)}% rate` : undefined}
        />
        <KpiCard
          icon={CircleDashed}
          label="Pending"
          value={stats?.pending ?? 0}
          loading={analyticsLoading}
          tone="text-azure"
          hint={stats?.dueToday ? `${stats.dueToday} today` : undefined}
        />
        <KpiCard
          icon={TriangleAlert}
          label="Overdue"
          value={stats?.overdue ?? 0}
          loading={analyticsLoading}
          tone="text-danger"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section className="glass rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Weekly productivity
              </h2>
              <p className="mt-0.5 text-xs text-faint">Tasks completed per day, last seven days</p>
            </div>
            <Badge tone="violet">{stats ? formatMinutes(stats.focusMinutes) : '0m'} focus</Badge>
          </div>

          <div className="mt-5">
            {analyticsLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : weekly.length ? (
              <WeeklyBars data={weekly} />
            ) : (
              <p className="py-12 text-center text-sm text-muted">No activity in the last week yet.</p>
            )}
          </div>

          {analytics?.byProject?.length ? (
            <div className="mt-5 border-t border-line/[0.10] pt-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Momentum by project</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {analytics.byProject.slice(0, 4).map((project) => (
                  <Link
                    key={project.id}
                    to={`/app/projects/${project.id}`}
                    className="inline-flex items-center gap-2 rounded-full border border-line/[0.16] px-3 py-1.5 text-xs text-muted transition hover:border-line/[0.32] hover:text-ink"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-accent2" aria-hidden />
                    {project.name}
                    <span className="text-faint">
                      {project.completed ?? 0}/{project.total}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <div className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                  Focus streak
                </h2>
                <p className="mt-0.5 text-xs text-faint">Days with completed work</p>
              </div>
              <Flame size={18} className="text-magenta" aria-hidden />
            </div>
            <p className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink">
              {analytics?.totals?.streak ?? 0}
              <span className="ml-1 text-sm font-medium text-muted">days</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {focusData?.stats
                ? `${formatMinutes(focusData.stats.todayMinutes)} focused today · ${formatMinutes(focusData.stats.weekMinutes)} this week.`
                : 'Run a focus session to start the streak.'}
            </p>
            <Link
              to="/app/focus"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent2 transition hover:text-ink"
            >
              Open focus mode
              <ArrowRight size={13} aria-hidden />
            </Link>
          </section>

          <section className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Recent projects
              </h2>
              <Link
                to="/app/projects"
                className="text-[11px] uppercase tracking-[0.14em] text-faint transition hover:text-ink"
              >
                All
              </Link>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {projectsLoading ? (
                <>
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                </>
              ) : projects.length ? (
                projects.map((project) => (
                  <Link
                    key={project.id}
                    to={`/app/projects/${project.id}`}
                    className="flex items-center gap-3 rounded-xl border border-line/[0.10] bg-line/[0.03] px-3 py-2.5 transition hover:border-line/[0.25]"
                  >
                    <ProgressRing value={project.progress / 100} size={38} thickness={4} label={`${project.progress}%`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">{project.name}</span>
                      <span className="mt-0.5 block text-[11px] text-faint">
                        {project.doneCount}/{project.taskCount} tasks
                        {project.overdueCount ? ` · ${project.overdueCount} overdue` : ''}
                      </span>
                    </span>
                  </Link>
                ))
              ) : (
                <p className="text-xs text-muted">No projects yet. Create one to group your work.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="glass rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Today
              </h2>
              <p className="mt-0.5 text-xs text-faint">Due {formatDay(today)}</p>
            </div>
            <Link
              to="/app/tasks"
              className="text-[11px] uppercase tracking-[0.14em] text-faint transition hover:text-ink"
            >
              All tasks
            </Link>
          </div>

          <div className="mt-4">
            {todayLoading ? (
              <div className="flex flex-col gap-2">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : todayTasks.length ? (
              <ul className="flex flex-col gap-2">
                {todayTasks.map((task) => (
                  <TodayTask key={task.id} task={task} onToggle={toggle} onEdit={openTask} />
                ))}
              </ul>
            ) : (
              <EmptyState
                compact
                icon={ListTodo}
                title="Nothing due today"
                description="Capture something small, or plan the week in the calendar."
                action={
                  <Button
                    size="sm"
                    variant="glass"
                    onClick={() => {
                      setEditing(null)
                      setDialogOpen(true)
                    }}
                  >
                    <Plus size={14} aria-hidden />
                    Add a task
                  </Button>
                }
              />
            )}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Upcoming deadlines
              </h2>
              <CalendarClock size={16} className="text-accent2" aria-hidden />
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {upcomingLoading ? (
                <Skeleton className="h-10" />
              ) : upcoming.length ? (
                upcoming.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => openTask(task)}
                    className="flex items-center gap-2.5 rounded-xl border border-line/[0.10] bg-line/[0.03] px-3 py-2 text-left transition hover:border-line/[0.25]"
                  >
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{task.title}</span>
                    <span className="text-[11px] text-faint">{relativeDay(task.dueDate)}</span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-muted">No upcoming due dates. Enjoy the open space.</p>
              )}
            </div>
          </section>

          <section className="glass rounded-3xl p-5">
            <h2 className="font-display text-base font-semibold tracking-tight text-ink">
              This week at a glance
            </h2>
            {analyticsLoading ? (
              <Skeleton className="mt-4 h-28 w-full" />
            ) : (
              <AreaChart
                className="mt-4"
                height={140}
                data={(analytics?.daily ?? []).map((entry) => ({
                  label: new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(fromKey(entry.date)),
                  value: entry.completed,
                }))}
              />
            )}
            <p className="mt-2 text-[11px] text-faint">
              Completed tasks, computed from your own activity.
            </p>
          </section>
        </div>
      </div>

      <TaskDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false)
          setEditing(null)
        }}
        task={editing}
      />
    </div>
  )
}
