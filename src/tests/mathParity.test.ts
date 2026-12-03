import { describe, expect, it } from 'vitest'
import { runBenchmark, runBenchmarkDetailed } from '../../server/math/benchmark'
import { analyzeCarmichael } from '../../server/math/carmichael'
import { fermatTest } from '../../server/math/fermat'
import { millerRabinTest } from '../../server/math/millerRabin'
import { inspectSmallPrimes, isPrimeDeterministic64, jacobiSymbol } from '../../server/math/numberTheory'
import { buildRoundTrace } from '../../server/math/roundExplainer'
import { executeCheckPayload } from '../../server/math/service'
import { solovayStrassenTest } from '../../server/math/solovayStrassen'
import {
  BoundedWorkerPool,
  WorkerAbortedError,
  WorkerBusyError,
  WorkerTimeoutError,
} from '../../server/workerRunner'

describe('mathematical correctness and BigInt parity', () => {
  it('verifies deterministic 64-bit reference across primes, composites, squares, and boundaries', () => {
    expect(isPrimeDeterministic64(2n)).toBe(true)
    expect(isPrimeDeterministic64(3n)).toBe(true)
    expect(isPrimeDeterministic64(17n)).toBe(true)
    expect(isPrimeDeterministic64(91n)).toBe(false)
    expect(isPrimeDeterministic64(561n)).toBe(false)
    expect(isPrimeDeterministic64(1105n)).toBe(false)
    expect(isPrimeDeterministic64(1729n)).toBe(false)
    expect(isPrimeDeterministic64(2047n)).toBe(false)

    // Perfect squares
    for (const sq of [9n, 25n, 49n, 121n, 169n, 10201n]) {
      expect(isPrimeDeterministic64(sq)).toBe(false)
    }

    // Near 2^53
    expect(isPrimeDeterministic64(9007199254740881n)).toBe(true)
    expect(isPrimeDeterministic64(9007199254740991n)).toBe(false)

    // Near 2^64
    expect(isPrimeDeterministic64(18446744073709551557n)).toBe(true)
    expect(isPrimeDeterministic64(18446744073709551615n)).toBe(false)
  })

  it('produces exact mathematical evidence in the small-prime prefilter without skipping composites', () => {
    const check561 = inspectSmallPrimes(561n)
    expect(check561.isPrime).toBe(false)
    expect(check561.factor).toBe(3n)
    expect(check561.detail).toContain('561 = 3 × 187')

    const payload561 = executeCheckPayload(561n, 20)
    expect(payload561.verdict).toBe('composite')
    expect(payload561.explanation).toContain('561 = 3 × 187')
    for (const algo of payload561.algorithms) {
      expect(algo.pre_filtered).toBe(true)
      expect(algo.prefilter_factor).toBe('3')
      expect(algo.prefilter_detail).toContain('561 = 3 × 187')
    }

    const check17 = inspectSmallPrimes(17n)
    expect(check17.isPrime).toBe(true)
    expect(check17.factor).toBeNull()
  })

  it('computes Jacobi symbol accurately including negative congruence cases', () => {
    expect(jacobiSymbol(2n, 561n)).toBe(1)
    expect(jacobiSymbol(5n, 561n)).toBe(1)
    expect(jacobiSymbol(3n, 561n)).toBe(0)
    expect(jacobiSymbol(2n, 15n)).toBe(1)
    expect(jacobiSymbol(7n, 15n)).toBe(-1)
  })

  it('preserves error-bound semantics for Fermat, Solovay-Strassen, and Miller-Rabin', () => {
    const m127 = 170141183460469231731687303715884105727n
    const f = fermatTest(m127, 8)
    const ss = solovayStrassenTest(m127, 8)
    const mr = millerRabinTest(m127, 8)

    expect(f.is_prime).toBe(true)
    expect(f.verdict).toBe('Probably Prime')
    expect(f.error_bound).toContain('No universal bound')

    expect(ss.is_prime).toBe(true)
    expect(ss.verdict).toBe('Probably Prime')
    expect(ss.error_bound).toBe('<= (1/2)^8')

    expect(mr.is_prime).toBe(true)
    expect(mr.verdict).toBe('Probably Prime')
    expect(mr.error_bound).toBe('<= (1/4)^8')
  })

  it('detects composite 127-bit and perfect square candidates reliably', () => {
    const compositeSquare = 1000000007n * 1000000007n
    expect(millerRabinTest(compositeSquare, 10, true).is_prime).toBe(false)
    expect(solovayStrassenTest(compositeSquare, 10, true).is_prime).toBe(false)
  })

  it('verifies Korselt criterion and Fermat deception on 561, 1105, 1729', () => {
    const report561 = analyzeCarmichael(561n, 15)
    expect(report561.is_carmichael).toBe(true)
    expect(report561.factors).toEqual([3, 11, 17])
    expect(report561.fermat.is_prime).toBe(true)
    expect(report561.fermat_fooled).toBe(true)

    expect(analyzeCarmichael(1105n, 10).factors).toEqual([5, 13, 17])
    expect(analyzeCarmichael(1729n, 10).factors).toEqual([7, 13, 19])
  })

  it('reconstructs fixed-witness round traces deterministically without regenerating witnesses', () => {
    // 561 with a=2 passes Solovay-Strassen single round
    const ssA2 = buildRoundTrace('Solovay-Strassen', 561n, {
      round_idx: 1,
      witness_a: 2n,
      expression: '2^((561-1)/2) mod 561 vs (2/561)',
      computed_value: '1 vs 1 (J=1)',
      passed: true,
      note: 'fixture',
    })
    expect(ssA2.computed_pass).toBe(true)
    expect(ssA2.matches_log).toBe(true)
    expect(ssA2.steps[0].value).toBe('a = 2')

    // 561 with a=5 rejects 561 in Solovay-Strassen
    const ssA5 = buildRoundTrace('Solovay-Strassen', 561n, {
      round_idx: 1,
      witness_a: 5n,
      expression: '5^((561-1)/2) mod 561 vs (5/561)',
      computed_value: '67 vs 1 (J=1)',
      passed: false,
      note: 'fixture',
    })
    expect(ssA5.computed_pass).toBe(false)
    expect(ssA5.matches_log).toBe(true)

    // 561 with a=5 in Miller-Rabin (560 = 2^4 * 35)
    const mrA5 = buildRoundTrace('Miller-Rabin', 561n, {
      round_idx: 1,
      witness_a: 5n,
      expression: '5^(35*2^3) mod 561',
      computed_value: '67',
      passed: false,
      note: 'fixture',
    })
    expect(mrA5.computed_pass).toBe(false)
    expect(mrA5.matches_log).toBe(true)
  })

  it('executes bounded benchmark and records exact candidate values + individual trials', () => {
    const rows = runBenchmark([64], 5, 3)
    expect(rows).toHaveLength(6)
    for (const row of rows) {
      expect(row.Bit_Length).toBe(64)
      expect(row.Trials).toBe(3)
      expect(row.Rounds).toBe(5)
      expect(row.Min_Time_ms).toBeLessThanOrEqual(row.Median_Time_ms)
      expect(row.Median_Time_ms).toBeLessThanOrEqual(row.Max_Time_ms)
    }

    const detailed = runBenchmarkDetailed([64], 5, 3)
    expect(detailed.rows).toHaveLength(6)
    expect(detailed.candidates).toHaveLength(2)
    expect(detailed.trials_log).toHaveLength(18)
    for (const cand of detailed.candidates) {
      expect(/^[0-9]+$/.test(cand.value)).toBe(true)
      expect(cand.bit_length_actual).toBeGreaterThanOrEqual(63)
    }
    for (const trial of detailed.trials_log) {
      expect(trial.elapsed_ms).toBeGreaterThan(0)
      expect(trial.rounds_requested).toBe(5)
      expect(trial.rounds_run).toBeGreaterThanOrEqual(1)
    }
  })

  it('executes CPU tasks in bounded worker pool with concurrency, abort, and timeout guards', async () => {
    const pool = new BoundedWorkerPool(1)
    const workerResult = await pool.run<{ verdict: string }>({
      type: 'check',
      n: '170141183460469231731687303715884105727',
      k: 5,
    })
    expect(workerResult.verdict).toBe('probably_prime')

    // Concurrency limit enforcement
    const slowPromise = pool.run({ type: 'benchmark', bitSizes: [64, 128], k: 10, trials: 4 })
    await expect(
      pool.run({ type: 'check', n: '561', k: 5 }),
    ).rejects.toBeInstanceOf(WorkerBusyError)
    await slowPromise

    // AbortSignal terminates worker cleanly
    const controller = new AbortController()
    const abortedPromise = pool.run(
      { type: 'benchmark', bitSizes: [128, 256], k: 15, trials: 5 },
      { signal: controller.signal },
    )
    controller.abort()
    await expect(abortedPromise).rejects.toBeInstanceOf(WorkerAbortedError)

    // Short timeout triggers WorkerTimeoutError
    await expect(
      pool.run(
        { type: 'benchmark', bitSizes: [256, 512], k: 25, trials: 6 },
        { timeoutMs: 25 },
      ),
    ).rejects.toBeInstanceOf(WorkerTimeoutError)
  }, 20_000)
})
