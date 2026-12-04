import { performance } from 'node:perf_hooks'
import { millerRabinTest } from './millerRabin.js'
import { SMALL_PRIMES } from './numberTheory.js'
import { MAX_ROUNDS, randBits } from './witness.js'

export const MAX_GENERATOR_BITS = 4096
export const MAX_GENERATION_ATTEMPTS = 1_000_000

function validateRounds(k: number): void {
  if (!Number.isInteger(k) || k < 1 || k > MAX_ROUNDS) {
    throw new RangeError(`Miller–Rabin raundlari 1 dan ${MAX_ROUNDS} gacha butun son bo'lishi kerak`)
  }
}

export function generatePrime(
  bits: number,
  k = 40,
  maxAttempts = 1_000_000,
): [bigint, number, number] {
  if (!Number.isInteger(bits) || bits < 2) {
    throw new RangeError("Tub son yaratish uchun bits >= 2 butun son bo'lishi kerak")
  }
  if (bits > MAX_GENERATOR_BITS) {
    throw new RangeError(`bits qiymati ${MAX_GENERATOR_BITS} dan oshmasligi kerak`)
  }
  validateRounds(k)
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > MAX_GENERATION_ATTEMPTS) {
    throw new RangeError(`max_attempts 1 dan ${MAX_GENERATION_ATTEMPTS} gacha bo'lishi kerak`)
  }

  const started = performance.now()
  if (bits === 2) {
    return [3n, 1, Number((performance.now() - started).toFixed(3))]
  }

  const msb = 1n << BigInt(bits - 1)
  for (let attempts = 1; attempts <= maxAttempts; attempts++) {
    const candidate = randBits(bits) | msb | 1n

    let divisible = false
    for (const p of SMALL_PRIMES) {
      if (candidate === p) {
        return [candidate, attempts, Number((performance.now() - started).toFixed(3))]
      }
      if (candidate % p === 0n) {
        divisible = true
        break
      }
    }
    if (divisible) continue

    const result = millerRabinTest(candidate, k, true)
    if (result.is_prime) {
      return [candidate, attempts, Number((performance.now() - started).toFixed(3))]
    }
  }

  throw new Error(
    `${maxAttempts} urinishda ${bits}-bit ehtimoliy tub son topilmadi; limitni oshiring yoki qayta urinib ko'ring`,
  )
}
