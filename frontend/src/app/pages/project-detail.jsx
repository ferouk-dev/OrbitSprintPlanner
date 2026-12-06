import { motion } from 'framer-motion'
import {
  ArrowLeft,
  CalendarClock,
  Loader2,
  Orbit,
  Pencil,
  Plus,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Badge,
  EmptyState,
  ProgressRing,
  Skeleton,
} from '@/components/ui/display'
import { useToast } from '@/context/toast'
import {
  useCompleteTask,
  useDeleteTask,
  useDuplicateTask,
  useProjectQuery,
  useTaskAction,
  useUpdateTask,
} from '@/hooks/queries'
import { PageHeader } from '../components/page-header'
import { TaskDialog } from '../components/task-dialog'
import { TaskRow } from '../components/task-row'
import { ProjectDialog } from '../components/project-dialog'
import { cn, formatLongDay, isOverdue, pluralize, relativeDay, STATUSES } from '@/lib/utils'

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const toast = useToast()

  const { data, isLoading, isError, error } = useProjectQuery(projectId)
  const completeTask = useCompleteTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const archiveTask = useTaskAction('archive')
  const duplicateTask = useDuplicateTask()

  const [taskOpen, setTaskOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [projectOpen, setProjectOpen] = useState(false)

  const project = data?.project
  const tasks = data?.tasks ?? []

  const toggle = (task) => {
    const completed = task.status !== 'done'
    completeTask.mutate(
      { id: task.id, completed },
      { onSuccess: () => toast.info(completed ? 'Task complete' : 'Task reopened', task.title) },
    )
  }

  const openTask = (task) => {
    setEditingTask(task)
    setTaskOpen(true)
  }

  const archive = (task, mode = 'archive') => {
    if (mode === 'delete') {
      deleteTask.mutate(task.id, { onSuccess: () => toast.info('Moved to trash') })
      return
    }
    archiveTask.mutate(task.id, { onSuccess: () => toast.info('Task archived') })
  }

  const move = (task, status) => {
    updateTask.mutate({ id: task.id, status })
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (isError) {
    return (
      <EmptyState
        icon={Orbit}
        title="This project drifted out of range"
        description={error?.message ?? 'The project may have been deleted.'}
        action={
          <Link to="/app/projects">
            <Button variant="outline">
              <ArrowLeft size={15} aria-hidden />
              Back to projects
            </Button>
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Link
          to="/app/projects"
          className="inline-flex items-center gap-1.5 rounded-full border border-line/[0.16] px-3 py-1.5 text-xs text-muted transition hover:border-line/[0.30] hover:text-ink"
        >
          <ArrowLeft size={13} aria-hidden />
          Projects
        </Link>
        {project?.status === 'archived' ? <Badge tone="neutral">Archived</Badge> : null}
      </div>

      <PageHeader
        eyebrow="Project"
        title={project?.name ?? 'Project'}
        description={project?.description || 'No description yet. Add one from the project editor.'}
        actions={
          <>
            <Button variant="ghost" onClick={() => setProjectOpen(true)}>
              <Pencil size={15} aria-hidden />
              Edit project
            </Button>
            <Button
              variant="gradient"
              onClick={() => {
                setEditingTask(null)
                setTaskOpen(true)
              }}
            >
              <Plus size={16} aria-hidden />
              Add task
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_0.55fr]">
        <section className="glass rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold tracking-tight text-ink">Tasks</h2>
            <span className="text-xs text-faint">{pluralize(tasks.length, 'task')}</span>
          </div>

          <div className="mt-4">
            {tasks.length ? (
              <div className="flex flex-col gap-4">
                {STATUSES.map((status) => {
                  const group = tasks.filter((task) => task.status === status.value)
                  if (!group.length) return null
                  return (
                    <div key={status.value} className="flex flex-col gap-2">
                      <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">
                        {status.label} · {group.length}
                      </p>
                      <ul className="flex flex-col gap-2">
                        {group.map((task) => (
                          <TaskRow
                            key={task.id}
                            task={task}
                            onToggle={toggle}
                            onEdit={openTask}
                            onArchive={archive}
                            onDuplicate={(entry) =>
                              duplicateTask.mutate(entry.id, {
                                onSuccess: () => toast.success('Task duplicated'),
                              })
                            }
                          />
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            ) : (
              <EmptyState
                compact
                icon={Plus}
                title="No tasks in this project"
                description="Add the first task and the completion ring starts moving."
                action={
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => {
                      setEditingTask(null)
                      setTaskOpen(true)
                    }}
                  >
                    Add a task
                  </Button>
                }
              />
            )}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="glass flex flex-col items-center rounded-3xl p-5 text-center">
            <ProgressRing value={(project?.progress ?? 0) / 100} size={120} thickness={10} />
            <p className="mt-4 text-sm text-muted">
              {project?.doneCount ?? 0} of {project?.taskCount ?? 0} tasks complete
            </p>
            <p className="mt-1 text-xs text-faint">Completion is computed, never typed in.</p>
          </section>

          <section className="glass rounded-3xl p-5">
            <h2 className="font-display text-base font-semibold tracking-tight text-ink">
              Project details
            </h2>
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Deadline</dt>
                <dd className={cn('text-right text-ink', project?.deadline && project.deadline < new Date().toISOString().slice(0, 10) ? 'text-danger' : '')}>
                  {project?.deadline ? `${formatLongDay(project.deadline)} (${relativeDay(project.deadline)})` : 'None'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Overdue</dt>
                <dd className="inline-flex items-center gap-1.5 text-right text-ink">
                  {project?.overdueCount ? (
                    <>
                      <TriangleAlert size={13} className="text-danger" aria-hidden />
                      {project.overdueCount}
                    </>
                  ) : (
                    'None'
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Status</dt>
                <dd className="text-right capitalize text-ink">{project?.status ?? 'active'}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Colour</dt>
                <dd className="text-right capitalize text-ink">{project?.color ?? 'violet'}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line/[0.10] pt-3">
              {tasks.filter((task) => isOverdue(task)).length ? (
                <Badge tone="rose">
                  <CalendarClock size={10} aria-hidden />
                  Overdue work needs attention
                </Badge>
              ) : (
                <Badge tone="mint">Nothing overdue</Badge>
              )}
            </div>
          </section>

          <section className="glass rounded-3xl p-5">
            <h2 className="font-display text-base font-semibold tracking-tight text-ink">
              Quick move
            </h2>
            <p className="mt-1 text-xs text-faint">Push every open task to the next phase.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => tasks.filter((task) => task.status === 'todo').forEach((task) => move(task, 'in_progress'))}
                disabled={!tasks.some((task) => task.status === 'todo')}
              >
                To do → In progress
              </Button>
              <Button
                variant="glass"
                size="sm"
                onClick={() =>
                  tasks
                    .filter((task) => task.status === 'in_progress')
                    .forEach((task) => move(task, 'done'))
                }
                disabled={!tasks.some((task) => task.status === 'in_progress')}
              >
                In progress → Done
              </Button>
            </div>
            {updateTask.isPending ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-faint">
                <Loader2 size={12} className="animate-spin" aria-hidden />
                Updating
              </p>
            ) : null}
          </section>
        </div>
      </div>

      <TaskDialog
        open={taskOpen}
        onClose={() => {
          setTaskOpen(false)
          setEditingTask(null)
        }}
        task={editingTask}
        defaults={{ projectId: projectId }}
      />

      <ProjectDialog open={projectOpen} onClose={() => setProjectOpen(false)} project={project} />
    </div>
  )
}
