import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiClientError, resolveApiBase } from '../services/api'

describe('API client transport and error classification', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses relative URLs by default without requiring VITE_API_BASE_URL', async () => {
    expect(resolveApiBase()).toBe('')
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok', project: 'PrimeGuard', core: 'nodejs-bigint' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const health = await api.health()
    expect(health.status).toBe('ok')
    expect(fetchMock).toHaveBeenCalledWith('/api/health', expect.any(Object))
  })

  it('distinguishes network unavailability from validation and server errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api.check('17', 10)).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'network',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'n kamida 2 bo‘lishi kerak.' }), {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(api.check('1', 10)).rejects.toEqual(
      new ApiClientError('n kamida 2 bo‘lishi kerak.', 'validation', 422),
    )

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'Internal error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(api.check('17', 10)).rejects.toMatchObject({
      kind: 'server',
      status: 500,
    })
  })
})
