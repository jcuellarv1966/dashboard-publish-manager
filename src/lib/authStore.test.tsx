import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useAuthStore, EMPTY_AUTH } from './authStore'

describe('authStore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      status: {
        valid: false,
        open_id: null,
        scopes: [],
        scope_ok: false,
        expires_at: null,
        seconds_remaining: 0,
      },
      loading: false,
      error: null,
    })
  })

  it('inicializa con estado vacío', () => {
    const { status, loading, error } = useAuthStore.getState()
    expect(status.valid).toBe(false)
    expect(status.open_id).toBeNull()
    expect(status.scopes).toEqual([])
    expect(status.scope_ok).toBe(false)
    expect(loading).toBe(false)
    expect(error).toBeNull()
  })

  it('setState actualiza el estado correctamente', () => {
    useAuthStore.setState({
      status: {
        valid: true,
        open_id: 'open-123',
        scopes: ['video.publish'],
        scope_ok: true,
        expires_at: 9999999999,
        seconds_remaining: 3600,
      },
      loading: false,
      error: null,
    })

    const { status } = useAuthStore.getState()
    expect(status.valid).toBe(true)
    expect(status.open_id).toBe('open-123')
    expect(status.scopes).toContain('video.publish')
    expect(status.scope_ok).toBe(true)
  })

  it('EMPTY_AUTH tiene los valores por defecto correctos', () => {
    expect(EMPTY_AUTH.valid).toBe(false)
    expect(EMPTY_AUTH.open_id).toBeNull()
    expect(EMPTY_AUTH.scopes).toEqual([])
    expect(EMPTY_AUTH.scope_ok).toBe(false)
    expect(EMPTY_AUTH.expires_at).toBeNull()
    expect(EMPTY_AUTH.seconds_remaining).toBe(0)
  })
})
