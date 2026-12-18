import { create } from 'zustand'

export interface AuthStatus {
  valid: boolean
  open_id: string | null
  scopes: string[]
  scope_ok: boolean
  expires_at: number | null
  seconds_remaining: number
}

export const EMPTY_AUTH: AuthStatus = {
  valid: false,
  open_id: null,
  scopes: [],
  scope_ok: false,
  expires_at: null,
  seconds_remaining: 0,
}

interface AuthState {
  status: AuthStatus
  loading: boolean
  error: string | null
  checkStatus: () => Promise<AuthStatus>
  connect: () => Promise<void>
  disconnect: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  status: EMPTY_AUTH,
  loading: false,
  error: null,

  checkStatus: async () => {
    set({ loading: true, error: null })
    try {
      const response = await fetch('/api/auth/status')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const status = (await response.json()) as AuthStatus
      set({ status, loading: false })
      return status
    } catch {
      set({
        status: EMPTY_AUTH,
        loading: false,
        error: 'No se pudo consultar el estado de TikTok',
      })
      return EMPTY_AUTH
    }
  },

  connect: async () => {
    set({ error: null })
    try {
      const response = await fetch('/api/auth/url')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const { url } = (await response.json()) as { url: string }
      window.location.href = url
    } catch {
      set({ error: 'No se pudo iniciar la autorización con TikTok' })
    }
  },

  disconnect: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      set({ status: EMPTY_AUTH, error: null })
    }
  },
}))
