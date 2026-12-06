import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Badge, Segmented } from '@/components/ui/display'
import {
  addDays,
  cn,
  dateKey,
  endOfMonth,
  formatLongDay,
  formatMonth,
  isSameDay,
  priorityMeta,
  startOfMonth,
  startOfWeek,
  todayKey,
} from '@/lib/utils'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const VIEWS = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
]

const tasksByDay = (tasks) => {
  const map = new Map()
  for (const task of tasks) {
    if (!task.dueDate) continue
    if (!map.has(task.dueDate)) map.set(task.dueDate, [])
    map.get(task.dueDate).push(task)
  }
  return map
}

function TaskChip({ task, onOpen, onDragStart }) {
  const done = task.status === 'done'
  return (
    <button
      type="button"
      draggable
      onDragStart={() => onDragStart?.(task)}
      onClick={() => onOpen(task)}
      title={task.title}
      className={cn(
        'block w-full truncate rounded-md border px-1.5 py-1 text-left text-[10px] leading-tight transition',
        done
          ? 'border-success/[0.20] bg-success/[0.10] text-faint line-through'
          : task.priority === 'urgent'
            ? 'border-danger/[0.25] bg-danger/[0.10] text-ink'
            : task.priority === 'high'
              ? 'border-warning/[0.25] bg-warning/[0.10] text-ink'
              : 'border-line/[0.18] bg-line/[0.07] text-muted hover:border-line/[0.35]',
      )}
    >
      {task.title}
    </button>
  )
}

export function CalendarView({
  tasks,
  onCreateAt,
  onOpenTask,
  onReschedule,
  weekStartsOn = 1,
  initialDate,
  compact = false,
}) {
  const [view, setView] = useState(compact ? 'month' : 'month')
  const [cursor, setCursor] = useState(() => (initialDate ? new Date(initialDate) : new Date()))
  const [dragging, setDragging] = useState(null)
  const [overKey, setOverKey] = useState(null)

  const days = useMemo(() => {
    if (view === 'month') {
      const start = startOfWeek(startOfMonth(cursor), weekStartsOn)
      const end = endOfMonth(cursor)
      const cells = []
      for (let date = new Date(start); date <= end || cells.length % 7 !== 0; date = addDays(date, 1)) {
        cells.push(new Date(date))
        if (cells.length > 41) break
      }
      return cells
    }
    if (view === 'week') {
      const start = startOfWeek(cursor, weekStartsOn)
      return Array.from({ length: 7 }, (_, index) => addDays(start, index))
    }
    return [cursor]
  }, [cursor, view, weekStartsOn])

  const map = useMemo(() => tasksByDay(tasks), [tasks])
  const today = todayKey()

  const shift = (direction) => {
    if (view === 'month') {
      setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1))
    } else if (view === 'week') {
      setCursor(addDays(cursor, direction * 7))
    } else {
      setCursor(addDays(cursor, direction))
    }
  }

  const drop = (key) => {
    if (dragging && dragging.dueDate !== key) onReschedule(dragging.id, key)
    setDragging(null)
    setOverKey(null)
  }

  const label =
    view === 'month'
      ? formatMonth(cursor)
      : view === 'week'
        ? `${formatLongDay(startOfWeek(cursor, weekStartsOn))} — ${formatLongDay(addDays(startOfWeek(cursor, weekStartsOn), 6))}`
        : formatLongDay(cursor)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous period"
            className="rounded-full border border-line/[0.16] p-2 text-muted transition hover:border-line/[0.30] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
          >
            <ChevronLeft size={15} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date())}
            className="rounded-full border border-line/[0.16] px-3 py-1.5 text-xs text-muted transition hover:border-line/[0.30] hover:text-ink"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next period"
            className="rounded-full border border-line/[0.16] p-2 text-muted transition hover:border-line/[0.30] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
          >
            <ChevronRight size={15} aria-hidden />
          </button>
        </div>

        <h2 className="font-display text-base font-semibold capitalize tracking-tight text-ink sm:text-lg">
          {label}
        </h2>

        <Segmented
          className="ml-auto"
          label="Calendar view"
          size="sm"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
      </div>

      {view === 'month' ? (
        <div className="overflow-hidden rounded-3xl border border-line/[0.12]">
          <div className="grid grid-cols-7 border-b border-line/[0.10] bg-line/[0.04]">
            {WEEKDAYS.map((weekday) => (
              <div
                key={weekday}
                className="px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-faint"
              >
                {weekday}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((date, index) => {
              const key = dateKey(date)
              const inMonth = date.getMonth() === cursor.getMonth()
              const dayTasks = map.get(key) ?? []
              const isToday = key === today
              return (
                <div
                  key={`${key}-${index}`}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setOverKey(key)
                  }}
                  onDragLeave={() => setOverKey((current) => (current === key ? null : current))}
                  onDrop={() => drop(key)}
                  className={cn(
                    'group min-h-[5.5rem] border-b border-r border-line/[0.08] p-1.5 transition last:border-r-0',
                    !inMonth && 'bg-line/[0.02] opacity-60',
                    overKey === key && 'bg-accent/[0.10]',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onCreateAt(key)}
                      aria-label={`Add a task on ${formatLongDay(key)}`}
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                        isToday
                          ? 'bg-accent/[0.25] font-semibold text-ink'
                          : 'text-faint hover:bg-line/[0.12] hover:text-ink',
                      )}
                    >
                      {date.getDate()}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCreateAt(key)}
                      aria-label={`Create a task on ${formatLongDay(key)}`}
                      className="rounded-full px-1 text-[13px] leading-none text-faint opacity-0 transition hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      +
                    </button>
                  </div>
                  <div className="mt-1 flex flex-col gap-1">
                    {dayTasks.slice(0, 3).map((task) => (
                      <TaskChip key={task.id} task={task} onOpen={onOpenTask} onDragStart={setDragging} />
                    ))}
                    {dayTasks.length > 3 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCursor(date)
                          setView('day')
                        }}
                        className="px-1 text-left text-[10px] text-accent2 hover:text-ink"
                      >
                        +{dayTasks.length - 3} more
                      </button>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {view === 'week' ? (
        <div className="grid gap-2 sm:grid-cols-7">
          {days.map((date) => {
            const key = dateKey(date)
            const dayTasks = map.get(key) ?? []
            const isToday = isSameDay(date, new Date())
            return (
              <div
                key={key}
                onDragOver={(event) => {
                  event.preventDefault()
                  setOverKey(key)
                }}
                onDragLeave={() => setOverKey((current) => (current === key ? null : current))}
                onDrop={() => drop(key)}
                className={cn(
                  'flex min-h-[16rem] flex-col gap-2 rounded-2xl border p-2.5 transition',
                  overKey === key ? 'border-accent/[0.40] bg-accent/[0.08]' : 'border-line/[0.12] bg-line/[0.03]',
                )}
              >
                <div className="flex items-center justify-between">
                  <p className={cn('text-[11px] font-semibold uppercase tracking-[0.14em]', isToday ? 'text-accent2' : 'text-faint')}>
                    {new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(date)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onCreateAt(key)}
                    aria-label={`Add a task on ${formatLongDay(key)}`}
                    className={cn(
                      'inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] transition',
                      isToday ? 'bg-accent/[0.25] text-ink' : 'text-faint hover:bg-line/[0.12] hover:text-ink',
                    )}
                  >
                    {date.getDate()}
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  {dayTasks.map((task) => (
                    <TaskChip key={task.id} task={task} onOpen={onOpenTask} onDragStart={setDragging} />
                  ))}
                </div>
                {!dayTasks.length ? (
                  <p className="mt-2 text-[10px] leading-relaxed text-faint">Free</p>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : null}

      {view === 'day' ? (
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setOverKey(dateKey(cursor))
          }}
          onDrop={() => drop(dateKey(cursor))}
          className="flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">{formatLongDay(cursor)}</p>
            <button
              type="button"
              onClick={() => onCreateAt(dateKey(cursor))}
              className="rounded-full border border-line/[0.16] px-3 py-1.5 text-xs text-muted transition hover:border-line/[0.30] hover:text-ink"
            >
              Add a task
            </button>
          </div>

          {(map.get(dateKey(cursor)) ?? []).length ? (
            <ul className="flex flex-col gap-2">
              {(map.get(dateKey(cursor)) ?? []).map((task) => (
                <motion.li key={task.id} layout>
                  <button
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-line/[0.12] bg-line/[0.04] px-3 py-2.5 text-left transition hover:border-line/[0.28]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className={cn('block truncate text-sm', task.status === 'done' ? 'text-faint line-through' : 'text-ink')}>
                        {task.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-faint">
                        {task.dueTime ? `Due ${task.dueTime}` : 'Any time'}
                        {task.project ? ` · ${task.project.name}` : ''}
                      </span>
                    </span>
                    <Badge tone={priorityMeta(task.priority).tone}>
                      {priorityMeta(task.priority).label}
                    </Badge>
                  </button>
                </motion.li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-line/[0.18] px-6 py-10 text-center">
              <p className="text-sm text-muted">Nothing scheduled. Drag a task here or add one.</p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
