import { AnimatePresence, motion } from 'framer-motion'
import { CalendarClock, GripVertical, Plus } from 'lucide-react'
import { useState } from 'react'

import { Badge, Checkbox } from '@/components/ui/display'
import { cn, isOverdue, priorityMeta, relativeDay, STATUSES } from '@/lib/utils'

const COLUMN_TONES = {
  todo: 'text-faint',
  in_progress: 'text-azure',
  done: 'text-success',
}

export function TaskBoard({ tasks, onMove, onToggle, onEdit, onQuickAdd }) {
  const [dragging, setDragging] = useState(null)
  const [overColumn, setOverColumn] = useState(null)

  const byStatus = (status) => tasks.filter((task) => task.status === status)

  const handleDrop = (status) => {
    if (dragging && dragging.status !== status) onMove(dragging.id, status)
    setDragging(null)
    setOverColumn(null)
  }

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {STATUSES.map((column) => {
        const columnTasks = byStatus(column.value)
        const isOver = overColumn === column.value
        return (
          <section
            key={column.value}
            onDragOver={(event) => {
              event.preventDefault()
              setOverColumn(column.value)
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setOverColumn(null)
            }}
            onDrop={() => handleDrop(column.value)}
            aria-label={`${column.label} column`}
            className={cn(
              'flex min-h-[24rem] flex-col gap-2.5 rounded-3xl border p-3 transition',
              isOver
                ? 'border-accent/[0.40] bg-accent/[0.07]'
                : 'border-line/[0.12] bg-line/[0.03]',
            )}
          >
            <header className="flex items-center gap-2 px-1">
              <span className={cn('text-[11px] font-semibold uppercase tracking-[0.18em]', COLUMN_TONES[column.value])}>
                {column.label}
              </span>
              <span className="rounded-full border border-line/[0.16] px-1.5 text-[10px] text-faint">
                {columnTasks.length}
              </span>
              <button
                type="button"
                onClick={() => onQuickAdd(column.value)}
                aria-label={`Add a task to ${column.label}`}
                className="ml-auto rounded-full p-1.5 text-faint transition hover:bg-line/[0.12] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
              >
                <Plus size={14} aria-hidden />
              </button>
            </header>

            <div className="flex flex-1 flex-col gap-2">
              <AnimatePresence initial={false}>
                {columnTasks.map((task) => (
                  <motion.article
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    draggable
                    onDragStart={() => setDragging(task)}
                    onDragEnd={() => {
                      setDragging(null)
                      setOverColumn(null)
                    }}
                    className={cn(
                      'group cursor-grab rounded-2xl border border-line/[0.14] bg-line/[0.05] p-3 transition hover:border-line/[0.28] hover:bg-line/[0.08] active:cursor-grabbing',
                      dragging?.id === task.id && 'opacity-50',
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <GripVertical
                        size={13}
                        className="mt-1 shrink-0 text-faint opacity-0 transition group-hover:opacity-100"
                        aria-hidden
                      />
                      <button
                        type="button"
                        onClick={() => onEdit(task)}
                        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60] rounded-lg"
                      >
                        <span
                          className={cn(
                            'block text-[13px] font-medium leading-snug',
                            task.status === 'done' ? 'text-faint line-through' : 'text-ink',
                          )}
                        >
                          {task.title}
                        </span>
                        {task.description ? (
                          <span className="mt-1 line-clamp-2 block text-[11px] leading-relaxed text-faint">
                            {task.description}
                          </span>
                        ) : null}
                      </button>
                      <Checkbox
                        checked={task.status === 'done'}
                        onChange={() => onToggle(task)}
                        label={`Complete ${task.title}`}
                        size="sm"
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-5">
                      <Badge tone={priorityMeta(task.priority).tone}>
                        {priorityMeta(task.priority).label}
                      </Badge>
                      {task.dueDate ? (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-[10px]',
                            isOverdue(task) ? 'text-danger' : 'text-faint',
                          )}
                        >
                          <CalendarClock size={10} aria-hidden />
                          {relativeDay(task.dueDate)}
                        </span>
                      ) : null}
                      {task.project ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-faint">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent2" aria-hidden />
                          {task.project.name}
                        </span>
                      ) : null}
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>

              {!columnTasks.length ? (
                <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-line/[0.14] p-6 text-center">
                  <p className="text-xs leading-relaxed text-faint">
                    Nothing here. Drag a card in, or add one.
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        )
      })}
    </div>
  )
}
