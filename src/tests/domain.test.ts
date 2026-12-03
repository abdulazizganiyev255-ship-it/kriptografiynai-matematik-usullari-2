import { describe, expect, it } from 'vitest'
import {
  buildBenchmarkCsv,
  buildBenchmarkTrialsCsv,
  buildConcreteSubstitution,
  extractMillerRabinResidueChain,
  formatErrorBoundDisplay,
  formatTheoreticalBound,
  formatTime,
  smallNumber,
  verdictTitle,
} from '../domain/mathFormat'
import {
  clampBenchmarkRounds,
  inspectIntegerMetrics,
  validateCarmichaelInput,
  validateIntegerString,
  validateRoundCount,
} from '../domain/validation'

describe('domain validation (required test matrix)', () => {
  it('rejects empty, alphabetic, negative, 0, and 1', () => {
    for (const bad of ['', '   ', 'abc', '17x', '-5', '-1', '0', '1', '3.14', 'Ⅷ']) {
      expect(validateIntegerString(bad)).not.toBeNull()
    }
  })

  it('accepts valid primes, composites, near-2^53, near-2^64, 127-bit prime, and 2048-digit max', () => {
    const validCases = [
      '2',
      '3',
      '17',
      '91',
      '561',
      '1105',
      '1729',
      '2047',
      '9007199254740881',
      '9007199254740991',
      '18446744073709551557',
      '18446744073709551615',
      '170141183460469231731687303715884105727',
      '9'.repeat(2048),
    ]
    for (const val of validCases) {
      expect(validateIntegerString(val)).toBeNull()
    }
  })

  it('rejects oversized input beyond 2048 decimal digits', () => {
    expect(validateIntegerString('9'.repeat(2049))).not.toBeNull()
  })

  it('validates integer round counts and rejects fractional or out-of-range rounds', () => {
    expect(validateRoundCount(1)).toBeNull()
    expect(validateRoundCount(64)).toBeNull()
    expect(validateRoundCount('20')).toBeNull()
    for (const bad of [0, -2, 65, 12.5, '3.14', 'abc', NaN]) {
      expect(validateRoundCount(bad)).not.toBeNull()
    }
  })

  it('clamps inherited benchmark round counts to [5, 64]', () => {
    expect(clampBenchmarkRounds(1)).toBe(5)
    expect(clampBenchmarkRounds(4)).toBe(5)
    expect(clampBenchmarkRounds(20)).toBe(20)
    expect(clampBenchmarkRounds(64)).toBe(64)
    expect(clampBenchmarkRounds(99)).toBe(64)
  })

  it('validates Carmichael input bounds (5 <= n <= 1,000,000, odd)', () => {
    expect(validateCarmichaelInput('561')).toBeNull()
    expect(validateCarmichaelInput('1105')).toBeNull()
    expect(validateCarmichaelInput('3')).not.toBeNull()
    expect(validateCarmichaelInput('560')).not.toBeNull()
    expect(validateCarmichaelInput('1000001')).not.toBeNull()
  })

  it('computes exact digit and bit lengths without JS Number overflow', () => {
    const metrics = inspectIntegerMetrics('170141183460469231731687303715884105727')
    expect(metrics.valid).toBe(true)
    expect(metrics.digitLength).toBe(39)
    expect(metrics.bitLength).toBe(127)
  })
})

describe('formatting, verdicts, and exports', () => {
  it('maps verdicts to exact approved Uzbek labels', () => {
    expect(verdictTitle('verified_prime')).toBe('Aniq tub son')
    expect(verdictTitle('probably_prime')).toBe('Ehtimoliy tub son')
    expect(verdictTitle('composite')).toBe('Aniq murakkab son')
  })

  it('never assigns Fermat a universal bound', () => {
    expect(formatErrorBoundDisplay('Fermat', false, 'anything')).toBe('Universal chegara yo‘q')
    expect(formatErrorBoundDisplay('Miller-Rabin', false, '<= (1/4)^20')).toBe('<= (1/4)^20')
  })

  it('formats theoretical bounds and UI helpers accurately', () => {
    expect(formatTheoreticalBound(2, 1)).toBe('0.5')
    expect(formatTheoreticalBound(4, 1)).toBe('0.25')
    expect(smallNumber('561', 2)).toBe('561')
    expect(smallNumber('12345678901234567890', 4)).toBe('1234…7890')
    expect(formatTime(1.234567)).toBe('1.2346 ms')
  })

  it('builds concrete numerical substitutions strictly from actual trace steps', () => {
    const mrSteps = [
      {
        title: 'Tanlangan tasodifiy asos',
        formula: '2 \\leq a \\leq n - 2',
        value: 'a = 5',
        explanation: 'test',
        status: 'info' as const,
      },
      {
        title: 'n − 1 ni ajratish',
        formula: 'n-1 = 2^s d',
        value: 's = 4; d = 35',
        explanation: 'test',
        status: 'info' as const,
      },
      {
        title: 'Dastlabki qoldiq',
        formula: 'x_0 = a^d \\bmod n',
        value: 'x0 = 23',
        explanation: 'test',
        status: 'info' as const,
      },
      {
        title: 'Kvadratlash: 1-qadam',
        formula: 'x_1 = x_0^2 \\bmod n',
        value: '23² mod 561 = 529',
        explanation: 'test',
        status: 'info' as const,
      },
    ]

    const s0 = buildConcreteSubstitution('561', '5', mrSteps[0], mrSteps)
    expect(s0.full).toBe('2 ≤ 5 ≤ 559')
    expect(s0.resultLabel).toBe('Tanlangan asos qiymati')
    expect(s0.tokens.some(t => t.kind === 'base' && t.text === '5')).toBe(true)

    const s1 = buildConcreteSubstitution('561', '5', mrSteps[1], mrSteps)
    expect(s1.full).toBe('560 = 2^4 · 35')
    expect(s1.resultLabel).toBe('Ajratma parametrlari')
    expect(s1.tokens.some(t => t.kind === 'modulus' && t.text === '560')).toBe(true)

    const s2 = buildConcreteSubstitution('561', '5', mrSteps[2], mrSteps)
    expect(s2.full).toBe('x₀ = 5^(35) mod 561')
    expect(s2.resultLabel).toBe('Modul bo‘yicha qoldiq')
    expect(s2.tokens.some(t => t.kind === 'base' && t.text === '5')).toBe(true)
    expect(s2.tokens.some(t => t.kind === 'exponent' && t.text === '^(35)')).toBe(true)
    expect(s2.tokens.some(t => t.kind === 'modulus' && t.text === '561')).toBe(true)

    const s3 = buildConcreteSubstitution('561', '5', mrSteps[3], mrSteps)
    expect(s3.full).toBe('x_1 = 23² mod 561')
    expect(s3.resultLabel).toBe('Modul bo‘yicha qoldiq')

    const verdictSub = buildConcreteSubstitution(
      '561',
      '5',
      {
        title: 'Raund xulosasi',
        formula: 'test',
        value: 'Murakkablik guvohi topildi',
        explanation: 'test',
        status: 'fail',
      },
      mrSteps,
    )
    expect(verdictSub.resultLabel).toBe('Hisoblash natijasi')

    // Large 127-bit prime compacts gracefully while preserving full title
    const m127 = '170141183460469231731687303715884105727'
    const fermatSub = buildConcreteSubstitution(
      m127,
      '7',
      {
        title: "Modul bo'yicha darajaga oshirish",
        formula: 'v = a^{n-1} \\bmod n',
        value: 'v = 1',
        explanation: 'test',
        status: 'info',
      },
      [],
    )
    expect(fermatSub.full).toBe(`7^(170141183460469231731687303715884105726) mod ${m127}`)
    expect(fermatSub.compact).toContain('…')
    expect(fermatSub.resultLabel).toBe('Modul bo‘yicha qoldiq')
  })

  it('extracts Miller-Rabin squaring residue sequence accurately with step indices', () => {
    const chain = extractMillerRabinResidueChain(
      [
        {
          title: 'Dastlabki qoldiq',
          formula: 'x_0 = a^d \\bmod n',
          value: 'x0 = 23',
          explanation: 'start',
          status: 'info',
        },
        {
          title: 'Kvadratlash: 1-qadam',
          formula: 'x_1 = x_0^2 \\bmod n',
          value: '23² mod 561 = 529',
          explanation: 'step 1',
          status: 'info',
        },
        {
          title: 'Kvadratlash: 2-qadam',
          formula: 'x_2 = x_1^2 \\bmod n',
          value: '529² mod 561 = 463',
          explanation: 'step 2',
          status: 'info',
        },
      ],
      '561',
    )
    expect(chain).toEqual([
      { label: 'x₀', residue: '23', stepIndex: 0, status: 'info', relation: 'other' },
      { label: 'x1', residue: '529', stepIndex: 1, status: 'info', relation: 'other' },
      { label: 'x2', residue: '463', stepIndex: 2, status: 'info', relation: 'other' },
    ])
  })

  it('builds valid aggregate and raw trial CSV files', () => {
    const csv = buildBenchmarkCsv([
      {
        Bit_Length: 64,
        Candidate_Type: 'Tub nomzod',
        Algorithm: 'Miller-Rabin',
        Trials: 3,
        Rounds: 10,
        Avg_Time_ms: 0.12,
        Median_Time_ms: 0.11,
        Std_Dev_ms: 0.01,
        Min_Time_ms: 0.1,
        Max_Time_ms: 0.14,
        Verdict: 'Probably Prime',
        Error_Bound: '<= (1/4)^10',
        Verdict_Consistency: 'Consistent',
        Avg_Rounds_Run: 10,
        Min_Rounds_Run: 10,
        Max_Rounds_Run: 10,
      },
    ])
    expect(csv).toContain('Bit_Length,Candidate_Type,Algorithm')
    expect(csv).toContain('"64","Tub nomzod","Miller-Rabin"')

    const trialsCsv = buildBenchmarkTrialsCsv([
      {
        bit_length: 64,
        candidate_type: 'Tub nomzod',
        algorithm: 'Miller-Rabin',
        trial_index: 1,
        elapsed_ms: 0.105,
        rounds_requested: 10,
        rounds_run: 10,
        verdict: 'Probably Prime',
        error_bound: '<= (1/4)^10',
        pre_filtered: false,
      },
    ])
    expect(trialsCsv).toContain('bit_length,candidate_type,algorithm,trial_index,elapsed_ms')
    expect(trialsCsv).toContain('"64","Tub nomzod","Miller-Rabin","1","0.105"')
    expect(buildBenchmarkTrialsCsv([])).toBe('')
  })
})
