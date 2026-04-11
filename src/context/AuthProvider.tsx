import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { getToken } from '../api/client'
import {
  getStoredUser,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
} from '../api/blog'
import type { ApiUserPublic } from '../api/types'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUserPublic | null>(() => getStoredUser())
  const [token, setTokenState] = useState<string | null>(() => getToken())

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin({ email, password })
    setTokenState(res.access_token)
    setUser(res.user)
  }, [])

  const register = useCallback(async (username: string, email: string, password: string) => {
    await apiRegister({ username, email, password })
    const res = await apiLogin({ email, password })
    setTokenState(res.access_token)
    setUser(res.user)
  }, [])

  const logout = useCallback(() => {
    apiLogout()
    setTokenState(null)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      token,
      login,
      register,
      logout,
    }),
    [user, token, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
