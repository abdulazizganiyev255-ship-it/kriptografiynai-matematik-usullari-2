import { describe, expect, it } from 'vitest'
import { runBenchmark } from '../../server/math/benchmark'
import { analyzeCarmichael } from '../../server/math/carmichael'
import { fermatTest } from '../../server/math/fermat'
import { millerRabinTest } from '../../server/math/millerRabin'
import { isPrimeDeterministic64, jacobiSymbol } from '../../server/math/numberTheory'
import { buildRoundTrace } from '../../server/math/roundExplainer'
import { solovayStrassenTest } from '../../server/math/solovayStrassen'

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

  it('executes bounded benchmark with consistent schema', () => {
    const rows = runBenchmark([64], 5, 3)
    expect(rows).toHaveLength(6)
    for (const row of rows) {
      expect(row.Bit_Length).toBe(64)
      expect(row.Trials).toBe(3)
      expect(row.Rounds).toBe(5)
      expect(row.Min_Time_ms).toBeLessThanOrEqual(row.Median_Time_ms)
      expect(row.Median_Time_ms).toBeLessThanOrEqual(row.Max_Time_ms)
    }
  })
})
