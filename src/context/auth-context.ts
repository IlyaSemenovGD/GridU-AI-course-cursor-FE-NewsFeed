import { createContext } from 'react'
import type { ApiUserPublic } from '../api/types'

export type AuthContextValue = {
  user: ApiUserPublic | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
