import { useEffect, useState } from 'react'
import {
  FolderKanban,
  Globe2,
  Layers,
  Orbit,
  Rocket,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { useToast } from '@/context/toast'
import { useCreateProject, useDeleteProject, useUpdateProject } from '@/hooks/queries'
import { cn } from '@/lib/utils'

const COLORS = [
  { value: 'violet', swatch: 'bg-[#8B5CF6]' },
  { value: 'magenta', swatch: 'bg-[#F472B6]' },
  { value: 'azure', swatch: 'bg-[#60A5FA]' },
  { value: 'mint', swatch: 'bg-[#4ADE80]' },
  { value: 'amber', swatch: 'bg-[#FBBF24]' },
  { value: 'slate', swatch: 'bg-[#94A3B8]' },
]

const ICONS = [
  { value: 'orbit', icon: Orbit },
  { value: 'rocket', icon: Rocket },
  { value: 'target', icon: Target },
  { value: 'layers', icon: Layers },
  { value: 'sparkles', icon: Sparkles },
  { value: 'kanban', icon: FolderKanban },
  { value: 'globe', icon: Globe2 },
  { value: 'zap', icon: Zap },
]

export function ProjectDialog({ open, onClose, project = null }) {
  const toast = useToast()
  const createProject = useCreateProject()
  const updateProject = useUpdateProject()
  const deleteProject = useDeleteProject()
  const editing = Boolean(project?.id)

  const [values, setValues] = useState({
    name: '',
    description: '',
    color: 'violet',
    icon: 'orbit',
    deadline: '',
    status: 'active',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (!open) return
    setValues({
      name: project?.name ?? '',
      description: project?.description ?? '',
      color: project?.color ?? 'violet',
      icon: project?.icon ?? 'orbit',
      deadline: project?.deadline ?? '',
      status: project?.status ?? 'active',
    })
    setError('')
    setConfirmDelete(false)
  }, [open, project])

  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    if (!values.name.trim()) {
      setError('Name the project first.')
      return
    }

    setBusy(true)
    setError('')
    const payload = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      color: values.color,
      icon: values.icon,
      deadline: values.deadline || null,
      status: values.status,
    }

    try {
      if (editing) {
        await updateProject.mutateAsync({ id: project.id, ...payload })
        toast.success('Project updated', payload.name)
      } else {
        await createProject.mutateAsync(payload)
        toast.success('Project created', payload.name)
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
      await deleteProject.mutateAsync(project.id)
      toast.info('Project deleted', 'Its tasks stay in your workspace, unassigned.')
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
      title={editing ? 'Edit project' : 'New project'}
      description={
        editing
          ? 'Update the identity, deadline or archive it.'
          : 'Give related work a shared home, colour and deadline.'
      }
      footer={
        <>
          {editing ? (
            confirmDelete ? (
              <div className="mr-auto flex items-center gap-2">
                <span className="text-xs text-danger">Delete this project?</span>
                <Button variant="danger" size="sm" onClick={remove} disabled={busy}>
                  Yes, delete
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} disabled={busy}>
                  Keep
                </Button>
              </div>
            ) : (
              <Button
                variant="danger"
                size="sm"
                className="mr-auto"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
              >
                Delete project
              </Button>
            )
          ) : null}
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="gradient" onClick={submit} disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save project' : 'Create project'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <Field label="Name" htmlFor="project-name">
          <Input
            id="project-name"
            data-autofocus
            value={values.name}
            onChange={(event) => set('name')(event.target.value)}
            placeholder="Launch — v1"
          />
        </Field>

        <Field label="Description" hint="Optional" htmlFor="project-description">
          <Textarea
            id="project-description"
            rows={2}
            value={values.description}
            onChange={(event) => set('description')(event.target.value)}
            placeholder="What does done look like?"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Deadline" hint="Optional" htmlFor="project-deadline">
            <Input
              id="project-deadline"
              type="date"
              value={values.deadline}
              onChange={(event) => set('deadline')(event.target.value)}
            />
          </Field>
          <Field label="Status" htmlFor="project-status">
            <Select
              id="project-status"
              value={values.status}
              onChange={(event) => set('status')(event.target.value)}
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </Select>
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Colour</span>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                aria-label={color.value}
                aria-pressed={values.color === color.value}
                onClick={() => set('color')(color.value)}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                  values.color === color.value ? 'border-line/[0.50] ring-2 ring-accent2/[0.40]' : 'border-line/[0.20]',
                )}
              >
                <span className={cn('h-5 w-5 rounded-full', color.swatch)} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Icon</span>
          <div className="flex flex-wrap gap-2">
            {ICONS.map((entry) => (
              <button
                key={entry.value}
                type="button"
                aria-label={entry.value}
                aria-pressed={values.icon === entry.value}
                onClick={() => set('icon')(entry.value)}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
                  values.icon === entry.value
                    ? 'border-accent/[0.45] bg-accent/[0.18] text-accent2'
                    : 'border-line/[0.18] text-muted hover:text-ink',
                )}
              >
                <entry.icon size={16} aria-hidden />
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-xl border border-danger/[0.30] bg-danger/[0.10] px-3.5 py-2.5 text-sm text-danger">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  )
}
