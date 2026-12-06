import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, ShieldCheck, SlidersHorizontal, UserPlus, Users, Zap } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { PageHeader } from '../components/page-header'
import { EmptyState, Skeleton } from '@/components/ui/display'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { useToast } from '@/context/toast'
import { api } from '@/lib/api'

export default function AdminPage() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [wipLimit, setWipLimit] = useState('3')
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'USER' })
  const [templateForm, setTemplateForm] = useState({
    title: '',
    description: '',
    durationDays: '7',
    defaultTasks: '[\n  { "title": "Define the sprint goal", "priority": "high" },\n  { "title": "Review progress", "priority": "medium" }\n]',
  })

  const overview = useQuery({ queryKey: ['admin-overview'], queryFn: () => api.get('/api/admin/overview') })
  const users = useQuery({ queryKey: ['admin-users'], queryFn: () => api.get('/api/admin/users') })
  const config = useQuery({
    queryKey: ['admin-config'],
    queryFn: async () => {
      const data = await api.get('/api/admin/config')
      setWipLimit(String(data.maxWipLimit ?? 3))
      return data
    },
  })
  const templates = useQuery({ queryKey: ['admin-templates'], queryFn: () => api.get('/api/admin/templates') })

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] })
    queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    queryClient.invalidateQueries({ queryKey: ['admin-config'] })
    queryClient.invalidateQueries({ queryKey: ['admin-templates'] })
    queryClient.invalidateQueries({ queryKey: ['sprint-templates'] })
  }

  const updateConfig = useMutation({
    mutationFn: () => api.patch('/api/admin/config', { maxWipLimit: Number(wipLimit) }),
    onSuccess: () => { refresh(); toast.success('System rule saved', `Maximum in-progress tasks: ${wipLimit}.`) },
    onError: (error) => toast.error('Could not update system rule', error.message),
  })
  const createUser = useMutation({
    mutationFn: () => api.post('/api/admin/users', userForm),
    onSuccess: () => {
      setUserForm({ name: '', email: '', password: '', role: 'USER' })
      refresh()
      toast.success('Account created')
    },
    onError: (error) => toast.error('Could not create account', error.message),
  })
  const setUserActive = useMutation({
    mutationFn: ({ id, active }) => api.patch(`/api/admin/users/${id}/status`, { active }),
    onSuccess: (data) => {
      refresh()
      toast.success(data.user.active ? 'Account reactivated' : 'Account suspended')
    },
    onError: (error) => toast.error('Could not update account', error.message),
  })
  const resetPassword = useMutation({
    mutationFn: (id) => api.post(`/api/admin/users/${id}/reset-password`, {}),
    onSuccess: (data) => {
      toast.info('Temporary password generated', data.temporaryPassword)
    },
    onError: (error) => toast.error('Could not reset password', error.message),
  })
  const publishTemplate = useMutation({
    mutationFn: (payload) => api.post('/api/admin/templates', payload),
    onSuccess: () => {
      setTemplateForm((current) => ({ ...current, title: '', description: '' }))
      refresh()
      toast.success('Sprint template published')
    },
    onError: (error) => toast.error('Could not publish template', error.message),
  })

  const submitUser = (event) => {
    event.preventDefault()
    createUser.mutate()
  }
  const submitTemplate = (event) => {
    event.preventDefault()
    let defaultTasks
    try { defaultTasks = JSON.parse(templateForm.defaultTasks) } catch {
      toast.error('Default tasks are not valid JSON')
      return
    }
    if (!Array.isArray(defaultTasks)) {
      toast.error('Default tasks must be a JSON array')
      return
    }
    publishTemplate.mutate({
      title: templateForm.title.trim(),
      description: templateForm.description.trim(),
      durationDays: Number(templateForm.durationDays),
      defaultTasks,
    })
  }

  const overviewData = overview.data ?? {}
  const userRows = users.data?.users ?? []
  const templateRows = templates.data?.templates ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Administration"
        title="Workspace control centre."
        description="Manage accounts, configure sprint rules, publish reusable templates and review the audit trail."
        actions={<span className="inline-flex items-center gap-2 rounded-full border border-line/[0.16] px-3 py-2 text-xs text-muted"><ShieldCheck size={14} className="text-accent2" /> Administrator</span>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Accounts', value: overviewData.users?.total ?? '—', icon: Users },
          { label: 'Active tasks', value: overviewData.tasks?.total ?? '—', icon: Activity },
          { label: 'Sprints', value: overviewData.sprintCount ?? '—', icon: Zap },
          { label: 'Published templates', value: overviewData.templateCount ?? '—', icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon
          return <div key={item.label} className="glass rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs text-faint"><span>{item.label}</span><Icon size={15} className="text-accent2" /></div>
            <p className="mt-2 font-display text-2xl font-semibold text-ink">{item.value}</p>
          </div>
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2"><SlidersHorizontal size={16} className="text-accent2" /><h2 className="font-display text-base font-semibold text-ink">System rules</h2></div>
          <p className="mt-1 text-xs leading-relaxed text-muted">The maximum number of tasks a user can keep in In progress at the same time.</p>
          <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); updateConfig.mutate() }}>
            <div className="w-36"><Field label="Maximum WIP limit"><Input type="number" min="1" max="100" value={wipLimit} onChange={(event) => setWipLimit(event.target.value)} /></Field></div>
            <Button type="submit" variant="gradient" disabled={updateConfig.isPending}>Save system rule</Button>
          </form>
          <p className="mt-3 text-[11px] text-faint">Current configured value: {config.data?.maxWipLimit ?? '…'}</p>
        </section>

        <section className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2"><UserPlus size={16} className="text-accent2" /><h2 className="font-display text-base font-semibold text-ink">Create account</h2></div>
          <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submitUser}>
            <Field label="Full name"><Input value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} placeholder="Student name" /></Field>
            <Field label="Email"><Input type="email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} placeholder="student@example.com" /></Field>
            <Field label="Initial password"><Input type="password" value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} placeholder="At least 8 characters" /></Field>
            <Field label="Role"><Select value={userForm.role} onChange={(event) => setUserForm({ ...userForm, role: event.target.value })}><option value="USER">User / Student</option><option value="ADMIN">Administrator</option></Select></Field>
            <div className="sm:col-span-2"><Button type="submit" variant="gradient" disabled={createUser.isPending}>Create user account</Button></div>
          </form>
        </section>
      </div>

      <section className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="font-display text-base font-semibold text-ink">User accounts</h2><span className="text-[11px] text-faint">{userRows.length} accounts</span></div>
        {users.isLoading ? <div className="mt-4 flex flex-col gap-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : userRows.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[38rem] text-left text-sm">
              <thead className="text-[10px] uppercase tracking-[0.15em] text-faint"><tr><th className="pb-2 font-medium">Account</th><th className="pb-2 font-medium">Role</th><th className="pb-2 font-medium">Status</th><th className="pb-2 text-right font-medium">Actions</th></tr></thead>
              <tbody>{userRows.map((entry) => <tr key={entry.id} className="border-t border-line/[0.10]">
                <td className="py-3"><p className="font-medium text-ink">{entry.name}</p><p className="text-xs text-faint">{entry.email}</p></td>
                <td className="py-3 text-xs text-muted">{entry.role === 'ADMIN' ? 'Admin' : 'User'}</td>
                <td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[10px] ${entry.active ? 'bg-success/[0.12] text-success' : 'bg-danger/[0.12] text-danger'}`}>{entry.active ? 'Active' : 'Suspended'}</span></td>
                <td className="py-3"><div className="flex justify-end gap-2">
                  <button type="button" onClick={() => resetPassword.mutate(entry.id)} className="rounded-full border border-line/[0.16] px-2.5 py-1.5 text-[11px] text-muted hover:text-ink">Reset password</button>
                  <button type="button" onClick={() => setUserActive.mutate({ id: entry.id, active: !entry.active })} className="rounded-full border border-line/[0.16] px-2.5 py-1.5 text-[11px] text-muted hover:text-ink">{entry.active ? 'Suspend' : 'Reactivate'}</button>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : <EmptyState icon={Users} title="No accounts found" description="New accounts will appear here." />}
      </section>

      <section className="glass rounded-3xl p-5">
        <div className="flex items-center gap-2"><Zap size={16} className="text-accent2" /><h2 className="font-display text-base font-semibold text-ink">Publish sprint template</h2></div>
        <p className="mt-1 text-xs text-muted">Templates become available to every user when they create a sprint.</p>
        <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={submitTemplate}>
          <Field label="Template title"><Input value={templateForm.title} onChange={(event) => setTemplateForm({ ...templateForm, title: event.target.value })} placeholder="e.g. Weekly study plan" /></Field>
          <Field label="Duration in days"><Input type="number" min="1" max="180" value={templateForm.durationDays} onChange={(event) => setTemplateForm({ ...templateForm, durationDays: event.target.value })} /></Field>
          <div className="md:col-span-2"><Field label="Description"><Input value={templateForm.description} onChange={(event) => setTemplateForm({ ...templateForm, description: event.target.value })} placeholder="What this sprint template is designed for" /></Field></div>
          <div className="md:col-span-2"><Field label="Default tasks (JSON array)" hint='Each task should contain a title and may include priority, subject and description.'><Textarea rows={5} value={templateForm.defaultTasks} onChange={(event) => setTemplateForm({ ...templateForm, defaultTasks: event.target.value })} /></Field></div>
          <div className="md:col-span-2"><Button type="submit" variant="gradient" disabled={publishTemplate.isPending}>Publish global template</Button></div>
        </form>
      </section>

      <section className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="font-display text-base font-semibold text-ink">Published templates</h2><span className="text-[11px] text-faint">{templateRows.length} templates</span></div>
        {templateRows.length ? <div className="mt-3 grid gap-2 md:grid-cols-2">{templateRows.map((template) => <div key={template.id} className="rounded-xl border border-line/[0.12] p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-ink">{template.title}</p><span className="text-[10px] text-faint">{template.durationDays} days</span></div><p className="mt-1 text-xs text-muted">{template.description || 'No description'}</p><p className="mt-2 text-[10px] text-faint">{template.defaultTasks?.length ?? 0} starter tasks</p></div>)}</div> : <p className="mt-3 text-xs text-muted">No sprint templates have been published.</p>}
      </section>

      <section className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="font-display text-base font-semibold text-ink">Global audit trail</h2><span className="text-[11px] text-faint">Latest 30 events</span></div>
        {overview.isLoading ? <Skeleton className="mt-4 h-28" /> : overviewData.audit?.length ? <div className="mt-3 flex flex-col gap-2">{overviewData.audit.map((event) => <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/[0.10] bg-line/[0.025] px-3 py-2"><div><p className="text-xs font-medium text-ink">{event.eventType.replaceAll('_', ' ').toLowerCase()}</p><p className="text-[11px] text-faint">{event.actorName || 'System'}{event.targetName ? ` → ${event.targetName}` : ''}{event.details ? ` · ${event.details}` : ''}</p></div><span className="text-[10px] text-faint">{event.createdAt}</span></div>)}</div> : <p className="mt-3 text-xs text-muted">No audit events have been recorded yet.</p>}
      </section>
    </div>
  )
}
