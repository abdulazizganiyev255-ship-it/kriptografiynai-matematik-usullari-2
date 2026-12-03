import type {
  AlgorithmName,
  BenchmarkResponse,
  CarmichaelResponse,
  CheckResponse,
  HealthResponse,
  RoundLog,
  TraceResponse,
} from '../domain/contracts'

export type ApiErrorKind = 'network' | 'validation' | 'server'

export class ApiClientError extends Error {
  kind: ApiErrorKind
  status?: number

  constructor(message: string, kind: ApiErrorKind, status?: number) {
    super(message)
    this.name = 'ApiClientError'
    this.kind = kind
    this.status = status
  }
}

export function resolveApiBase(): string {
  const configured = import.meta.env.VITE_API_BASE_URL
  return typeof configured === 'string' ? configured.replace(/\/$/, '') : ''
}

async function request<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const base = resolveApiBase()
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiClientError(
      'API serveri bilan aloqa o‘rnatilmadi. Server faolligini tekshiring.',
      'network',
    )
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null
    const kind: ApiErrorKind = response.status >= 400 && response.status < 500 ? 'validation' : 'server'
    throw new ApiClientError(
      typeof detail === 'string' ? detail : 'Server so‘rovni bajara olmadi.',
      kind,
      response.status,
    )
  }

  return payload as T
}

export const api = {
  health: (signal?: AbortSignal) => request<HealthResponse>('/api/health', undefined, signal),
  check: (n: string, k: number, signal?: AbortSignal) =>
    request<CheckResponse>('/api/check', { n, k }, signal),
  trace: (n: string, algorithm: AlgorithmName, log: RoundLog, signal?: AbortSignal) =>
    request<TraceResponse>('/api/trace', { n, algorithm, log }, signal),
  carmichael: (n: string, k: number, signal?: AbortSignal) =>
    request<CarmichaelResponse>('/api/carmichael', { n, k }, signal),
  benchmark: (bit_sizes: number[], k: number, trials: number, signal?: AbortSignal) =>
    request<BenchmarkResponse>('/api/benchmark', { bit_sizes, k, trials }, signal),
}
