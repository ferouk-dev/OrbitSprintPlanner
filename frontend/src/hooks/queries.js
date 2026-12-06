import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api, queryString } from '@/lib/api'

const INVALIDATED = ['tasks', 'projects', 'analytics', 'notifications', 'focus', 'search']

export function useWorkspaceInvalidate() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of INVALIDATED) queryClient.invalidateQueries({ queryKey: [key] })
  }
}

export function useTasksQuery(params = {}, options = {}) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: () => api.get(`/api/tasks${queryString(params)}`),
    ...options,
  })
}

export function useTaskQuery(taskId, options = {}) {
  return useQuery({
    queryKey: ['tasks', 'one', taskId],
    queryFn: () => api.get(`/api/tasks/${taskId}`),
    enabled: Boolean(taskId),
    ...options,
  })
}

export function useProjectsQuery(params = {}) {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: () => api.get(`/api/projects${queryString(params)}`),
  })
}

export function useProjectQuery(projectId) {
  return useQuery({
    queryKey: ['projects', 'one', projectId],
    queryFn: () => api.get(`/api/projects/${projectId}`),
    enabled: Boolean(projectId),
  })
}

export function useTaxonomyQuery() {
  return useQuery({
    queryKey: ['taxonomy'],
    queryFn: () => api.get('/api/taxonomy'),
    staleTime: 30_000,
  })
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/api/notifications'),
    staleTime: 20_000,
  })
}

export function useFocusQuery() {
  return useQuery({
    queryKey: ['focus'],
    queryFn: () => api.get('/api/focus'),
  })
}

export function useAnalyticsQuery(days = 7) {
  return useQuery({
    queryKey: ['analytics', days],
    queryFn: () => api.get(`/api/analytics?days=${days}`),
  })
}

export function useSearchQuery(query, options = {}) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => api.get(`/api/search${queryString({ q: query })}`),
    enabled: query.trim().length >= 2,
    ...options,
  })
}

export function useAgentStatusQuery() {
  return useQuery({
    queryKey: ['agent', 'status'],
    queryFn: () => api.get('/api/agent/status'),
    staleTime: 60_000,
  })
}

export function useAgentThreadsQuery() {
  return useQuery({
    queryKey: ['agent', 'threads'],
    queryFn: () => api.get('/api/agent/threads'),
  })
}

export function useAgentThreadQuery(threadId) {
  return useQuery({
    queryKey: ['agent', 'thread', threadId],
    queryFn: () => api.get(`/api/agent/threads/${threadId}`),
    enabled: Boolean(threadId),
  })
}

export function useCreateAgentThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/api/agent/threads'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent', 'threads'] })
    },
  })
}

export function useDeleteAgentThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (threadId) => api.delete(`/api/agent/threads/${threadId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent', 'threads'] })
    },
  })
}

export function useSendAgentMessage() {
  const queryClient = useQueryClient()
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: ({ threadId, content }) =>
      api.post('/api/agent/messages', { threadId: threadId ?? null, content }),
    onSuccess: (data) => {
      queryClient.setQueryData(['agent', 'thread', data.thread.id], data)
      queryClient.invalidateQueries({ queryKey: ['agent', 'threads'] })
      invalidate()
    },
  })
}

export function useCreateTask() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (input) => api.post('/api/tasks', input),
    onSuccess: invalidate,
  })
}

export function useUpdateTask() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: ({ id, ...input }) => api.patch(`/api/tasks/${id}`, input),
    onSuccess: invalidate,
  })
}

export function useCompleteTask() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: ({ id, completed = true }) =>
      api.post(`/api/tasks/${id}/complete`, { completed }),
    onSuccess: invalidate,
  })
}

export function useTaskAction(action) {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (id) => api.post(`/api/tasks/${id}/${action}`),
    onSuccess: invalidate,
  })
}

export function useDuplicateTask() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (id) => api.post(`/api/tasks/${id}/duplicate`),
    onSuccess: invalidate,
  })
}

export function useDeleteTask() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (id) => api.delete(`/api/tasks/${id}`),
    onSuccess: invalidate,
  })
}

export function usePermanentDeleteTask() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (id) => api.delete(`/api/tasks/${id}/permanent`),
    onSuccess: invalidate,
  })
}

export function useCreateProject() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (input) => api.post('/api/projects', input),
    onSuccess: invalidate,
  })
}

export function useUpdateProject() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: ({ id, ...input }) => api.patch(`/api/projects/${id}`, input),
    onSuccess: invalidate,
  })
}

export function useDeleteProject() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (id) => api.delete(`/api/projects/${id}`),
    onSuccess: invalidate,
  })
}

export function useCreateTag() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (name) => api.post('/api/taxonomy/tags', { name }),
    onSuccess: invalidate,
  })
}

export function useSaveFocusSession() {
  const invalidate = useWorkspaceInvalidate()
  return useMutation({
    mutationFn: (input) => api.post('/api/focus', input),
    onSuccess: invalidate,
  })
}

export function useNotificationAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ action, id }) => {
      if (action === 'read') return api.patch(`/api/notifications/${id}/read`)
      if (action === 'read-all') return api.post('/api/notifications/read-all')
      return api.delete(`/api/notifications/${id}`)
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['notifications'], data)
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
