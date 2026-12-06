import { useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { api } from '@/lib/api'
import { setDatePreference } from '@/lib/utils'
import { useTheme } from './theme'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading')
  const [user, setUser] = useState(null)
  const { setTheme } = useTheme()
  const queryClient = useQueryClient()

  const adopt = useCallback(
    (nextUser) => {
      setUser(nextUser)
      setStatus('ready')
      if (nextUser?.preferences?.theme) setTheme(nextUser.preferences.theme)
    },
    [setTheme],
  )

  useEffect(() => {
    if (!user) return
    const preferences = user.preferences ?? {}
    setDatePreference(preferences.dateFormat)
    document.documentElement.dataset.density = preferences.density ?? 'comfortable'
    document.documentElement.dataset.motion = preferences.reduceMotion ? 'reduced' : 'full'
  }, [user])

  useEffect(() => {
    let cancelled = false
    api
      .get('/api/auth/me')
      .then((data) => {
        if (!cancelled) adopt(data.user)
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null)
          setStatus('ready')
        }
      })
    return () => {
      cancelled = true
    }
  }, [adopt])

  const signIn = useCallback(
    async (values) => {
      const data = await api.post('/api/auth/signin', values)
      queryClient.clear()
      adopt(data.user)
      return data.user
    },
    [adopt, queryClient],
  )

  const signUp = useCallback(
    async (values) => {
      const data = await api.post('/api/auth/signup', values)
      queryClient.clear()
      adopt(data.user)
      return data
    },
    [adopt, queryClient],
  )

  const signOut = useCallback(async () => {
    await api.post('/api/auth/signout')
    queryClient.clear()
    setUser(null)
    setStatus('ready')
  }, [queryClient])

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/api/auth/me')
      adopt(data.user)
      return data.user
    } catch {
      setUser(null)
      setStatus('ready')
      return null
    }
  }, [adopt])

  const update = useCallback(
    (nextUser) => {
      adopt(nextUser)
      queryClient.invalidateQueries()
    },
    [adopt, queryClient],
  )

  const value = useMemo(
    () => ({ user, status, loading: status === 'loading', signIn, signUp, signOut, refresh, update }),
    [user, status, signIn, signUp, signOut, refresh, update],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
