import { create } from 'zustand'
import { api, setToken, getToken } from '../lib/api'

export interface BillingInfo {
  isPaid: boolean
  creditsRemaining: number
  subscriptionStatus: string
  currentPeriodEnd: string | null
}

export interface User {
  id: string
  email: string
  fullName: string
  billing: BillingInfo
}

interface AuthResponse {
  token: string
  user: User
}

interface AuthState {
  user: User | null
  loading: boolean
  initialized: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, fullName: string) => Promise<void>
  logout: () => void
  loadMe: () => Promise<void>
  refreshMe: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    const res = await api.post<AuthResponse>('/api/v1/auth/login', { email, password })
    setToken(res.token)
    set({ user: res.user })
  },

  register: async (email, password, fullName) => {
    const res = await api.post<AuthResponse>('/api/v1/auth/register', { email, password, fullName })
    setToken(res.token)
    set({ user: res.user })
  },

  logout: () => {
    setToken(null)
    set({ user: null })
  },

  loadMe: async () => {
    if (!getToken()) {
      set({ initialized: true })
      return
    }
    set({ loading: true })
    try {
      const user = await api.get<User>('/api/v1/auth/me')
      set({ user })
    } catch {
      setToken(null)
      set({ user: null })
    } finally {
      set({ loading: false, initialized: true })
    }
  },

  // Re-fetch the current user (e.g. after a payment) to pick up updated billing/credits.
  refreshMe: async () => {
    if (!getToken()) return
    try {
      const user = await api.get<User>('/api/v1/auth/me')
      set({ user })
    } catch {
      /* keep existing state on transient failure */
    }
  },
}))
