import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_AUTH, useAuthStore } from './authStore'

const jsonResponse = (data: unknown, ok = true) =>
  ({ ok, status: ok ? 200 : 500, json: async () => data }) as Response

describe('authStore', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
    useAuthStore.setState({ status: EMPTY_AUTH, loading: false, error: null })
  })

  it('checkStatus guarda el estado del token devuelto por el backend', async () => {
    const status = {
      valid: true,
      open_id: 'open-1',
      scopes: ['video.publish'],
      scope_ok: true,
      expires_at: 9_999_999_999,
      seconds_remaining: 3600,
    }
    vi.mocked(fetch).mockResolvedValue(jsonResponse(status))

    const result = await useAuthStore.getState().checkStatus()

    expect(result).toEqual(status)
    expect(useAuthStore.getState().status.valid).toBe(true)
    expect(useAuthStore.getState().loading).toBe(false)
  })

  it('checkStatus deja estado vacío si falla el backend', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('sin backend'))

    const result = await useAuthStore.getState().checkStatus()

    expect(result).toEqual(EMPTY_AUTH)
    expect(useAuthStore.getState().error).toContain('No se pudo')
  })

  it('disconnect limpia el estado local y llama al logout', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ status: 'ok' }))
    useAuthStore.setState({ status: { ...EMPTY_AUTH, valid: true } })

    await useAuthStore.getState().disconnect()

    expect(fetch).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' })
    expect(useAuthStore.getState().status).toEqual(EMPTY_AUTH)
  })
})
