import { motion } from 'framer-motion'
import {
  Archive,
  CalendarClock,
  FolderKanban,
  Orbit,
  Plus,
  Rocket,
  Sparkles,
  Target,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Badge, EmptyState, ProgressRing, Segmented, Skeleton } from '@/components/ui/display'
import { PageHeader } from '../components/page-header'
import { ProjectDialog } from '../components/project-dialog'
import { useAuth } from '@/context/auth'
import { useProjectsQuery } from '@/hooks/queries'
import { cn, formatDay, relativeDay } from '@/lib/utils'

const ICON_MAP = {
  orbit: Orbit,
  rocket: Rocket,
  target: Target,
  layers: FolderKanban,
  sparkles: Sparkles,
  kanban: FolderKanban,
  globe: Orbit,
  zap: Sparkles,
}

export default function ProjectsPage() {
  const { user } = useAuth()
  const [filter, setFilter] = useState('active')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const { data, isLoading } = useProjectsQuery({ includeArchived: filter !== 'active' })
  const projects = (data?.projects ?? []).filter((project) =>
    filter === 'archived' ? project.status === 'archived' : true,
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Projects"
        title="Work with gravity."
        description={
          user?.preferences?.goals?.length
            ? `Your goals: ${user.preferences.goals.join(' · ')}`
            : 'Group tasks, set a deadline and watch completion measured from real work.'
        }
        actions={
          <>
            <Segmented
              size="sm"
              label="Project filter"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'archived', label: 'Archived' },
                { value: 'all', label: 'All' },
              ]}
              value={filter}
              onChange={setFilter}
            />
            <Button
              variant="gradient"
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus size={16} aria-hidden />
              New project
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : projects.length ? (
        <motion.div layout className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => {
            const Icon = ICON_MAP[project.icon] ?? Orbit
            return (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.04 }}
                className="glass lift flex flex-col rounded-3xl p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line/[0.20] bg-line/[0.08] text-accent2">
                    <Icon size={19} aria-hidden />
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(project)
                      setDialogOpen(true)
                    }}
                    className="rounded-full border border-line/[0.16] px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-faint transition hover:border-line/[0.35] hover:text-ink"
                  >
                    Edit
                  </button>
                </div>

                <Link to={`/app/projects/${project.id}`} className="mt-4 block">
                  <h2 className="truncate font-display text-base font-semibold tracking-tight text-ink">
                    {project.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 min-h-[2.4em] text-xs leading-relaxed text-muted">
                    {project.description || 'No description yet.'}
                  </p>
                </Link>

                <div className="mt-4 flex items-center gap-4">
                  <ProgressRing value={project.progress / 100} size={52} thickness={5} />
                  <div className="min-w-0 flex-1 text-xs text-muted">
                    <p>
                      {project.doneCount}/{project.taskCount} tasks complete
                    </p>
                    {project.deadline ? (
                      <p
                        className={cn(
                          'mt-1 inline-flex items-center gap-1.5',
                          project.deadline < new Date().toISOString().slice(0, 10) && project.progress < 100
                            ? 'text-danger'
                            : 'text-faint',
                        )}
                      >
                        <CalendarClock size={11} aria-hidden />
                        {relativeDay(project.deadline)}
                      </p>
                    ) : (
                      <p className="mt-1 text-faint">No deadline</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line/[0.10] pt-3">
                  {project.status === 'archived' ? (
                    <Badge tone="neutral">
                      <Archive size={10} aria-hidden />
                      Archived
                    </Badge>
                  ) : (
                    <Badge tone="violet">{formatDay(new Date(), { year: 'numeric' })}</Badge>
                  )}
                  {project.overdueCount ? (
                    <Badge tone="rose">
                      <TriangleAlert size={10} aria-hidden />
                      {project.overdueCount} overdue
                    </Badge>
                  ) : null}
                  <Link
                    to={`/app/projects/${project.id}`}
                    className="ml-auto text-[11px] font-medium text-accent2 transition hover:text-ink"
                  >
                    Open
                  </Link>
                </div>
              </motion.article>
            )
          })}
        </motion.div>
      ) : (
        <EmptyState
          icon={FolderKanban}
          title={filter === 'archived' ? 'No archived projects' : 'No projects yet'}
          description={
            filter === 'archived'
              ? 'Archived projects stay here, ready to be revived.'
              : 'Create a project, give it a colour and a deadline, and assign tasks to it.'
          }
          action={
            <Button
              variant="gradient"
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus size={15} aria-hidden />
              Create a project
            </Button>
          }
        />
      )}

      <ProjectDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false)
          setEditing(null)
        }}
        project={editing}
      />
    </div>
  )
}
