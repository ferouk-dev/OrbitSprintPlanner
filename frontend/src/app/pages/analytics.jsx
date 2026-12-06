import {
  BarChart3,
  CheckCircle2,
  CircleDashed,
  Flame,
  Timer,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { AreaChart, Donut, HorizontalBars } from '@/components/charts/charts'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, ProgressRing, Segmented, Skeleton } from '@/components/ui/display'
import { useAnalyticsQuery } from '@/hooks/queries'
import { PageHeader } from '../components/page-header'
import { cn, formatMinutes, fromKey, priorityMeta } from '@/lib/utils'

const RANGES = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
]

export default function AnalyticsPage() {
  const [days, setDays] = useState(7)
  const { data, isLoading, isError, error } = useAnalyticsQuery(days)

  const totals = data?.totals
  const daily = data?.daily ?? []

  const completedSeries = daily.map((entry) => ({
    label: new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(fromKey(entry.date)),
    value: entry.completed,
  }))

  const focusSeries = daily.map((entry) => ({
    label: new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(fromKey(entry.date)),
    value: entry.focusMinutes,
  }))

  const priorityBars = (data?.byPriority ?? []).map((entry) => ({
    id: entry.priority,
    label: priorityMeta(entry.priority).label,
    value: Number(entry.completed ?? 0),
    total: Number(entry.total ?? 0),
  }))

  if (isError) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Analytics could not load"
        description={error?.message ?? 'Try refreshing in a moment.'}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Analytics"
        title="Progress you can actually measure."
        description="Every number is computed from your tasks and focus sessions — no estimates, no decoration."
        actions={<Segmented options={RANGES} value={days} onChange={setDays} label="Analytics range" />}
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : !totals?.total ? (
        <EmptyState
          icon={BarChart3}
          title="Your analytics start with the first task"
          description="Create tasks, complete them and run focus sessions. This page fills itself from real activity."
          action={
            <Link to="/app/tasks">
              <Button variant="gradient">Go to tasks</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: CheckCircle2,
                label: 'Completed',
                value: totals.completed,
                tone: 'text-success',
                hint: `${Math.round(totals.completionRate * 100)}% rate`,
              },
              {
                icon: CircleDashed,
                label: 'Pending',
                value: totals.pending,
                tone: 'text-azure',
                hint: `${totals.dueToday} due today`,
              },
              {
                icon: TriangleAlert,
                label: 'Overdue',
                value: totals.overdue,
                tone: 'text-danger',
                hint: 'Needs attention',
              },
              {
                icon: Timer,
                label: 'Focus time',
                value: formatMinutes(totals.focusMinutes),
                tone: 'text-accent2',
                hint: `in ${days} days`,
              },
            ].map((card) => (
              <div key={card.label} className="glass rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className={cn('inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line/[0.18] bg-line/[0.08]', card.tone)}>
                    <card.icon size={15} aria-hidden />
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-faint">{card.hint}</span>
                </div>
                <p className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">
                  {card.value}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-faint">{card.label}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
            <section className="glass rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                    Tasks completed
                  </h2>
                  <p className="mt-0.5 text-xs text-faint">Last {days} days · {totals.completed} total</p>
                </div>
                <Badge tone="violet">
                  <Flame size={10} aria-hidden />
                  {totals.streak} day streak
                </Badge>
              </div>
              <AreaChart className="mt-4" data={completedSeries} height={200} />
            </section>

            <section className="glass flex flex-col items-center justify-center rounded-3xl p-5">
              <Donut
                value={totals.completionRate}
                label="Completion"
                caption={`${totals.completed} of ${totals.total} tasks done`}
              />
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="glass rounded-3xl p-5">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Focus minutes
              </h2>
              <p className="mt-0.5 text-xs text-faint">Logged deep-work sessions only</p>
              <AreaChart
                className="mt-4"
                data={focusSeries}
                height={170}
                colorFrom="#F472B6"
                colorTo="#A78BFA"
              />
            </section>

            <section className="glass rounded-3xl p-5">
              <h2 className="font-display text-base font-semibold tracking-tight text-ink">
                Completed by priority
              </h2>
              <p className="mt-0.5 text-xs text-faint">Where your finished work actually lives</p>
              {priorityBars.length ? (
                <HorizontalBars className="mt-5" data={priorityBars} />
              ) : (
                <p className="mt-6 text-sm text-muted">No completed tasks in this range yet.</p>
              )}
              <p className="mt-4 text-[11px] text-faint">
                Bars show completed tasks. Hover a label to see the full priority set in Tasks.
              </p>
            </section>
          </div>

          <section className="glass rounded-3xl p-5">
            <h2 className="font-display text-base font-semibold tracking-tight text-ink">
              Project completion
            </h2>
            <p className="mt-0.5 text-xs text-faint">Active projects, measured from their own tasks</p>

            {data?.byProject?.length ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.byProject.map((project) => {
                  const total = Number(project.total ?? 0)
                  const completed = Number(project.completed ?? 0)
                  const ratio = total ? completed / total : 0
                  return (
                    <Link
                      key={project.id}
                      to={`/app/projects/${project.id}`}
                      className="flex items-center gap-3 rounded-2xl border border-line/[0.12] bg-line/[0.03] px-3 py-3 transition hover:border-line/[0.28]"
                    >
                      <ProgressRing value={ratio} size={46} thickness={5} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-ink">{project.name}</span>
                        <span className="mt-0.5 block text-[11px] text-faint">
                          {completed}/{total} tasks
                        </span>
                      </span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted">
                No active projects yet. Create one to compare completion here.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
