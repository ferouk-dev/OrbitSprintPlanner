import { CalendarDays, Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth'
import { useToast } from '@/context/toast'
import { useTasksQuery, useUpdateTask } from '@/hooks/queries'
import { CalendarView } from '../components/calendar-view'
import { PageHeader } from '../components/page-header'
import { TaskDialog } from '../components/task-dialog'
import { todayKey } from '@/lib/utils'

export default function CalendarPage() {
  const { user } = useAuth()
  const toast = useToast()
  const { data, isLoading } = useTasksQuery({ limit: 600 })
  const updateTask = useUpdateTask()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [defaults, setDefaults] = useState({})

  const tasks = data?.tasks ?? []

  const openCreate = (dueDate) => {
    setEditing(null)
    setDefaults({ dueDate })
    setDialogOpen(true)
  }

  const openEdit = (task) => {
    setEditing(task)
    setDefaults({})
    setDialogOpen(true)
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

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Calendar"
        title="See the shape of your week."
        description="Tasks are placed by due date. Drag any chip onto another day to reschedule it instantly."
        actions={
          <Button variant="gradient" onClick={() => openCreate(todayKey())}>
            <Plus size={16} aria-hidden />
            New task
          </Button>
        }
      />

      {isLoading ? (
        <div className="glass rounded-3xl p-5">
          <div className="shimmer-line h-64 rounded-2xl" />
        </div>
      ) : (
        <section className="glass rounded-3xl p-4 sm:p-5">
          <CalendarView
            tasks={tasks}
            initialDate={todayKey()}
            onOpenTask={openEdit}
            onCreateAt={openCreate}
            onReschedule={reschedule}
            weekStartsOn={user?.preferences?.weekStart ?? 1}
          />
        </section>
      )}

      <p className="inline-flex items-center gap-2 text-[11px] text-faint">
        <CalendarDays size={12} aria-hidden />
        Drag and drop only changes the due date. Completed tasks keep their completion timestamp.
      </p>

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
    </div>
  )
}
