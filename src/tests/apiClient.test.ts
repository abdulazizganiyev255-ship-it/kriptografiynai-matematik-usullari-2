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

  it('rejects HTTP 200 HTML, malformed JSON, and incompatible payload schemas', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('<!doctype html><html><body>Index</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }),
      ),
    )
    await expect(api.check('17', 10)).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'server',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('{invalid json', {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(api.health()).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'server',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ n: '17', verdict: 'unknown_verdict', algorithms: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(api.check('17', 10)).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'server',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ rows: [], config: { bit_sizes: [64], k: 5, trials: 3 } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )
    await expect(api.benchmark([64], 5, 3)).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'server',
    })
  })

  it('supports educationalTrace requests and propagates AbortError cleanly', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          steps: [
            {
              title: 'Tanlangan tasodifiy asos',
              formula: '2 \\leq a \\leq n - 2',
              value: 'a = 5',
              explanation: 'test',
              status: 'info',
            },
          ],
          matches_log: true,
          computed_pass: false,
          truncated: false,
          educational: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    const trace = await api.educationalTrace('561', 'Miller-Rabin', '5')
    expect(trace.educational).toBe(true)
    expect(trace.steps).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/trace',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          n: '561',
          algorithm: 'Miller-Rabin',
          educational: true,
          witness_a: '5',
        }),
      }),
    )

    const controller = new AbortController()
    controller.abort()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new DOMException('The operation was aborted', 'AbortError')),
    )
    await expect(api.check('17', 10, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    })
  })
})
