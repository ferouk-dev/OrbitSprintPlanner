import { useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarClock, Check, Plus, Tag, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button, IconButton } from '@/components/ui/button'
import { Checkbox, Segmented } from '@/components/ui/display'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { useToast } from '@/context/toast'
import {
  useCreateTask,
  useDeleteTask,
  useProjectsQuery,
  useTaskQuery,
  useTaxonomyQuery,
  useUpdateTask,
} from '@/hooks/queries'
import { api } from '@/lib/api'
import { cn, PRIORITIES, RECURRENCES, STATUSES } from '@/lib/utils'

const emptyValues = (defaults = {}) => ({
  title: '',
  description: '',
  notes: '',
  status: 'todo',
  priority: 'medium',
  dueDate: defaults.dueDate ?? '',
  dueTime: '',
  reminderAt: '',
  recurrence: 'none',
  projectId: defaults.projectId ?? '',
  categoryId: '',
})

const toLocalInput = (iso) => {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function TaskDialog({ open, onClose, task = null, defaults = {} }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const editing = Boolean(task?.id)

  const [values, setValues] = useState(() => emptyValues(defaults))
  const [tagIds, setTagIds] = useState([])
  const [tagInput, setTagInput] = useState('')
  const [subtaskInput, setSubtaskInput] = useState('')
  const [categoryInput, setCategoryInput] = useState('')
  const [subtasks, setSubtasks] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const createTask = useCreateTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()

  const { data: projectsData } = useProjectsQuery()
  const { data: taxonomy, refetch: refetchTaxonomy } = useTaxonomyQuery()
  const { data: fullTask } = useTaskQuery(task?.id, { enabled: Boolean(open && task?.id) })

  const projects = projectsData?.projects ?? []
  const categories = taxonomy?.categories ?? []
  const tags = taxonomy?.tags ?? []

  const defaultsRef = useRef(defaults)
  defaultsRef.current = defaults
  const taskRef = useRef(task)
  taskRef.current = task
  const syncedRef = useRef(null)

  useEffect(() => {
    if (!open) {
      syncedRef.current = null
      return
    }

    const source = fullTask?.task ?? taskRef.current
    const syncKey = `${source?.id ?? 'new'}:${Boolean(fullTask?.task)}`
    if (syncedRef.current === syncKey) return
    syncedRef.current = syncKey

    if (!source) {
      setValues(emptyValues(defaultsRef.current))
      setTagIds([])
      setSubtasks([])
    } else {
      setValues({
        title: source.title ?? '',
        description: source.description ?? '',
        notes: source.notes ?? '',
        status: source.status ?? 'todo',
        priority: source.priority ?? 'medium',
        dueDate: source.dueDate ?? '',
        dueTime: source.dueTime ?? '',
        reminderAt: toLocalInput(source.reminderAt),
        recurrence: source.recurrence ?? 'none',
        projectId: source.projectId ?? '',
        categoryId: source.categoryId ?? '',
      })
      setTagIds((source.tags ?? []).map((tag) => tag.id))
      setSubtasks(
        (source.children ?? []).map((child) => ({
          id: child.id,
          title: child.title,
          done: child.status === 'done',
        })),
      )
    }
    setError('')
    setTagInput('')
    setSubtaskInput('')
  }, [open, fullTask])

  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }))

  const refreshTask = async () => {
    await queryClient.invalidateQueries({ queryKey: ['tasks'] })
  }

  const addSubtask = async () => {
    const title = subtaskInput.trim()
    if (!title) return
    setSubtaskInput('')

    if (editing) {
      try {
        const data = await api.post('/api/tasks', { title, parentId: task.id })
        setSubtasks((current) => [...current, { id: data.task.id, title, done: false }])
        await refreshTask()
      } catch (caught) {
        toast.error('Could not add subtask', caught.message)
      }
    } else {
      setSubtasks((current) => [...current, { id: null, title, done: false }])
    }
  }

  const toggleSubtask = async (subtask) => {
    const nextDone = !subtask.done
    setSubtasks((current) =>
      current.map((entry) => (entry.id === subtask.id ? { ...entry, done: nextDone } : entry)),
    )
    if (!subtask.id) return
    try {
      await api.post(`/api/tasks/${subtask.id}/complete`, { completed: nextDone })
      await refreshTask()
    } catch (caught) {
      toast.error('Could not update subtask', caught.message)
    }
  }

  const removeSubtask = async (subtask) => {
    setSubtasks((current) => current.filter((entry) => entry !== subtask))
    if (!subtask.id) return
    try {
      await api.delete(`/api/tasks/${subtask.id}`)
      await refreshTask()
    } catch (caught) {
      toast.error('Could not remove subtask', caught.message)
    }
  }

  const addCategory = async () => {
    const name = categoryInput.trim()
    if (!name) return
    try {
      const data = await api.post('/api/taxonomy/categories', { name })
      await refetchTaxonomy()
      setValues((current) => ({ ...current, categoryId: data.category.id }))
      setCategoryInput('')
    } catch (caught) {
      toast.error('Could not create the category', caught.message)
    }
  }

  const addTag = async () => {
    const name = tagInput.trim()
    if (!name) return
    setTagInput('')
    const existing = tags.find((tag) => tag.name.toLowerCase() === name.toLowerCase())
    if (existing) {
      setTagIds((current) => (current.includes(existing.id) ? current : [...current, existing.id]))
      return
    }
    try {
      const data = await api.post('/api/taxonomy/tags', { name })
      await refetchTaxonomy()
      setTagIds((current) => [...current, data.tag.id])
    } catch (caught) {
      toast.error('Could not create tag', caught.message)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!values.title.trim()) {
      setError('Give the task a title first.')
      return
    }

    setBusy(true)
    setError('')

    const payload = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      notes: values.notes.trim() || null,
      status: values.status,
      priority: values.priority,
      dueDate: values.dueDate || null,
      dueTime: values.dueTime || null,
      reminderAt: values.reminderAt ? new Date(values.reminderAt).toISOString() : null,
      recurrence: values.recurrence,
      projectId: values.projectId || null,
      categoryId: values.categoryId || null,
      tagIds,
    }

    try {
      if (editing) {
        await updateTask.mutateAsync({ id: task.id, ...payload })
        toast.success('Task updated', payload.title)
      } else {
        const data = await createTask.mutateAsync(payload)
        for (const subtask of subtasks) {
          await api.post('/api/tasks', {
            title: subtask.title,
            parentId: data.task.id,
            status: subtask.done ? 'done' : 'todo',
          })
        }
        await refreshTask()
        toast.success('Task created', payload.title)
      }
      onClose()
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await deleteTask.mutateAsync(task.id)
      toast.info('Task moved to trash', 'You can restore it from Trash.')
      onClose()
    } catch (caught) {
      setError(caught.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={editing ? 'Edit task' : 'New task'}
      description={editing ? 'Adjust anything — it updates everywhere instantly.' : 'Capture it now, refine it later.'}
      size="lg"
      footer={
        <>
          {editing ? (
            <Button variant="danger" onClick={remove} disabled={busy} className="mr-auto">
              <Trash2 size={15} aria-hidden />
              Delete
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="gradient" onClick={submit} disabled={busy} data-autofocus={!editing ? true : undefined}>
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Title" htmlFor="task-title">
          <Input
            id="task-title"
            data-autofocus
            value={values.title}
            onChange={(event) => set('title')(event.target.value)}
            placeholder="What needs to happen?"
            aria-invalid={Boolean(error) && !values.title.trim()}
          />
        </Field>

        <Field label="Description" hint="Short context for future you." htmlFor="task-description">
          <Textarea
            id="task-description"
            rows={2}
            value={values.description}
            onChange={(event) => set('description')(event.target.value)}
            placeholder="Optional"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Project" htmlFor="task-project">
            <Select
              id="task-project"
              value={values.projectId}
              onChange={(event) => set('projectId')(event.target.value)}
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Category" htmlFor="task-category">
            <Select
              id="task-category"
              value={values.categoryId}
              onChange={(event) => set('categoryId')(event.target.value)}
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Priority" htmlFor="task-priority">
            <Select
              id="task-priority"
              value={values.priority}
              onChange={(event) => set('priority')(event.target.value)}
            >
              {PRIORITIES.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Status</span>
            <Segmented
              label="Task status"
              options={STATUSES}
              value={values.status}
              onChange={set('status')}
              size="sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">New category</span>
          <Input
            value={categoryInput}
            onChange={(event) => setCategoryInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addCategory()
              }
            }}
            placeholder="Marketing, Personal…"
            aria-label="New category name"
            className="max-w-[13rem]"
          />
          <Button variant="outline" size="sm" onClick={addCategory} type="button">
            Add category
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date" htmlFor="task-due-date">
            <Input
              id="task-due-date"
              type="date"
              value={values.dueDate}
              onChange={(event) => set('dueDate')(event.target.value)}
            />
          </Field>
          <Field label="Due time" hint="Optional" htmlFor="task-due-time">
            <Input
              id="task-due-time"
              type="time"
              value={values.dueTime}
              onChange={(event) => set('dueTime')(event.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Reminder"
            hint="Saved with the task, surfaced in notifications."
            htmlFor="task-reminder"
          >
            <Input
              id="task-reminder"
              type="datetime-local"
              value={values.reminderAt}
              onChange={(event) => set('reminderAt')(event.target.value)}
            />
          </Field>
          <Field label="Repeat" htmlFor="task-recurrence">
            <Select
              id="task-recurrence"
              value={values.recurrence}
              onChange={(event) => set('recurrence')(event.target.value)}
            >
              {RECURRENCES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Tags</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => {
              const selected = tagIds.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setTagIds((current) =>
                      selected ? current.filter((id) => id !== tag.id) : [...current, tag.id],
                    )
                  }
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                    selected
                      ? 'border-accent/[0.45] bg-accent/[0.18] text-ink'
                      : 'border-line/[0.16] text-muted hover:border-line/[0.30] hover:text-ink',
                  )}
                >
                  {selected ? <Check size={10} aria-hidden /> : <Tag size={10} aria-hidden />}
                  {tag.name}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2">
            <Input
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addTag()
                }
              }}
              placeholder="Add a tag and press Enter"
              aria-label="Add a tag"
            />
            <Button variant="outline" onClick={addTag} type="button">
              Add
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">
            Subtasks {subtasks.length ? `(${subtasks.filter((entry) => entry.done).length}/${subtasks.length})` : ''}
          </span>
          <AnimatePresence initial={false}>
            {subtasks.map((subtask) => (
              <motion.div
                key={subtask.id ?? subtask.title}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border border-line/[0.12] bg-line/[0.04] px-3 py-2',
                )}
              >
                <Checkbox
                  checked={subtask.done}
                  onChange={() => toggleSubtask(subtask)}
                  label={subtask.title}
                  size="sm"
                />
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate text-sm',
                    subtask.done ? 'text-faint line-through' : 'text-ink',
                  )}
                >
                  {subtask.title}
                </span>
                <IconButton label={`Remove ${subtask.title}`} size="sm" onClick={() => removeSubtask(subtask)}>
                  <X size={13} aria-hidden />
                </IconButton>
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="flex gap-2">
            <Input
              value={subtaskInput}
              onChange={(event) => setSubtaskInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addSubtask()
                }
              }}
              placeholder="Break it into a smaller step"
              aria-label="Add a subtask"
            />
            <Button variant="outline" onClick={addSubtask} type="button">
              <Plus size={15} aria-hidden />
              Add
            </Button>
          </div>
        </div>

        <Field label="Notes" hint="Longer thinking, links and decisions." htmlFor="task-notes">
          <Textarea
            id="task-notes"
            rows={3}
            value={values.notes}
            onChange={(event) => set('notes')(event.target.value)}
            placeholder="Optional notes"
          />
        </Field>

        {values.reminderAt ? (
          <p className="inline-flex items-center gap-2 text-xs text-faint">
            <CalendarClock size={13} aria-hidden />
            Reminder at {new Date(values.reminderAt).toLocaleString('en-GB')}
          </p>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-xl border border-danger/[0.30] bg-danger/[0.10] px-3.5 py-2.5 text-sm text-danger">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  )
}
