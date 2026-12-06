import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  MailCheck,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import { Logo } from '@/components/brand/logo'
import { Button, IconButton } from '@/components/ui/button'
import { Avatar, Badge, Skeleton } from '@/components/ui/display'
import { Dropdown, MenuItem } from '@/components/ui/overlay'
import { useAuth } from '@/context/auth'
import { useTheme } from '@/context/theme'
import { useToast } from '@/context/toast'
import { useNotificationAction, useNotificationsQuery } from '@/hooks/queries'
import { api } from '@/lib/api'
import { ALL_NAV, PRIMARY_NAV, ADMIN_NAV, SECONDARY_NAV } from './nav-items'
import { CommandPalette } from './command-palette'
import { TaskDialog } from './components/task-dialog'
import { cn } from '@/lib/utils'

const titleFromPath = (pathname) => {
  if (pathname.startsWith('/app/projects/')) return 'Project'
  const match = ALL_NAV.filter((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  ).sort((a, b) => b.to.length - a.to.length)[0]
  return match?.label ?? 'Workspace'
}

function SidebarLink({ item, collapsed }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
          collapsed && 'justify-center px-0',
          isActive ? 'text-ink' : 'text-muted hover:bg-line/[0.10] hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <motion.span
              layoutId="sidebar-active"
              className="absolute inset-0 rounded-xl border border-line/[0.25] bg-[linear-gradient(120deg,rgb(var(--accent)/0.26),rgb(var(--accent-3)/0.12))]"
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            />
          ) : null}
          <item.icon
            size={17}
            className={cn('relative shrink-0', isActive ? 'text-accent2' : 'text-current')}
            aria-hidden
          />
          {!collapsed ? <span className="relative truncate">{item.label}</span> : null}
        </>
      )}
    </NavLink>
  )
}

export default function AppShell() {
  const { user, signOut, refresh } = useAuth()
  const { theme, toggle } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [taskOpen, setTaskOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [resendPath, setResendPath] = useState(null)
  const [resending, setResending] = useState(false)

  const { data: notificationData, isLoading: notificationsLoading } = useNotificationsQuery()
  const notificationAction = useNotificationAction()

  const unread = notificationData?.unread ?? 0

  const openNewTask = useCallback(() => setTaskOpen(true), [])

  useEffect(() => {
    setMobileOpen(false)
    setNotifOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.title = `${titleFromPath(location.pathname)} — TaskFlow`
  }, [location.pathname])

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((current) => !current)
        return
      }

      if (!typing && !event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        openNewTask()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openNewTask])

  const resendVerification = async () => {
    setResending(true)
    try {
      const data = await api.post('/api/auth/resend-verification')
      if (data.alreadyVerified) {
        toast.info('Already verified', 'Your email is confirmed.')
        await refresh()
      } else if (data.devVerifyPath) {
        setResendPath(data.devVerifyPath)
        toast.info('Verification link ready', 'Email delivery is off locally, so the link is shown here.')
      } else {
        toast.success('Verification sent', 'Check your inbox for the new link.')
      }
    } catch (error) {
      toast.error('Could not resend', error.message)
    } finally {
      setResending(false)
    }
  }

  const nav = (
    <div className="flex h-full flex-col">
      <div className={cn('flex items-center gap-2 px-2', collapsed && 'justify-center px-0')}>
        <Link to="/app" className="rounded-lg" aria-label="TaskFlow workspace">
          <Logo size={30} showWord={!collapsed} />
        </Link>
      </div>

      <nav aria-label="Workspace" className="mt-6 flex flex-1 flex-col gap-1">
        {PRIMARY_NAV.map((item) => (
          <SidebarLink key={item.to} item={item} collapsed={collapsed} />
        ))}

        {user?.role === 'ADMIN' ? (
          <div className="mt-4 flex flex-col gap-1">
            {ADMIN_NAV.map((item) => (
              <SidebarLink key={item.to} item={item} collapsed={collapsed} />
            ))}
          </div>
        ) : null}

        <div className={cn('mt-5 mb-1 px-3 text-[10px] uppercase tracking-[0.22em] text-faint', collapsed && 'sr-only')}>
          Library
        </div>
        {SECONDARY_NAV.map((item) => (
          <SidebarLink key={item.to} item={item} collapsed={collapsed} />
        ))}
      </nav>

      <div className="mt-4 flex flex-col gap-3">
        <button
          type="button"
          onClick={openNewTask}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-xl border border-line/[0.20] bg-[linear-gradient(120deg,rgb(var(--accent)/0.24),rgb(var(--accent-3)/0.12))] px-3 py-2.5 text-sm font-medium text-ink transition hover:border-line/[0.35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]',
            collapsed && 'justify-center px-0',
          )}
          aria-label="Create a new task"
        >
          <Plus size={16} aria-hidden />
          {!collapsed ? <span>New task</span> : null}
        </button>

        <button
          type="button"
          onClick={() => setCollapsed((current) => !current)}
          className="hidden items-center justify-center gap-2 rounded-xl border border-line/[0.12] py-2 text-[11px] uppercase tracking-[0.16em] text-faint transition hover:border-line/[0.25] hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60] lg:flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={collapsed}
        >
          {collapsed ? <ChevronRight size={14} aria-hidden /> : <ChevronLeft size={14} aria-hidden />}
          {!collapsed ? 'Collapse' : null}
        </button>
      </div>
    </div>
  )

  return (
    <div className="relative min-h-screen bg-bg">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="halo -left-32 top-0 h-96 w-96 bg-accent/[0.20]" />
        <div className="halo right-[-10rem] top-1/3 h-[28rem] w-[28rem] bg-magenta/[0.12]" />
        <div className="absolute inset-0 noise" />
      </div>

      <div className="relative flex min-h-screen">
        <aside
          className={cn(
            'sticky top-0 hidden h-screen shrink-0 border-r border-line/[0.10] bg-bg/50 px-3 py-4 backdrop-blur-xl transition-[width] duration-300 lg:block',
            collapsed ? 'w-[4.75rem]' : 'w-[15.5rem]',
          )}
        >
          {nav}
        </aside>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 lg:hidden"
            >
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="absolute inset-0 bg-[#05030C]/70 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: -24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -24, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="glass relative flex h-full w-[17rem] flex-col px-3 py-4"
                aria-label="Workspace navigation"
              >
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="absolute right-3 top-4 rounded-full p-2 text-muted hover:text-ink"
                >
                  <X size={16} aria-hidden />
                </button>
                {nav}
              </motion.aside>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-line/[0.10] bg-bg/65 px-3 py-2.5 backdrop-blur-xl sm:px-5">
            <div className="flex items-center gap-2">
              <IconButton
                label={mobileOpen ? 'Close navigation' : 'Open navigation'}
                onClick={() => setMobileOpen((current) => !current)}
                className="lg:hidden"
              >
                <Menu size={18} aria-hidden />
              </IconButton>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden h-10 flex-1 items-center gap-2.5 rounded-full border border-line/[0.14] bg-line/[0.05] px-4 text-left text-sm text-faint transition hover:border-line/[0.25] hover:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60] sm:flex sm:max-w-md"
                aria-label="Search tasks and projects"
              >
                <Search size={15} aria-hidden />
                Search tasks, projects…
                <span className="ml-auto inline-flex items-center gap-0.5 rounded-md border border-line/[0.20] px-1.5 py-0.5 text-[10px] text-faint">
                  ⌘K
                </span>
              </button>

              <IconButton label="Search" onClick={() => setPaletteOpen(true)} className="sm:hidden">
                <Search size={18} aria-hidden />
              </IconButton>

              <div className="ml-auto flex items-center gap-1">
                <Button
                  size="sm"
                  variant="gradient"
                  onClick={openNewTask}
                  className="hidden sm:inline-flex"
                >
                  <Plus size={15} aria-hidden />
                  New task
                </Button>

                <div className="relative">
                  <IconButton
                    label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
                    onClick={() => setNotifOpen((current) => !current)}
                    aria-expanded={notifOpen}
                  >
                    <Bell size={18} aria-hidden />
                    {unread ? (
                      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-magenta shadow-[0_0_10px_2px_rgb(244,114,182/0.7)]" />
                    ) : null}
                  </IconButton>

                  <Dropdown open={notifOpen} onClose={() => setNotifOpen(false)} className="w-[21rem]">
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-faint">
                        Notifications
                      </p>
                      {unread ? (
                        <button
                          type="button"
                          onClick={() => notificationAction.mutate({ action: 'read-all' })}
                          className="text-[11px] text-accent2 hover:text-ink"
                        >
                          Mark all read
                        </button>
                      ) : null}
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                      {notificationsLoading ? (
                        <div className="flex flex-col gap-2 p-2">
                          <Skeleton className="h-12" />
                          <Skeleton className="h-12" />
                        </div>
                      ) : notificationData?.notifications?.length ? (
                        notificationData.notifications.slice(0, 6).map((notification) => (
                          <div
                            key={notification.id}
                            className="group flex items-start gap-2.5 rounded-xl px-2 py-2 transition hover:bg-line/[0.10]"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                notificationAction.mutate({ action: 'read', id: notification.id })
                              }
                              className="min-w-0 flex-1 text-left"
                            >
                              <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                                {notification.readAt ? null : (
                                  <span className="h-1.5 w-1.5 rounded-full bg-accent2" aria-hidden />
                                )}
                                {notification.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                                {notification.body}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                notificationAction.mutate({ action: 'remove', id: notification.id })
                              }
                              aria-label="Dismiss notification"
                              className="rounded-full p-1 text-faint opacity-0 transition hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
                            >
                              <X size={12} aria-hidden />
                            </button>
                          </div>
                        ))
                      ) : (
                        <p className="px-3 py-8 text-center text-xs text-muted">
                          Nothing needs you right now.
                        </p>
                      )}
                    </div>

                    <Link
                      to="/app/notifications"
                      className="mt-1 block rounded-xl px-2 py-2 text-center text-[11px] uppercase tracking-[0.16em] text-faint transition hover:bg-line/[0.10] hover:text-ink"
                    >
                      Open notification centre
                    </Link>
                  </Dropdown>
                </div>

                <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
                  {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
                </IconButton>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileOpen((current) => !current)}
                    aria-label="Account menu"
                    aria-expanded={profileOpen}
                    className="ml-0.5 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent2/[0.60]"
                  >
                    <Avatar name={user?.name} size={34} />
                  </button>

                  <Dropdown open={profileOpen} onClose={() => setProfileOpen(false)} className="w-64">
                    <div className="flex items-center gap-2.5 px-2 py-2">
                      <Avatar name={user?.name} size={36} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
                        <p className="truncate text-xs text-faint">{user?.email}</p>
                      </div>
                    </div>
                    {user?.emailVerified ? null : (
                      <MenuItem onClick={() => navigate('/verify-email')}>
                        <MailCheck size={15} aria-hidden />
                        Verify your email
                      </MenuItem>
                    )}
                    <MenuItem onClick={() => navigate('/app/settings')}>
                      <Settings size={15} aria-hidden />
                      Settings
                    </MenuItem>
                    <MenuItem
                      onClick={async () => {
                        await signOut()
                        navigate('/')
                      }}
                    >
                      <LogOut size={15} aria-hidden />
                      Sign out
                    </MenuItem>
                  </Dropdown>
                </div>
              </div>
            </div>

            {user && !user.emailVerified ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-warning/[0.25] bg-warning/[0.10] px-3 py-2">
                <MailCheck size={14} className="text-warning" aria-hidden />
                <p className="min-w-0 flex-1 text-xs leading-relaxed text-ink">
                  Confirm your email to activate reminders and account recovery.
                </p>
                {resendPath ? (
                  <Link to={resendPath} className="text-xs font-medium text-accent2 hover:text-ink">
                    Open verification link
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={resendVerification}
                  disabled={resending}
                  className="rounded-full border border-warning/[0.30] px-3 py-1 text-[11px] font-medium text-warning transition hover:bg-warning/[0.15] disabled:opacity-60"
                >
                  {resending ? 'Sending…' : 'Resend link'}
                </button>
              </div>
            ) : null}
          </header>

          <main className="mx-auto w-full max-w-[1400px] flex-1 px-3 py-6 sm:px-6 sm:py-8">
            <Outlet />
          </main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNewTask={() => {
          setPaletteOpen(false)
          openNewTask()
        }}
      />

      <TaskDialog open={taskOpen} onClose={() => setTaskOpen(false)} task={null} />
    </div>
  )
}
