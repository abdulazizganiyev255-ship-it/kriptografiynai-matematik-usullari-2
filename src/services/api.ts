import type {
  AlgorithmName,
  AlgorithmResult,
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

const VALID_ALGORITHMS = new Set(['Fermat', 'Solovay-Strassen', 'Miller-Rabin'])
const VALID_CHECK_VERDICTS = new Set(['verified_prime', 'probably_prime', 'composite'])
const VALID_ALGO_VERDICTS = new Set(['Prime', 'Probably Prime', 'Composite'])
const VALID_STEP_STATUS = new Set(['pass', 'fail', 'info'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function invalidPayload(status: number, reason: string): never {
  throw new ApiClientError(`Server javobi kutilgan formatga mos kelmadi (${reason}).`, 'server', status)
}

function assertRoundLog(item: unknown, status: number): RoundLog {
  if (!isRecord(item)) invalidPayload(status, 'raund yozuvi')
  if (
    typeof item.round_idx !== 'number' ||
    !Number.isInteger(item.round_idx) ||
    typeof item.witness_a !== 'string' ||
    typeof item.expression !== 'string' ||
    typeof item.computed_value !== 'string' ||
    typeof item.passed !== 'boolean' ||
    typeof item.note !== 'string'
  ) {
    invalidPayload(status, 'raund maydonlari')
  }
  return item as unknown as RoundLog
}

function assertAlgorithmResult(item: unknown, status: number): AlgorithmResult {
  if (!isRecord(item)) invalidPayload(status, 'algoritm natijasi')
  if (
    typeof item.algorithm !== 'string' ||
    !VALID_ALGORITHMS.has(item.algorithm) ||
    typeof item.verdict !== 'string' ||
    !VALID_ALGO_VERDICTS.has(item.verdict) ||
    typeof item.is_prime !== 'boolean' ||
    typeof item.rounds_requested !== 'number' ||
    !Number.isFinite(item.rounds_requested) ||
    typeof item.rounds_run !== 'number' ||
    !Number.isFinite(item.rounds_run) ||
    typeof item.elapsed_ms !== 'number' ||
    !Number.isFinite(item.elapsed_ms) ||
    typeof item.error_bound !== 'string' ||
    typeof item.pre_filtered !== 'boolean' ||
    !Array.isArray(item.logs)
  ) {
    invalidPayload(status, 'algoritm sxemasi')
  }
  for (const entry of item.logs) {
    assertRoundLog(entry, status)
  }
  return item as unknown as AlgorithmResult
}

function assertHealthResponse(payload: unknown, status: number): HealthResponse {
  if (
    !isRecord(payload) ||
    typeof payload.status !== 'string' ||
    typeof payload.project !== 'string' ||
    typeof payload.core !== 'string'
  ) {
    invalidPayload(status, 'health')
  }
  return payload as unknown as HealthResponse
}

function assertCheckResponse(payload: unknown, status: number): CheckResponse {
  if (
    !isRecord(payload) ||
    typeof payload.n !== 'string' ||
    !/^[0-9]+$/.test(payload.n) ||
    typeof payload.bit_length !== 'number' ||
    !Number.isFinite(payload.bit_length) ||
    typeof payload.digit_length !== 'number' ||
    !Number.isFinite(payload.digit_length) ||
    typeof payload.k !== 'number' ||
    !Number.isFinite(payload.k) ||
    typeof payload.verdict !== 'string' ||
    !VALID_CHECK_VERDICTS.has(payload.verdict) ||
    typeof payload.explanation !== 'string' ||
    !Array.isArray(payload.algorithms) ||
    payload.algorithms.length === 0
  ) {
    invalidPayload(status, 'check')
  }
  for (const algo of payload.algorithms) {
    assertAlgorithmResult(algo, status)
  }
  return payload as unknown as CheckResponse
}

function assertTraceResponse(payload: unknown, status: number): TraceResponse {
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.steps) ||
    typeof payload.matches_log !== 'boolean' ||
    typeof payload.computed_pass !== 'boolean' ||
    typeof payload.truncated !== 'boolean'
  ) {
    invalidPayload(status, 'trace')
  }
  for (const step of payload.steps) {
    if (
      !isRecord(step) ||
      typeof step.title !== 'string' ||
      typeof step.formula !== 'string' ||
      typeof step.value !== 'string' ||
      typeof step.explanation !== 'string' ||
      typeof step.status !== 'string' ||
      !VALID_STEP_STATUS.has(step.status)
    ) {
      invalidPayload(status, 'trace qadami')
    }
  }
  return payload as unknown as TraceResponse
}

function assertCarmichaelResponse(payload: unknown, status: number): CarmichaelResponse {
  if (
    !isRecord(payload) ||
    typeof payload.n !== 'string' ||
    (payload.is_carmichael !== null && typeof payload.is_carmichael !== 'boolean') ||
    typeof payload.fermat_fooled !== 'boolean' ||
    typeof payload.factorization_complete !== 'boolean' ||
    !Array.isArray(payload.factors) ||
    !Array.isArray(payload.korselt_details) ||
    !Array.isArray(payload.algorithms)
  ) {
    invalidPayload(status, 'carmichael')
  }
  for (const algo of payload.algorithms) {
    assertAlgorithmResult(algo, status)
  }
  return payload as unknown as CarmichaelResponse
}

function assertBenchmarkResponse(payload: unknown, status: number): BenchmarkResponse {
  if (
    !isRecord(payload) ||
    !Array.isArray(payload.rows) ||
    !Array.isArray(payload.candidates) ||
    !Array.isArray(payload.trials_log) ||
    !isRecord(payload.config) ||
    !Array.isArray(payload.config.bit_sizes) ||
    typeof payload.config.k !== 'number' ||
    typeof payload.config.trials !== 'number'
  ) {
    invalidPayload(status, 'benchmark')
  }
  for (const row of payload.rows) {
    if (
      !isRecord(row) ||
      typeof row.Bit_Length !== 'number' ||
      typeof row.Algorithm !== 'string' ||
      !VALID_ALGORITHMS.has(row.Algorithm) ||
      typeof row.Median_Time_ms !== 'number' ||
      !Number.isFinite(row.Median_Time_ms)
    ) {
      invalidPayload(status, 'benchmark qatori')
    }
  }
  return payload as unknown as BenchmarkResponse
}

async function request<T>(
  path: string,
  validate: (payload: unknown, status: number) => T,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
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

  let rawText = ''
  let payload: unknown = null
  let jsonValid = false
  try {
    rawText = await response.text()
    payload = rawText ? JSON.parse(rawText) : null
    jsonValid = payload !== null
  } catch {
    jsonValid = false
  }

  if (!response.ok) {
    const detail =
      isRecord(payload) && typeof payload.detail === 'string' ? payload.detail : null
    const kind: ApiErrorKind = response.status >= 400 && response.status < 500 ? 'validation' : 'server'
    throw new ApiClientError(
      detail ?? 'Server so‘rovni bajara olmadi.',
      kind,
      response.status,
    )
  }

  if (!jsonValid) {
    invalidPayload(response.status, 'JSON emas')
  }

  return validate(payload, response.status)
}

export const api = {
  health: (signal?: AbortSignal) => request<HealthResponse>('/api/health', assertHealthResponse, undefined, signal),
  check: (n: string, k: number, signal?: AbortSignal) =>
    request<CheckResponse>('/api/check', assertCheckResponse, { n, k }, signal),
  trace: (n: string, algorithm: AlgorithmName, log: RoundLog, signal?: AbortSignal) =>
    request<TraceResponse>('/api/trace', assertTraceResponse, { n, algorithm, log }, signal),
  educationalTrace: (n: string, algorithm: AlgorithmName, witness_a: string, signal?: AbortSignal) =>
    request<TraceResponse>(
      '/api/trace',
      assertTraceResponse,
      { n, algorithm, educational: true, witness_a },
      signal,
    ),
  carmichael: (n: string, k: number, signal?: AbortSignal) =>
    request<CarmichaelResponse>('/api/carmichael', assertCarmichaelResponse, { n, k }, signal),
  benchmark: (bit_sizes: number[], k: number, trials: number, signal?: AbortSignal) =>
    request<BenchmarkResponse>(
      '/api/benchmark',
      assertBenchmarkResponse,
      { bit_sizes, k, trials },
      signal,
    ),
}
