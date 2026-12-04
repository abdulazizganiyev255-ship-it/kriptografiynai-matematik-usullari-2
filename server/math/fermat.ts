import { performance } from 'node:perf_hooks'
import { type PrimalityResult, type RoundLog } from './models.js'
import { bitLength, gcd, inspectSmallPrimes, modPow } from './numberTheory.js'
import { drawWitness, validateInputs } from './witness.js'

function roundMs(started: number): number {
  return Number((performance.now() - started).toFixed(4))
}

export function fermatTest(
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
        algorithm: 'Fermat',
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
        algorithm: 'Fermat',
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
        algorithm: 'Fermat',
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
        algorithm: 'Fermat',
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
        algorithm: 'Fermat',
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
        algorithm: 'Fermat',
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

    const val = modPow(a, n - 1n, n)
    const expr = `${a}^(${n}-1) mod ${n}`

    if (val !== 1n) {
      logs.push({
        round_idx: roundIdx,
        witness_a: a,
        expression: expr,
        computed_value: val.toString(),
        passed: false,
        note: `Fermat bo'yicha murakkablik guvohi topildi: ${a}^(${n}-1) ≡ ${val} != 1 (mod ${n})`,
      })
      return {
        algorithm: 'Fermat',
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

    logs.push({
      round_idx: roundIdx,
      witness_a: a,
      expression: expr,
      computed_value: '1',
      passed: true,
      note: `Fermat shartini bajardi: ${a}^(${n}-1) ≡ 1 (mod ${n})`,
    })
  }

  return {
    algorithm: 'Fermat',
    n,
    bit_length: bits,
    is_prime: true,
    verdict: 'Probably Prime',
    rounds_requested: k,
    rounds_run: k,
    error_bound: 'No universal bound: Carmichael numbers can pass every coprime base',
    elapsed_ms: roundMs(t0),
    pre_filtered: false,
    logs,
  }
}
