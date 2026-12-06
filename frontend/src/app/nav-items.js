import {
  Archive,
  BarChart3,
  Bell,
  CalendarDays,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Settings,
  Rocket,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react'

export const PRIMARY_NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/app/projects', label: 'Projects', icon: FolderKanban },
  { to: '/app/sprints', label: 'Sprints', icon: Rocket },
  { to: '/app/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/app/focus', label: 'Focus', icon: Timer },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/agent', label: 'Agent', icon: Sparkles },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
]

export const ADMIN_NAV = [
  { to: '/app/admin', label: 'Admin', icon: ShieldCheck },
]

export const SECONDARY_NAV = [
  { to: '/app/archive', label: 'Archive', icon: Archive },
  { to: '/app/trash', label: 'Trash', icon: Trash2 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export const ALL_NAV = [...PRIMARY_NAV, ...ADMIN_NAV, ...SECONDARY_NAV]
