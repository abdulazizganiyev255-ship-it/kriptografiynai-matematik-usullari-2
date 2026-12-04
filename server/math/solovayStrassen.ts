import { performance } from 'node:perf_hooks'
import { type PrimalityResult, type RoundLog } from './models.js'
import { bitLength, gcd, inspectSmallPrimes, jacobiSymbol, modPow } from './numberTheory.js'
import { drawWitness, validateInputs } from './witness.js'

function roundMs(started: number): number {
  return Number((performance.now() - started).toFixed(4))
}

export function solovayStrassenTest(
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
        algorithm: 'Solovay-Strassen',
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
        algorithm: 'Solovay-Strassen',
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
        algorithm: 'Solovay-Strassen',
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
        algorithm: 'Solovay-Strassen',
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
        algorithm: 'Solovay-Strassen',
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
    const g = gcd(a, n)
    if (g > 1n) {
      logs.push({
        round_idx: roundIdx,
        witness_a: a,
        expression: `gcd(${a}, ${n})`,
        computed_value: g.toString(),
        passed: false,
        note: `Eyler guvohi: EKUB(${a}, ${n}) = ${g} > 1 (umumiy bo'luvchi topildi)`,
      })
      return {
        algorithm: 'Solovay-Strassen',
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

    const j = jacobiSymbol(a, n)
    const modExp = modPow(a, (n - 1n) / 2n, n)
    const jMod = ((BigInt(j) % n) + n) % n

    const expr = `${a}^((${n}-1)/2) mod ${n} vs (${a}/${n})`
    const valStr = `${modExp} vs ${jMod} (J=${j})`

    if (modExp !== jMod) {
      logs.push({
        round_idx: roundIdx,
        witness_a: a,
        expression: expr,
        computed_value: valStr,
        passed: false,
        note: `Eyler–Yakobi bo'yicha murakkablik guvohi: ${a}^((${n}-1)/2) ≡ ${modExp} != (${a}/${n}) ≡ ${j} (mod ${n})`,
      })
      return {
        algorithm: 'Solovay-Strassen',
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
      computed_value: valStr,
      passed: true,
      note: `Solovay–Strassen sinovidan o'tdi: ${a}^((${n}-1)/2) ≡ (${a}/${n}) ≡ ${j} (mod ${n})`,
    })
  }

  return {
    algorithm: 'Solovay-Strassen',
    n,
    bit_length: bits,
    is_prime: true,
    verdict: 'Probably Prime',
    rounds_requested: k,
    rounds_run: k,
    error_bound: `<= (1/2)^${k}`,
    elapsed_ms: roundMs(t0),
    pre_filtered: false,
    logs,
  }
}
