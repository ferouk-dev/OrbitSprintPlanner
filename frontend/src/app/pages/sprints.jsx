import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, CheckCircle2, Circle, Clock3, Plus, RefreshCw, Rocket, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { PageHeader } from '../components/page-header'
import { EmptyState, Skeleton } from '@/components/ui/display'
import { Field, Input, Select } from '@/components/ui/field'
import { useToast } from '@/context/toast'
import { api } from '@/lib/api'
import { todayKey } from '@/lib/utils'

const addDays = (value, amount) => {
  const date = new Date(`${value}T12:00:00`)
  date.setDate(date.getDate() + amount)
  return date.toISOString().slice(0, 10)
}

const COLUMNS = [
  { value: 'todo', title: 'To do', icon: Circle },
  { value: 'in_progress', title: 'In progress', icon: Clock3 },
  { value: 'done', title: 'Done', icon: CheckCircle2 },
]

export default function SprintsPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const today = todayKey()
  const [selectedId, setSelectedId] = useState('')
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(addDays(today, 6))
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskPriority, setNewTaskPriority] = useState('medium')

  const sprintsQuery = useQuery({
    queryKey: ['sprints'],
    queryFn: () => api.get('/api/sprints'),
  })
  const templatesQuery = useQuery({
    queryKey: ['sprint-templates'],
    queryFn: () => api.get('/api/sprint-templates'),
  })
  const detailQuery = useQuery({
    queryKey: ['sprint', selectedId],
    queryFn: () => api.get(`/api/sprints/${selectedId}`),
    enabled: Boolean(selectedId),
  })

  const sprints = sprintsQuery.data?.sprints ?? []
  const templates = templatesQuery.data?.templates ?? []
  const detail = detailQuery.data
  const tasks = detail?.tasks ?? []
  const sprint = detail?.sprint
  const maxWip = sprintsQuery.data?.maxWipLimit ?? 3
  const inProgressCount = tasks.filter((task) => task.status === 'in_progress').length

  useEffect(() => {
    if (!selectedId && sprints.length) setSelectedId(sprints[0].id)
    if (selectedId && !sprints.some((entry) => entry.id === selectedId)) {
      setSelectedId(sprints[0]?.id ?? '')
    }
  }, [selectedId, sprints])

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['sprints'] })
    queryClient.invalidateQueries({ queryKey: ['sprint'] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
  }

  const createSprint = useMutation({
    mutationFn: () => api.post('/api/sprints', { title, startDate, endDate }),
    onSuccess: (data) => {
      toast.success('Sprint created', 'Your new sprint is ready.')
      setTitle('')
      refresh()
      const id = data?.sprint?.id
      if (id) setSelectedId(id)
    },
    onError: (error) => toast.error('Could not create sprint', error.message),
  })

  const cloneTemplate = useMutation({
    mutationFn: (templateId) => api.post('/api/sprints/from-template', {
      templateId,
      title: `${templates.find((t) => t.id === templateId)?.title ?? 'Sprint'} · ${today}`,
      startDate: today,
    }),
    onSuccess: (data) => {
      toast.success('Sprint created from template', 'Template tasks were added to the sprint.')
      refresh()
      if (data?.sprint?.id) setSelectedId(data.sprint.id)
    },
    onError: (error) => toast.error('Could not use template', error.message),
  })

  const createTask = useMutation({
    mutationFn: () => api.post('/api/tasks', {
      title: newTaskTitle.trim(),
      priority: newTaskPriority,
      sprintId: selectedId,
      dueDate: sprint?.startDate ?? today,
    }),
    onSuccess: () => {
      setNewTaskTitle('')
      refresh()
      toast.success('Task added to sprint')
    },
    onError: (error) => toast.error('Could not add task', error.message),
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/api/tasks/${id}`, { status }),
    onSuccess: () => refresh(),
    onError: (error) => toast.error('Task status was not changed', error.message),
  })

  const deleteSprint = useMutation({
    mutationFn: (id) => api.delete(`/api/sprints/${id}`),
    onSuccess: () => {
      toast.info('Sprint deleted', 'Its tasks were kept in your workspace.')
      setSelectedId('')
      refresh()
    },
    onError: (error) => toast.error('Could not delete sprint', error.message),
  })

  const sortedColumns = useMemo(() => COLUMNS.map((column) => ({
    ...column,
    tasks: tasks.filter((task) => task.status === column.value),
  })), [tasks])

  const submitSprint = (event) => {
    event.preventDefault()
    if (!title.trim()) return toast.error('Add a sprint name')
    if (endDate < startDate) return toast.error('Check your sprint dates', 'End date must be on or after start date.')
    createSprint.mutate()
  }

  const submitTask = (event) => {
    event.preventDefault()
    if (!newTaskTitle.trim()) return
    createTask.mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Study sprint planner"
        title="Plan a sprint. Finish the work."
        description="Organise study or project work into date-bound sprints, then move each task through the board."
        actions={<span className="rounded-full border border-line/[0.16] px-3 py-2 text-xs text-muted">WIP limit · {maxWip}</span>}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(16rem,0.72fr)_minmax(0,1.8fr)]">
        <aside className="flex flex-col gap-4">
          <section className="glass rounded-3xl p-5">
            <div className="flex items-center gap-2">
              <Rocket size={16} className="text-accent2" aria-hidden />
              <h2 className="font-display text-sm font-semibold text-ink">Create a sprint</h2>
            </div>
            <form className="mt-4 flex flex-col gap-3" onSubmit={submitSprint}>
              <Field label="Sprint name">
                <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Exam preparation" maxLength={100} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Starts">
                  <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                </Field>
                <Field label="Ends">
                  <Input type="date" value={endDate} min={startDate} onChange={(event) => setEndDate(event.target.value)} />
                </Field>
              </div>
              <Button type="submit" variant="gradient" disabled={createSprint.isPending}>
                <Plus size={15} aria-hidden /> Create sprint
              </Button>
            </form>
          </section>

          <section className="glass rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">Your sprints</h2>
              <span className="text-[11px] text-faint">{sprints.length} total</span>
            </div>
            {sprintsQuery.isLoading ? (
              <div className="mt-4 flex flex-col gap-2"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>
            ) : sprints.length ? (
              <div className="mt-3 flex flex-col gap-2">
                {sprints.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={`rounded-2xl border p-3 text-left transition ${selectedId === entry.id ? 'border-accent2/[0.45] bg-accent/[0.12]' : 'border-line/[0.12] bg-line/[0.025] hover:border-line/[0.28]'}`}
                  >
                    <span className="block truncate text-sm font-medium text-ink">{entry.title}</span>
                    <span className="mt-1 block text-[11px] text-faint">{entry.startDate} → {entry.endDate}</span>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line/[0.15]">
                      <span className="block h-full rounded-full bg-accent2" style={{ width: `${entry.completionPercentage}%` }} />
                    </span>
                    <span className="mt-1.5 block text-[10px] text-faint">{entry.doneCount}/{entry.taskCount} completed</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-muted">No sprints yet. Create one or start from a published template.</p>
            )}
          </section>

          <section className="glass rounded-3xl p-5">
            <div className="flex items-center gap-2">
              <RefreshCw size={15} className="text-accent2" aria-hidden />
              <h2 className="font-display text-sm font-semibold text-ink">Published templates</h2>
            </div>
            {templatesQuery.isLoading ? <Skeleton className="mt-4 h-14" /> : templates.length ? (
              <div className="mt-3 flex flex-col gap-2">
                {templates.map((template) => (
                  <div key={template.id} className="rounded-xl border border-line/[0.12] bg-line/[0.025] p-3">
                    <p className="text-sm font-medium text-ink">{template.title}</p>
                    <p className="mt-1 text-[11px] text-faint">{template.durationDays} days · {template.defaultTasks?.length ?? 0} starter tasks</p>
                    {template.description ? <p className="mt-1 text-xs text-muted">{template.description}</p> : null}
                    <button type="button" onClick={() => cloneTemplate.mutate(template.id)} className="mt-2 text-xs font-medium text-accent2 hover:text-ink" disabled={cloneTemplate.isPending}>Use template</button>
                  </div>
                ))}
              </div>
            ) : <p className="mt-3 text-xs text-muted">No templates have been published by an administrator yet.</p>}
          </section>
        </aside>

        <section className="glass min-h-[34rem] rounded-3xl p-5">
          {detailQuery.isLoading ? (
            <div className="grid gap-3 md:grid-cols-3"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
          ) : sprint ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-faint">Sprint board</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-ink">{sprint.title}</h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted">
                    <CalendarDays size={13} aria-hidden /> {sprint.startDate} — {sprint.endDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-line/[0.16] px-3 py-1.5 text-[11px] text-muted">{inProgressCount}/{maxWip} in progress</span>
                  <button type="button" aria-label="Delete sprint" onClick={() => deleteSprint.mutate(sprint.id)} className="rounded-full border border-line/[0.14] p-2 text-faint transition hover:border-danger/[0.4] hover:text-danger">
                    <Trash2 size={14} aria-hidden />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-3">
                {sortedColumns.map((column) => {
                  const Icon = column.icon
                  return (
                    <div key={column.value} className="min-w-0 rounded-2xl border border-line/[0.12] bg-line/[0.025] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted"><Icon size={13} aria-hidden />{column.title}</h3>
                        <span className="text-[10px] text-faint">{column.tasks.length}</span>
                      </div>
                      <div className="mt-3 flex min-h-36 flex-col gap-2">
                        {column.tasks.map((task) => (
                          <article key={task.id} className="rounded-xl border border-line/[0.12] bg-bg/50 p-3">
                            <p className="break-words text-sm font-medium text-ink">{task.title}</p>
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span className="text-[10px] uppercase tracking-[0.12em] text-faint">{task.priority}</span>
                              <span className="text-[10px] text-faint">{task.dueDate ?? 'No date'}</span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {column.value !== 'todo' ? <button type="button" onClick={() => updateStatus.mutate({ id: task.id, status: 'todo' })} className="rounded-full border border-line/[0.16] px-2 py-1 text-[10px] text-muted hover:text-ink">To do</button> : null}
                              {column.value !== 'in_progress' ? <button type="button" onClick={() => updateStatus.mutate({ id: task.id, status: 'in_progress' })} className="rounded-full border border-line/[0.16] px-2 py-1 text-[10px] text-muted hover:text-ink">Start</button> : null}
                              {column.value !== 'done' ? <button type="button" onClick={() => updateStatus.mutate({ id: task.id, status: 'done' })} className="rounded-full border border-line/[0.16] px-2 py-1 text-[10px] text-muted hover:text-ink">Complete</button> : null}
                            </div>
                          </article>
                        ))}
                        {!column.tasks.length ? <p className="rounded-xl border border-dashed border-line/[0.14] p-3 text-xs text-faint">No tasks here yet.</p> : null}
                      </div>
                    </div>
                  )
                })}
              </div>

              <form onSubmit={submitTask} className="mt-5 grid gap-2 sm:grid-cols-[1fr_9rem_auto]">
                <Input value={newTaskTitle} onChange={(event) => setNewTaskTitle(event.target.value)} placeholder="Add a task to this sprint…" aria-label="New sprint task" />
                <Select value={newTaskPriority} onChange={(event) => setNewTaskPriority(event.target.value)} aria-label="Task priority">
                  <option value="low">Low priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="high">High priority</option>
                </Select>
                <Button type="submit" variant="gradient" disabled={!newTaskTitle.trim() || createTask.isPending}><Plus size={14} aria-hidden /> Add task</Button>
              </form>
              <p className="mt-2 text-[11px] text-faint">Task due dates must fall inside the sprint dates. Moving a task to In progress is blocked when your WIP limit is reached.</p>
            </>
          ) : (
            <EmptyState icon={Rocket} title="Choose or create a sprint" description="Select a sprint on the left to open its task board." />
          )}
        </section>
      </div>
    </div>
  )
}
