import { fermatTest } from './fermat.js'
import { millerRabinTest } from './millerRabin.js'
import { type PrimalityResult } from './models.js'
import { solovayStrassenTest } from './solovayStrassen.js'

export const CARMICHAEL_NUMBERS: number[] = [
  561, 1105, 1729, 2465, 2821, 6601, 8911, 10585,
  15841, 29341, 41041, 825265,
]

export function factorizeDistinct(
  n: bigint,
  maxSteps = 1_000_000,
): [[number, number][], boolean] {
  if (typeof n !== 'bigint') {
    throw new TypeError("n butun son bo'lishi kerak")
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new RangeError("max_steps kamida 1 bo'lishi kerak")
  }
  if (n < 2n) return [[], true]

  let remaining = n
  const factors: [number, number][] = []
  let divisor = 2n
  let steps = 0

  while (divisor * divisor <= remaining && steps < maxSteps) {
    if (remaining % divisor === 0n) {
      let exponent = 0
      while (remaining % divisor === 0n) {
        remaining /= divisor
        exponent += 1
      }
      factors.push([Number(divisor), exponent])
    }
    divisor = divisor === 2n ? 3n : divisor + 2n
    steps += 1
  }

  if (remaining > 1n) {
    if (divisor * divisor > remaining) {
      factors.push([Number(remaining), 1])
    } else {
      return [factors, false]
    }
  }
  return [factors, true]
}

export interface KorseltResult {
  is_carmichael: boolean | null
  complete: boolean
  factors: number[]
  factor_powers: [number, number][]
  square_free?: boolean
  divisibility_ok?: boolean
  details: string[]
}

export function checkKorseltCriterion(n: bigint, maxSteps = 1_000_000): KorseltResult {
  if (typeof n !== 'bigint') {
    throw new TypeError("n butun son bo'lishi kerak")
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new RangeError("max_steps kamida 1 bo'lishi kerak")
  }
  if (n < 3n || n % 2n === 0n) {
    return {
      is_carmichael: false,
      complete: true,
      factors: [],
      factor_powers: [],
      details: ["n musbat toq murakkab son bo'lishi kerak"],
    }
  }

  const [factors, complete] = factorizeDistinct(n, maxSteps)
  const factorValues = factors.map(([p]) => p)
  if (!complete) {
    return {
      is_carmichael: null,
      complete: false,
      factors: factorValues,
      factor_powers: factors,
      details: ["Ko'paytuvchilarga ajratish chegarasiga yetildi; Korselt mezoni to'liq tekshirilmadi."],
    }
  }

  const isComposite = factors.length >= 2
  const squareFree = factors.every(([, power]) => power === 1)
  const squareFreeLabel = squareFree ? 'ha' : "yo'q"
  const details = [`Kvadratlardan xoli: ${squareFreeLabel}`]
  let divisibilityOk = true

  for (const [p] of factors) {
    const pBig = BigInt(p)
    const divides = (n - 1n) % (pBig - 1n) === 0n
    divisibilityOk = divisibilityOk && divides
    const divisionLabel = divides ? 'ha' : "yo'q"
    details.push(`${p}-1 = ${p - 1}; n-1 = ${n - 1n}; bo'linadi: ${divisionLabel}`)
  }

  const isCarmichael = isComposite && squareFree && divisibilityOk
  return {
    is_carmichael: isCarmichael,
    complete: true,
    factors: factorValues,
    factor_powers: factors,
    square_free: squareFree,
    divisibility_ok: divisibilityOk,
    details,
  }
}

export interface CarmichaelAnalysis {
  n: bigint
  fermat: PrimalityResult
  solovay_strassen: PrimalityResult
  miller_rabin: PrimalityResult
  fermat_fooled: boolean
  is_carmichael: boolean | null
  factors: number[]
  factor_powers: [number, number][]
  factorization_complete: boolean
  korselt_satisfied: boolean | null
  korselt_details: string[]
}

export function analyzeCarmichael(n: bigint, k = 20): CarmichaelAnalysis {
  const korselt = checkKorseltCriterion(n)
  const fermatRes = fermatTest(n, k, true, true)
  const ssRes = solovayStrassenTest(n, k, true, true)
  const mrRes = millerRabinTest(n, k, true, true)
  const fermatFooled = Boolean(korselt.is_carmichael === true && fermatRes.is_prime)
  return {
    n,
    fermat: fermatRes,
    solovay_strassen: ssRes,
    miller_rabin: mrRes,
    fermat_fooled: fermatFooled,
    is_carmichael: korselt.is_carmichael,
    factors: korselt.factors,
    factor_powers: korselt.factor_powers,
    factorization_complete: korselt.complete,
    korselt_satisfied: korselt.is_carmichael,
    korselt_details: korselt.details,
  }
}
