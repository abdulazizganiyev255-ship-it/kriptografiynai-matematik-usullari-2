import { performance } from 'node:perf_hooks'
import { type PrimalityResult, type RoundLog } from './models.js'
import { bitLength, gcd, inspectSmallPrimes, modPow } from './numberTheory.js'
import { drawWitness, validateInputs } from './witness.js'

function roundMs(started: number): number {
  return Number((performance.now() - started).toFixed(4))
}

export function millerRabinTest(
  n: bigint,
  k = 20,
  skipPrefilter = false,
  coprimeOnly = false,
): PrimalityResult {
  validateInputs(n, k)
  const t0 = performance.now()
  const bits = n > 0n ? bitLength(n) : 0

  if (!skipPrefilter) {
    const pre = inspectSmallPrimes(n)
    if (pre.isPrime === true) {
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: true,
        verdict: 'Prime',
        rounds_requested: k,
        rounds_run: 0,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: true,
        prefilter_detail: pre.detail,
        prefilter_factor: null,
        logs: [],
      }
    }
    if (pre.isPrime === false) {
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: false,
        verdict: 'Composite',
        rounds_requested: k,
        rounds_run: 0,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: true,
        prefilter_detail: pre.detail,
        prefilter_factor: pre.factor !== null ? pre.factor.toString() : null,
        logs: [],
      }
    }
  } else {
    if (n < 2n) {
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: false,
        verdict: 'Composite',
        rounds_requested: k,
        rounds_run: 0,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: false,
        logs: [],
      }
    }
    if (n === 2n || n === 3n) {
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: true,
        verdict: 'Prime',
        rounds_requested: k,
        rounds_run: 0,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: false,
        logs: [],
      }
    }
    if (n % 2n === 0n) {
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: false,
        verdict: 'Composite',
        rounds_requested: k,
        rounds_run: 0,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: false,
        logs: [],
      }
    }
  }

  let d = n - 1n
  let s = 0
  while (d % 2n === 0n) {
    d /= 2n
    s += 1
  }

  const logs: RoundLog[] = []
  for (let roundIdx = 1; roundIdx <= k; roundIdx++) {
    const a = drawWitness(n, coprimeOnly)
    const factor = gcd(a, n)
    if (factor > 1n) {
      logs.push({
        round_idx: roundIdx,
        witness_a: a,
        expression: `gcd(${a}, ${n})`,
        computed_value: factor.toString(),
        passed: false,
        note: `EKUB(${a}, ${n}) = ${factor} > 1: murakkablik guvohi topildi`,
      })
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: false,
        verdict: 'Composite',
        rounds_requested: k,
        rounds_run: roundIdx,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: false,
        logs,
      }
    }

    let x = modPow(a, d, n)
    const exprInit = `${a}^${d} mod ${n}`

    if (x === 1n || x === n - 1n) {
      const target = x === 1n ? '1' : 'n-1'
      logs.push({
        round_idx: roundIdx,
        witness_a: a,
        expression: exprInit,
        computed_value: x.toString(),
        passed: true,
        note: `Dastlabki Miller-Rabin sharti bajarildi: x0 = ${x} ≡ ${target} (mod ${n})`,
      })
      continue
    }

    let compositeWitness = true
    let returnedEarly = false
    for (let r = 1; r < s; r++) {
      const previousX = x
      x = modPow(x, 2n, n)
      const exprSq = `${a}^(${d}*2^${r}) mod ${n}`

      if (x === n - 1n) {
        compositeWitness = false
        logs.push({
          round_idx: roundIdx,
          witness_a: a,
          expression: exprSq,
          computed_value: x.toString(),
          passed: true,
          note: `Kvadratlashning r=${r}-bosqichida x = ${x} ≡ n-1 (mod ${n}) ga erishildi`,
        })
        break
      }

      if (x === 1n) {
        logs.push({
          round_idx: roundIdx,
          witness_a: a,
          expression: exprSq,
          computed_value: x.toString(),
          passed: false,
          note: `1 ning trivial bo‘lmagan kvadrat ildizi: ${previousX}² ≡ 1 (mod ${n}), n murakkab son`,
        })
        returnedEarly = true
        break
      }
    }

    if (returnedEarly) {
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: false,
        verdict: 'Composite',
        rounds_requested: k,
        rounds_run: roundIdx,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: false,
        logs,
      }
    }

    if (compositeWitness) {
      logs.push({
        round_idx: roundIdx,
        witness_a: a,
        expression: `${a}^(${d}*2^${s - 1}) mod ${n}`,
        computed_value: x.toString(),
        passed: false,
        note: `Miller-Rabin guvohi topildi: ${s - 1} ta kvadratga oshirishdan so'ng ham n-1 ga erishilmadi (oxirgi qiymat: ${x})`,
      })
      return {
        algorithm: 'Miller-Rabin',
        n,
        bit_length: bits,
        is_prime: false,
        verdict: 'Composite',
        rounds_requested: k,
        rounds_run: roundIdx,
        error_bound: '0',
        elapsed_ms: roundMs(t0),
        pre_filtered: false,
        logs,
      }
    }
  }

  return {
    algorithm: 'Miller-Rabin',
    n,
    bit_length: bits,
    is_prime: true,
    verdict: 'Probably Prime',
    rounds_requested: k,
    rounds_run: k,
    error_bound: `<= (1/4)^${k}`,
    elapsed_ms: roundMs(t0),
    pre_filtered: false,
    logs,
  }
}
