import { AnimatePresence } from 'framer-motion'
import { Archive, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/display'
import { ConfirmDialog } from '@/components/ui/overlay'
import { useToast } from '@/context/toast'
import {
  useDeleteTask,
  usePermanentDeleteTask,
  useTaskAction,
  useTasksQuery,
} from '@/hooks/queries'
import { PageHeader } from '../components/page-header'
import { TaskRow } from '../components/task-row'
import { pluralize } from '@/lib/utils'

export default function LifecyclePage({ scope = 'trash' }) {
  const toast = useToast()
  const trash = scope === 'trash'

  const { data, isLoading } = useTasksQuery({ scope: trash ? 'trash' : 'archived', limit: 300 })
  const restore = useTaskAction('restore')
  const unarchive = useTaskAction('unarchive')
  const removeSoft = useDeleteTask()
  const removePermanent = usePermanentDeleteTask()

  const [pendingDelete, setPendingDelete] = useState(null)

  const tasks = data?.tasks ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={trash ? 'Trash' : 'Archive'}
        title={trash ? 'Nothing is lost until you say so.' : 'Out of sight, still in reach.'}
        description={
          trash
            ? 'Deleted tasks wait here. Restore them, or delete forever when you are certain.'
            : 'Archived tasks leave your active views but keep their history, tags and subtasks.'
        }
        actions={
          <Link to="/app/tasks">
            <Button variant="glass">
              <Archive size={15} aria-hidden />
              Back to tasks
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : tasks.length ? (
        <>
          <p className="text-xs text-faint">{pluralize(tasks.length, 'task')} in {trash ? 'trash' : 'the archive'}</p>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  scope={trash ? 'trash' : 'archived'}
                  onToggle={() => {}}
                  onEdit={() => {}}
                  onRestore={(entry) => {
                    if (trash) {
                      restore.mutate(entry.id, {
                        onSuccess: () => toast.success('Task restored', entry.title),
                        onError: (error) => toast.error('Could not restore', error.message),
                      })
                    } else {
                      unarchive.mutate(entry.id, {
                        onSuccess: () => toast.success('Task unarchived', entry.title),
                        onError: (error) => toast.error('Could not unarchive', error.message),
                      })
                    }
                  }}
                  onArchive={(entry, mode) => {
                    if (mode === 'delete') {
                      removeSoft.mutate(entry.id, {
                        onSuccess: () => toast.info('Moved to trash', entry.title),
                      })
                      return
                    }
                    if (trash) {
                      restore.mutate(entry.id, { onSuccess: () => toast.success('Task restored') })
                    } else {
                      unarchive.mutate(entry.id, { onSuccess: () => toast.success('Task unarchived') })
                    }
                  }}
                  onDeletePermanently={(entry) => setPendingDelete(entry)}
                />
              ))}
            </AnimatePresence>
          </ul>
        </>
      ) : (
        <EmptyState
          icon={trash ? Trash2 : RotateCcw}
          title={trash ? 'Trash is empty' : 'Nothing archived'}
          description={
            trash
              ? 'Deleted tasks land here so a mistaken delete stays recoverable.'
              : 'Archive a task from its menu and it will wait here without cluttering your day.'
          }
          action={
            <Link to="/app/tasks">
              <Button variant="gradient">Go to tasks</Button>
            </Link>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this task forever?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” and its subtasks will be removed permanently.`
            : undefined
        }
        confirmLabel="Delete forever"
        busy={removePermanent.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return
          removePermanent.mutate(pendingDelete.id, {
            onSuccess: () => {
              toast.info('Deleted permanently', pendingDelete.title)
              setPendingDelete(null)
            },
            onError: (error) => toast.error('Could not delete', error.message),
          })
        }}
      />
    </div>
  )
}
