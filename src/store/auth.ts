import { create } from 'zustand'
import type { User } from '../types'

interface AuthState {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  logout: () => void
  hasRole: (roles: string[]) => boolean
  isGlobalAdmin: () => boolean
  isAdminUp: () => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: localStorage.getItem('token'),
  user: (() => {
    try {
      const u = localStorage.getItem('user')
      return u ? JSON.parse(u) : null
    } catch {
      return null
    }
  })(),
  setAuth: (token, user) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(user))
    set({ token, user })
  },
  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ token: null, user: null })
  },
  hasRole: (roles: string[]) => {
    const role = get().user?.role ?? ''
    return roles.includes(role)
  },
  isGlobalAdmin: () => {
    const role = get().user?.role ?? ''
    return ['developer', 'superadmin'].includes(role)
  },
  isAdminUp: () => {
    const role = get().user?.role ?? ''
    return ['developer', 'superadmin', 'admin'].includes(role)
  },
}))
