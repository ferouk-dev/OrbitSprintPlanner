import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarDays,
  Columns3,
  FolderKanban,
  ListChecks,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { EmptyState, Segmented, Skeleton } from '@/components/ui/display'
import { Field, Select } from '@/components/ui/field'
import { useAuth } from '@/context/auth'
import { useToast } from '@/context/toast'
import {
  useCompleteTask,
  useCreateTask,
  useDeleteTask,
  useDuplicateTask,
  useProjectsQuery,
  useTaskAction,
  useTaskQuery,
  useTasksQuery,
  useUpdateTask,
} from '@/hooks/queries'
import { CalendarView } from '../components/calendar-view'
import { PageHeader } from '../components/page-header'
import { TaskBoard } from '../components/task-board'
import { TaskDialog } from '../components/task-dialog'
import { TaskRow } from '../components/task-row'
import { cn, PRIORITIES, STATUSES, todayKey } from '@/lib/utils'

const VIEWS = [
  { value: 'list', label: 'List', icon: ListChecks },
  { value: 'board', label: 'Board', icon: Columns3 },
  { value: 'calendar', label: 'Calendar', icon: CalendarDays },
]

export default function TasksPage() {
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const toast = useToast()

  const [view, setView] = useState('list')
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [projectId, setProjectId] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [defaults, setDefaults] = useState({})

  const deepLinkId = params.get('task')

  const { data: projectsData } = useProjectsQuery()
  const { data, isLoading } = useTasksQuery({
    q: debounced,
    status,
    priority,
    projectId,
    limit: 400,
  })
  const { data: deepTask } = useTaskQuery(deepLinkId, { enabled: Boolean(deepLinkId) })

  const completeTask = useCompleteTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const archiveTask = useTaskAction('archive')
  const unarchiveTask = useTaskAction('unarchive')
  const restoreTask = useTaskAction('restore')
  const duplicateTask = useDuplicateTask()
  const createTask = useCreateTask()

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 260)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (deepTask?.task) {
      setEditing(deepTask.task)
      setDialogOpen(true)
      const next = new URLSearchParams(params)
      next.delete('task')
      setParams(next, { replace: true })
    }
    // params intentionally read once per deep link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepTask])

  const tasks = data?.tasks ?? []
  const projects = projectsData?.projects ?? []

  const grouped = useMemo(
    () =>
      STATUSES.map((entry) => ({
        ...entry,
        tasks: tasks.filter((task) => task.status === entry.value),
      })),
    [tasks],
  )

  const openCreate = (preset = {}) => {
    setEditing(null)
    setDefaults(preset)
    setDialogOpen(true)
  }

  const openEdit = (task) => {
    setEditing(task)
    setDefaults({})
    setDialogOpen(true)
  }

  const toggle = (task) => {
    const completed = task.status !== 'done'
    completeTask.mutate(
      { id: task.id, completed },
      {
        onSuccess: (result) => {
          if (completed && result.nextTask) {
            toast.success('Task complete', `Next occurrence: ${result.nextTask.dueDate}.`)
          } else {
            toast.info(completed ? 'Task complete' : 'Task reopened', task.title)
          }
        },
        onError: (error) => toast.error('Could not update', error.message),
      },
    )
  }

  const move = (id, nextStatus) => {
    updateTask.mutate(
      { id, status: nextStatus },
      { onError: (error) => toast.error('Could not move the card', error.message) },
    )
  }

  const reschedule = (id, dueDate) => {
    updateTask.mutate(
      { id, dueDate },
      {
        onSuccess: () => toast.success('Rescheduled', `Now due ${dueDate}.`),
        onError: (error) => toast.error('Could not reschedule', error.message),
      },
    )
  }

  const archive = (task, mode = 'archive') => {
    if (mode === 'delete') {
      deleteTask.mutate(task.id, {
        onSuccess: () => toast.info('Moved to trash', 'Restore it any time from Trash.'),
      })
      return
    }
    archiveTask.mutate(task.id, {
      onSuccess: () => toast.info('Task archived', 'Find it in the Archive.'),
    })
  }

  const activeFilters = [status, priority, projectId].filter(Boolean).length

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Task workspace"
        title="Every task, one system."
        description="Capture, filter and move work between list, board and calendar without losing context."
        actions={
          <>
            <Button variant="ghost" onClick={() => setShowFilters((current) => !current)}>
              <SlidersHorizontal size={15} aria-hidden />
              Filters
              {activeFilters ? (
                <span className="ml-0.5 rounded-full bg-accent/[0.30] px-1.5 text-[10px] text-ink">
                  {activeFilters}
                </span>
              ) : null}
            </Button>
            <Button variant="gradient" onClick={() => openCreate()}>
              <Plus size={16} aria-hidden />
              New task
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, description or notes…"
              aria-label="Search tasks"
              className="h-11 w-full rounded-full border border-line/[0.16] bg-line/[0.05] pl-10 pr-10 text-sm text-ink placeholder:text-faint transition focus:border-accent2/[0.50] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.40]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-faint hover:text-ink"
              >
                <X size={13} aria-hidden />
              </button>
            ) : null}
          </div>

          <Segmented options={VIEWS} value={view} onChange={setView} label="Task view" />
        </div>

        <p className="text-xs text-faint">
          {isLoading ? 'Loading…' : `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} in this view`}
        </p>
      </div>

      <AnimatePresence initial={false}>
        {showFilters ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass grid gap-3 rounded-2xl p-3 sm:grid-cols-3">
              <Field label="Status" htmlFor="filter-status">
                <Select id="filter-status" value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option value="">Any status</option>
                  {STATUSES.map((entry) => (
                    <option key={entry.value} value={entry.value}>
                      {entry.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Priority" htmlFor="filter-priority">
                <Select id="filter-priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
                  <option value="">Any priority</option>
                  {PRIORITIES.map((entry) => (
                    <option key={entry.value} value={entry.value}>
                      {entry.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Project" htmlFor="filter-project">
                <Select id="filter-project" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                  <option value="">Any project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : view === 'list' ? (
        tasks.length ? (
          <div className="flex flex-col gap-5">
            {grouped.map((group) =>
              group.tasks.length ? (
                <section key={group.value} className="flex flex-col gap-2">
                  <header className="flex items-center gap-2 px-1">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
                      {group.label}
                    </h2>
                    <span className="rounded-full border border-line/[0.16] px-1.5 text-[10px] text-faint">
                      {group.tasks.length}
                    </span>
                  </header>
                  <ul className="flex flex-col gap-2">
                    <AnimatePresence initial={false}>
                      {group.tasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          onToggle={toggle}
                          onEdit={openEdit}
                          onArchive={archive}
                          onDuplicate={(entry) =>
                            duplicateTask.mutate(entry.id, {
                              onSuccess: () => toast.success('Task duplicated'),
                            })
                          }
                        />
                      ))}
                    </AnimatePresence>
                  </ul>
                </section>
              ) : null,
            )}
          </div>
        ) : (
          <EmptyState
            icon={ListChecks}
            title={debounced || activeFilters ? 'No tasks match those filters' : 'No tasks yet'}
            description={
              debounced || activeFilters
                ? 'Clear the search or loosen the filters to see more.'
                : 'Create your first task — everything else follows from there.'
            }
            action={
              debounced || activeFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery('')
                    setStatus('')
                    setPriority('')
                    setProjectId('')
                  }}
                >
                  Reset filters
                </Button>
              ) : (
                <Button variant="gradient" onClick={() => openCreate()}>
                  <Plus size={15} aria-hidden />
                  Create a task
                </Button>
              )
            }
          />
        )
      ) : null}

      {!isLoading && view === 'board' ? (
        tasks.length ? (
          <TaskBoard
            tasks={tasks}
            onMove={move}
            onToggle={toggle}
            onEdit={openEdit}
            onQuickAdd={(columnStatus) => openCreate({ status: columnStatus })}
          />
        ) : (
          <EmptyState
            icon={Columns3}
            title="Your board is empty"
            description="Add a task and drag it across columns as the work moves."
            action={
              <Button variant="gradient" onClick={() => openCreate()}>
                <Plus size={15} aria-hidden />
                New task
              </Button>
            }
          />
        )
      ) : null}

      {!isLoading && view === 'calendar' ? (
        <CalendarView
          tasks={tasks}
          onOpenTask={openEdit}
          onCreateAt={(dueDate) => openCreate({ dueDate })}
          onReschedule={reschedule}
          initialDate={todayKey()}
          weekStartsOn={user?.preferences?.weekStart ?? 1}
        />
      ) : null}

      {archiveTask.isPending || createTask.isPending ? (
        <p className="inline-flex items-center gap-2 text-xs text-faint" role="status">
          <Loader2 size={13} className="animate-spin" aria-hidden />
          Syncing…
        </p>
      ) : null}

      <TaskDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false)
          setEditing(null)
          setDefaults({})
        }}
        task={editing}
        defaults={defaults}
      />

      <span className="sr-only" aria-live="polite">
        {tasks.length} tasks listed
      </span>

      {projects.length && !isLoading && tasks.length && view === 'list' ? (
        <p className="inline-flex items-center gap-2 text-[11px] text-faint">
          <FolderKanban size={12} aria-hidden />
          Tasks are grouped by status, then by due date.
          <span className={cn('hidden sm:inline')}>Open a task to assign a project or tags.</span>
        </p>
      ) : null}
    </div>
  )
}
