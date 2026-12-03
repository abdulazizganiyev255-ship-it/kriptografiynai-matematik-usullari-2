import type {
  AlgorithmName,
  BenchmarkRow,
  BenchmarkTrialRecord,
  TraceStep,
  Verdict,
} from './contracts'

export const ALGO_LABELS: Record<AlgorithmName, string> = {
  Fermat: 'Ferma',
  'Solovay-Strassen': 'Solovay–Strassen',
  'Miller-Rabin': 'Miller–Rabin',
}

export const ALGO_FORMULAS: Record<AlgorithmName, string> = {
  Fermat: 'a^{n-1} \\equiv 1 \\pmod n',
  'Solovay-Strassen': 'a^{(n-1)/2} \\equiv \\left(\\frac{a}{n}\\right) \\pmod n',
  'Miller-Rabin': 'n - 1 = 2^s \\cdot d',
}

export const ALGO_COLORS: Record<AlgorithmName, string> = {
  Fermat: 'var(--algo-fermat)',
  'Solovay-Strassen': 'var(--algo-ss)',
  'Miller-Rabin': 'var(--algo-mr)',
}

export const ALGO_HEX_COLORS: Record<AlgorithmName, string> = {
  Fermat: '#A78BFA',
  'Solovay-Strassen': '#5CC8F0',
  'Miller-Rabin': '#82B4FF',
}

export function formatTime(ms: number): string {
  return ms < 0.0001 ? '< 0.0001 ms' : `${ms.toFixed(4)} ms`
}

export function smallNumber(value: string, edge = 19): string {
  return value.length <= edge * 2 + 4
    ? value
    : `${value.slice(0, edge)}…${value.slice(-edge)}`
}

export function formatGroupedInteger(value: string): string {
  const clean = value.trim()
  if (!/^[0-9]+$/.test(clean) || clean.length <= 6) return clean
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

export function verdictTitle(verdict: Verdict): string {
  if (verdict === 'composite') return 'Aniq murakkab son'
  if (verdict === 'verified_prime') return 'Aniq tub son'
  return 'Ehtimoliy tub son'
}

export function formatTheoreticalBound(base: 2 | 4, k: number): string {
  const val = Math.pow(base, -k)
  if (val >= 0.0001) {
    return val.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
  }
  const exp = Math.floor(Math.log10(val))
  const mantissa = val / Math.pow(10, exp)
  return `${mantissa.toFixed(2)} × 10^(${exp})`
}

export function formatErrorBoundDisplay(algorithm: AlgorithmName, preFiltered: boolean, errorBound: string): string {
  if (preFiltered) return 'Aniq tekshiruv (0)'
  if (algorithm === 'Fermat') return 'Universal chegara yo‘q'
  return errorBound
}

export type SubstitutionTokenKind = 'text' | 'base' | 'modulus' | 'exponent' | 'value'

export interface SubstitutionToken {
  text: string
  kind: SubstitutionTokenKind
}

export interface ConcreteSubstitution {
  compact: string
  full: string
  tokens: SubstitutionToken[]
  resultLabel: string
}

const tok = (text: string, kind: SubstitutionTokenKind = 'text'): SubstitutionToken => ({ text, kind })

export function buildConcreteSubstitution(
  nStr: string,
  aStr: string,
  step: TraceStep,
  allSteps: TraceStep[],
): ConcreteSubstitution {
  try {
    const nVal = BigInt(nStr)
    const nMinus1 = (nVal - 1n).toString()
    const nMinus2 = (nVal - 2n).toString()
    const halfNMinus1 = ((nVal - 1n) / 2n).toString()

    const nShort = smallNumber(nStr, 10)
    const aShort = smallNumber(aStr, 10)
    const n1Short = smallNumber(nMinus1, 10)
    const n2Short = smallNumber(nMinus2, 10)
    const halfShort = smallNumber(halfNMinus1, 10)

    if (step.title === 'Tanlangan tasodifiy asos') {
      return {
        full: `2 ≤ ${aStr} ≤ ${nMinus2}`,
        compact: `2 ≤ ${aShort} ≤ ${n2Short}`,
        tokens: [tok('2 ≤ '), tok(aShort, 'base'), tok(' ≤ '), tok(n2Short, 'modulus')],
        resultLabel: 'Tanlangan asos qiymati',
      }
    }

    if (step.title === "O'zaro tublikni tekshirish") {
      return {
        full: `EKUB(${aStr}, ${nStr})`,
        compact: `EKUB(${aShort}, ${nShort})`,
        tokens: [tok('EKUB('), tok(aShort, 'base'), tok(', '), tok(nShort, 'modulus'), tok(')')],
        resultLabel: 'EKUB natijasi',
      }
    }

    if (step.title === "Modul bo'yicha darajaga oshirish") {
      return {
        full: `${aStr}^(${nMinus1}) mod ${nStr}`,
        compact: `${aShort}^(${n1Short}) mod ${nShort}`,
        tokens: [tok(aShort, 'base'), tok(`^(${n1Short})`, 'exponent'), tok(' mod '), tok(nShort, 'modulus')],
        resultLabel: 'Modul bo‘yicha qoldiq',
      }
    }

    if (step.title === 'Fermat shartini solishtirish') {
      const valShort = smallNumber(step.value, 12)
      return {
        full: `(${aStr}^(${nMinus1}) mod ${nStr}) → ${step.value}`,
        compact: `(${aShort}^(${n1Short}) mod ${nShort}) → ${valShort}`,
        tokens: [
          tok('('),
          tok(aShort, 'base'),
          tok(`^(${n1Short})`, 'exponent'),
          tok(' mod '),
          tok(nShort, 'modulus'),
          tok(') → '),
          tok(valShort, 'value'),
        ],
        resultLabel: 'Hisoblash natijasi',
      }
    }

    if (step.title === 'Yakobi belgisini hisoblash') {
      return {
        full: `(${aStr} / ${nStr}) mod ${nStr}`,
        compact: `(${aShort} / ${nShort}) mod ${nShort}`,
        tokens: [tok('('), tok(aShort, 'base'), tok(' / '), tok(nShort, 'modulus'), tok(') mod '), tok(nShort, 'modulus')],
        resultLabel: 'Yakobi belgisi qiymati',
      }
    }

    if (step.title === 'Eyler darajasini hisoblash') {
      return {
        full: `${aStr}^(${halfNMinus1}) mod ${nStr}`,
        compact: `${aShort}^(${halfShort}) mod ${nShort}`,
        tokens: [tok(aShort, 'base'), tok(`^(${halfShort})`, 'exponent'), tok(' mod '), tok(nShort, 'modulus')],
        resultLabel: 'Modul bo‘yicha qoldiq',
      }
    }

    if (step.title === 'Eyler–Yakobi mezoni') {
      const valShort = smallNumber(step.value, 18)
      return {
        full: step.value,
        compact: valShort,
        tokens: [tok(valShort, 'value')],
        resultLabel: 'Hisoblash natijasi',
      }
    }

    if (step.title === 'n − 1 ni ajratish') {
      const match = step.value.match(/^s\s*=\s*(\d+);\s*d\s*=\s*(\d+)$/)
      if (match) {
        const dShort = smallNumber(match[2], 10)
        return {
          full: `${nMinus1} = 2^${match[1]} · ${match[2]}`,
          compact: `${n1Short} = 2^${match[1]} · ${dShort}`,
          tokens: [tok(n1Short, 'modulus'), tok(' = 2^'), tok(match[1], 'exponent'), tok(' · '), tok(dShort, 'exponent')],
          resultLabel: 'Ajratma parametrlari',
        }
      }
    }

    if (step.title === 'Dastlabki qoldiq') {
      const splitStep = allSteps.find(item => item.title === 'n − 1 ni ajratish')
      const match = splitStep?.value.match(/^s\s*=\s*(\d+);\s*d\s*=\s*(\d+)$/)
      const dStr = match?.[2]
      if (dStr) {
        const dShort = smallNumber(dStr, 10)
        return {
          full: `x₀ = ${aStr}^(${dStr}) mod ${nStr}`,
          compact: `x₀ = ${aShort}^(${dShort}) mod ${nShort}`,
          tokens: [tok('x₀ = '), tok(aShort, 'base'), tok(`^(${dShort})`, 'exponent'), tok(' mod '), tok(nShort, 'modulus')],
          resultLabel: 'Modul bo‘yicha qoldiq',
        }
      }
    }

    if (step.title.startsWith('Kvadratlash: ')) {
      const rMatch = step.title.match(/(\d+)-qadam/)
      const idx = rMatch ? rMatch[1] : 'r'
      const [leftExpr] = step.value.split(' = ')
      const prevMatch = leftExpr?.match(/^(\d+)²/)
      if (prevMatch) {
        const prevShort = smallNumber(prevMatch[1], 10)
        return {
          full: `x_${idx} = ${leftExpr}`,
          compact: `x_${idx} = (${prevShort})² mod ${nShort}`,
          tokens: [tok(`x_${idx} = (`), tok(prevShort, 'value'), tok(')² mod '), tok(nShort, 'modulus')],
          resultLabel: 'Modul bo‘yicha qoldiq',
        }
      }
    }

    if (step.title === 'Raund xulosasi') {
      return {
        full: `n = ${nStr}, a = ${aStr} → ${step.value}`,
        compact: `n = ${nShort}, a = ${aShort} → ${step.value}`,
        tokens: [tok('n = '), tok(nShort, 'modulus'), tok(', a = '), tok(aShort, 'base'), tok(' → '), tok(step.value, 'value')],
        resultLabel: 'Hisoblash natijasi',
      }
    }
  } catch {
    // Safe fallback below if integer string is malformed
  }

  const fallbackVal = smallNumber(step.value, 16)
  return {
    full: `n = ${nStr}, a = ${aStr} → ${step.value}`,
    compact: `n = ${smallNumber(nStr, 10)}, a = ${smallNumber(aStr, 10)} → ${fallbackVal}`,
    tokens: [
      tok('n = '),
      tok(smallNumber(nStr, 10), 'modulus'),
      tok(', a = '),
      tok(smallNumber(aStr, 10), 'base'),
      tok(' → '),
      tok(fallbackVal, 'value'),
    ],
    resultLabel: 'Hisoblash natijasi',
  }
}

export interface MillerRabinResidueNode {
  label: string
  residue: string
  stepIndex: number
  status: TraceStep['status']
  relation: 'one' | 'minus_one' | 'other'
}

export function extractMillerRabinResidueChain(
  steps: TraceStep[],
  nStr: string,
): MillerRabinResidueNode[] {
  let nMinusOne = ''
  try {
    if (/^[0-9]+$/.test(nStr)) {
      nMinusOne = (BigInt(nStr) - 1n).toString()
    }
  } catch {
    nMinusOne = ''
  }

  const nodes: MillerRabinResidueNode[] = []
  steps.forEach((step, index) => {
    if (step.title === 'Dastlabki qoldiq') {
      const match = step.value.match(/^x0\s*=\s*(\d+)$/)
      if (match) {
        const residue = match[1]
        nodes.push({
          label: 'x₀',
          residue,
          stepIndex: index,
          status: residue === '1' || residue === nMinusOne ? 'pass' : step.status,
          relation: residue === '1' ? 'one' : residue === nMinusOne ? 'minus_one' : 'other',
        })
      }
    } else if (step.title.startsWith('Kvadratlash: ')) {
      const stepMatch = step.title.match(/(\d+)-qadam/)
      const eqMatch = step.value.match(/=\s*(\d+)$/)
      if (stepMatch && eqMatch) {
        const residue = eqMatch[1]
        nodes.push({
          label: `x${stepMatch[1]}`,
          residue,
          stepIndex: index,
          status: step.status,
          relation: residue === '1' ? 'one' : residue === nMinusOne ? 'minus_one' : 'other',
        })
      }
    }
  })

  return nodes
}

export function buildBenchmarkCsv(rows: BenchmarkRow[]): string {
  if (rows.length === 0) return ''
  const columns = Object.keys(rows[0]) as (keyof BenchmarkRow)[]
  const encode = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`
  return [
    columns.join(','),
    ...rows.map(row => columns.map(name => encode(row[name])).join(',')),
  ].join('\r\n')
}

export function buildBenchmarkTrialsCsv(trials: BenchmarkTrialRecord[]): string {
  if (trials.length === 0) return ''
  const columns: (keyof BenchmarkTrialRecord)[] = [
    'bit_length',
    'candidate_type',
    'algorithm',
    'trial_index',
    'elapsed_ms',
    'rounds_requested',
    'rounds_run',
    'verdict',
    'error_bound',
    'pre_filtered',
  ]
  const encode = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`
  return [
    columns.join(','),
    ...trials.map(entry => columns.map(name => encode(entry[name])).join(',')),
  ].join('\r\n')
}
