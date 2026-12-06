import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import { useAuth } from '@/context/auth'

const LandingPage = lazy(() => import('@/pages/landing.jsx'))
const SignInPage = lazy(() => import('@/pages/auth/signin.jsx'))
const SignUpPage = lazy(() => import('@/pages/auth/signup.jsx'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/forgot-password.jsx'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/reset-password.jsx'))
const VerifyEmailPage = lazy(() => import('@/pages/auth/verify-email.jsx'))
const OnboardingPage = lazy(() => import('@/pages/onboarding.jsx'))
const NotFoundPage = lazy(() => import('@/pages/not-found.jsx'))

const AppShell = lazy(() => import('@/app/app-shell.jsx'))
const DashboardPage = lazy(() => import('@/app/pages/dashboard.jsx'))
const TasksPage = lazy(() => import('@/app/pages/tasks.jsx'))
const ProjectsPage = lazy(() => import('@/app/pages/projects.jsx'))
const ProjectDetailPage = lazy(() => import('@/app/pages/project-detail.jsx'))
const CalendarPage = lazy(() => import('@/app/pages/calendar.jsx'))
const FocusPage = lazy(() => import('@/app/pages/focus.jsx'))
const AnalyticsPage = lazy(() => import('@/app/pages/analytics.jsx'))
const AgentPage = lazy(() => import('@/app/pages/agent.jsx'))
const NotificationsPage = lazy(() => import('@/app/pages/notifications.jsx'))
const LifecyclePage = lazy(() => import('@/app/pages/lifecycle.jsx'))
const SettingsPage = lazy(() => import('@/app/pages/settings.jsx'))
const SprintsPage = lazy(() => import('@/app/pages/sprints.jsx'))
const AdminPage = lazy(() => import('@/app/pages/admin.jsx'))

function OrbitLoader({ label = 'Aligning your orbit' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-bg">
      <div className="relative h-16 w-16">
        <span className="absolute inset-0 rounded-full border border-line/[0.20]" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-accent2" />
        <span className="absolute inset-[0.7rem] rounded-full bg-[radial-gradient(circle_at_35%_30%,#E9D5FF,#7C3AED_60%,#2A1550)]" />
      </div>
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <OrbitLoader label="Restoring your session" />
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />
  if (!user.onboardedAt) return <Navigate to="/onboarding" replace />
  return children
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <OrbitLoader label="Checking administrator access" />
  if (!user) return <Navigate to="/signin" replace />
  if (user.role !== 'ADMIN' && !user.isAdmin) return <Navigate to="/app" replace />
  return children
}

function RequirePendingOnboarding({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <OrbitLoader label="Restoring your session" />
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />
  if (user.onboardedAt) return <Navigate to="/app" replace />
  return children
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <OrbitLoader label="Checking your session" />
  if (user) return <Navigate to={user.onboardedAt ? '/app' : '/onboarding'} replace />
  return children
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<OrbitLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/signin"
            element={
              <GuestOnly>
                <SignInPage />
              </GuestOnly>
            }
          />
          <Route
            path="/signup"
            element={
              <GuestOnly>
                <SignUpPage />
              </GuestOnly>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <GuestOnly>
                <ForgotPasswordPage />
              </GuestOnly>
            }
          />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route
            path="/onboarding"
            element={
              <RequirePendingOnboarding>
                <OnboardingPage />
              </RequirePendingOnboarding>
            }
          />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="sprints" element={<SprintsPage />} />
            <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
            <Route path="projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="focus" element={<FocusPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="agent" element={<AgentPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="archive" element={<LifecyclePage scope="archived" />} />
            <Route path="trash" element={<LifecyclePage scope="trash" />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  )
}
