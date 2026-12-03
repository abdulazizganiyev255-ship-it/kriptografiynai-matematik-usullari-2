export const MAX_DIGITS = 2048
export const MIN_ROUNDS = 1
export const MAX_ROUNDS = 64
export const BENCHMARK_MIN_ROUNDS = 5
export const BENCHMARK_MAX_ROUNDS = 64
export const BENCHMARK_MIN_TRIALS = 3
export const BENCHMARK_MAX_TRIALS = 12
export const BENCHMARK_BIT_OPTIONS = [64, 128, 256, 512] as const
export const MAX_CARMICHAEL_N = 1_000_000n

export function normalizeIntegerInput(value: string): string {
  return value.trim().replace(/[\s_]/g, '')
}

export function validateIntegerString(value: string): string | null {
  const clean = normalizeIntegerInput(value)
  if (!clean) {
    return 'Natural son kiriting.'
  }
  if (!/^[0-9]+$/.test(clean)) {
    return 'Faqat natural sonning o‘nlik raqamlarini kiriting.'
  }
  if (clean.length > MAX_DIGITS) {
    return `Son uzunligi ${MAX_DIGITS} raqamdan oshmasin.`
  }
  if (BigInt(clean) < 2n) {
    return 'Son kamida 2 bo‘lishi kerak.'
  }
  return null
}

export function validateRoundCount(
  raw: number | string,
  min = MIN_ROUNDS,
  max = MAX_ROUNDS,
): string | null {
  const num = typeof raw === 'string' ? Number(raw) : raw
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return `Raundlar soni ${min} dan ${max} gacha butun son bo‘lishi kerak.`
  }
  if (num < min || num > max) {
    return `Raundlar soni ${min} dan ${max} gacha bo‘lishi kerak.`
  }
  return null
}

export function clampBenchmarkRounds(rounds: number): number {
  if (!Number.isFinite(rounds)) return 20
  return Math.max(BENCHMARK_MIN_ROUNDS, Math.min(BENCHMARK_MAX_ROUNDS, Math.round(rounds)))
}

export function validateCarmichaelInput(value: string): string | null {
  const baseErr = validateIntegerString(value)
  if (baseErr) return baseErr
  const clean = normalizeIntegerInput(value)
  const n = BigInt(clean)
  if (n < 5n || n % 2n === 0n || n > MAX_CARMICHAEL_N) {
    return 'Karmaykl tajribasi uchun 5 dan 1 000 000 gacha toq son kiriting.'
  }
  return null
}

export function inspectIntegerMetrics(value: string): {
  valid: boolean
  digitLength: number
  bitLength: number | null
  normalized: string
} {
  const clean = normalizeIntegerInput(value)
  if (!clean || !/^[0-9]+$/.test(clean) || clean.length > MAX_DIGITS) {
    return {
      valid: false,
      digitLength: clean.length,
      bitLength: null,
      normalized: clean,
    }
  }
  const n = BigInt(clean)
  return {
    valid: n >= 2n,
    digitLength: n.toString().length,
    bitLength: n === 0n ? 0 : n.toString(2).length,
    normalized: n.toString(),
  }
}
