import { motion } from 'framer-motion'
import { Archive, CalendarClock, FolderKanban, MoreHorizontal, Pencil, Repeat, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { IconButton } from '@/components/ui/button'
import { Badge, Checkbox } from '@/components/ui/display'
import { Dropdown, MenuItem } from '@/components/ui/overlay'
import { cn, isOverdue, priorityMeta, relativeDay, todayKey } from '@/lib/utils'

export function TaskRow({
  task,
  onToggle,
  onEdit,
  onArchive,
  onRestore,
  onDeletePermanently,
  onDuplicate,
  scope = 'active',
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const overdue = isOverdue(task)
  const done = task.status === 'done'

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22 }}
      data-row
      className={cn(
        'group relative flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition duration-200',
        done
          ? 'border-line/[0.08] bg-line/[0.02]'
          : 'border-line/[0.12] bg-line/[0.04] hover:border-line/[0.24] hover:bg-line/[0.07]',
      )}
    >
      {scope === 'archived' || scope === 'trash' ? null : (
        <Checkbox
          checked={done}
          onChange={() => onToggle(task)}
          label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        />
      )}

      <button
        type="button"
        onClick={() => onEdit(task)}
        className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60] rounded-lg"
      >
        <span
          className={cn(
            'block truncate text-sm font-medium',
            done ? 'text-faint line-through' : 'text-ink',
          )}
        >
          {task.title}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
          {task.project ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: task.project.color?.startsWith('#') ? task.project.color : undefined }}
                aria-hidden
              />
              <FolderKanban size={11} aria-hidden />
              <span className="truncate">{task.project.name}</span>
            </span>
          ) : null}
          {task.dueDate ? (
            <span
              className={cn(
                'inline-flex items-center gap-1',
                overdue ? 'text-danger' : task.dueDate === todayKey() ? 'text-accent2' : 'text-faint',
              )}
            >
              <CalendarClock size={11} aria-hidden />
              {overdue ? 'Overdue · ' : ''}
              {relativeDay(task.dueDate)}
              {task.dueTime ? ` · ${task.dueTime}` : ''}
            </span>
          ) : null}
          {task.recurrence && task.recurrence !== 'none' ? (
            <span className="inline-flex items-center gap-1">
              <Repeat size={11} aria-hidden />
              Repeats
            </span>
          ) : null}
          {task.subtasks?.total ? (
            <span>
              {task.subtasks.done}/{task.subtasks.total} subtasks
            </span>
          ) : null}
          {task.tags?.length ? (
            <span className="inline-flex items-center gap-1">
              {task.tags.slice(0, 2).map((tag) => (
                <span key={tag.id} className="rounded-full border border-line/[0.16] px-1.5 py-0.5">
                  {tag.name}
                </span>
              ))}
              {task.tags.length > 2 ? `+${task.tags.length - 2}` : null}
            </span>
          ) : null}
        </span>
      </button>

      <span className="hidden shrink-0 sm:block">
        <Badge tone={priorityMeta(task.priority).tone}>{priorityMeta(task.priority).label}</Badge>
      </span>

      <div className="relative shrink-0">
        <IconButton
          label="Task actions"
          size="sm"
          onClick={() => setMenuOpen((current) => !current)}
          aria-expanded={menuOpen}
        >
          <MoreHorizontal size={16} aria-hidden />
        </IconButton>
        <Dropdown open={menuOpen} onClose={() => setMenuOpen(false)}>
          {scope === 'trash' ? (
            <>
              <MenuItem
                icon={RotateCcw}
                onClick={() => {
                  setMenuOpen(false)
                  onRestore(task)
                }}
              >
                Restore task
              </MenuItem>
              <MenuItem
                icon={Trash2}
                className="text-danger hover:bg-danger/[0.10] hover:text-danger"
                onClick={() => {
                  setMenuOpen(false)
                  onDeletePermanently(task)
                }}
              >
                Delete forever
              </MenuItem>
            </>
          ) : (
            <>
              <MenuItem
                icon={Pencil}
                onClick={() => {
                  setMenuOpen(false)
                  onEdit(task)
                }}
              >
                Edit task
              </MenuItem>
              {onDuplicate ? (
                <MenuItem
                  icon={Repeat}
                  onClick={() => {
                    setMenuOpen(false)
                    onDuplicate(task)
                  }}
                >
                  Duplicate
                </MenuItem>
              ) : null}
              {scope === 'archived' ? (
                <MenuItem
                  icon={RotateCcw}
                  onClick={() => {
                    setMenuOpen(false)
                    onArchive(task)
                  }}
                >
                  Unarchive
                </MenuItem>
              ) : (
                <MenuItem
                  icon={Archive}
                  onClick={() => {
                    setMenuOpen(false)
                    onArchive(task)
                  }}
                >
                  Archive
                </MenuItem>
              )}
              <MenuItem
                icon={Trash2}
                className="text-danger hover:bg-danger/[0.10] hover:text-danger"
                onClick={() => {
                  setMenuOpen(false)
                  onArchive(task, 'delete')
                }}
              >
                Move to trash
              </MenuItem>
            </>
          )}
        </Dropdown>
      </div>
    </motion.li>
  )
}
