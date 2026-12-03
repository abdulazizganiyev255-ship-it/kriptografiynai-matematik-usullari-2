import { performance } from 'node:perf_hooks'
import { fermatTest } from './fermat'
import { millerRabinTest } from './millerRabin'
import { type AlgorithmName, type PrimalityResult } from './models'
import { bitLength } from './numberTheory'
import { generatePrime } from './primeGenerator'
import { solovayStrassenTest } from './solovayStrassen'

export interface BenchmarkRow {
  Bit_Length: number
  Candidate_Type: string
  Algorithm: AlgorithmName
  Trials: number
  Rounds: number
  Avg_Time_ms: number
  Median_Time_ms: number
  Std_Dev_ms: number
  Min_Time_ms: number
  Max_Time_ms: number
  Verdict: string
  Error_Bound: string
  Verdict_Consistency: string
  Avg_Rounds_Run: number
  Min_Rounds_Run: number
  Max_Rounds_Run: number
}

const ALGORITHMS: readonly [AlgorithmName, (n: bigint, k: number, skip: boolean) => PrimalityResult][] = [
  ['Fermat', (n, k, skip) => fermatTest(n, k, skip)],
  ['Solovay-Strassen', (n, k, skip) => solovayStrassenTest(n, k, skip)],
  ['Miller-Rabin', (n, k, skip) => millerRabinTest(n, k, skip)],
]

function makeSemiprime(bits: number, k: number): bigint {
  const pBits = Math.floor(bits / 2)
  const qBits = bits - pBits
  const [p] = generatePrime(pBits, k)
  for (let i = 0; i < 10_000; i++) {
    const [q] = generatePrime(qBits, k)
    if (p !== q) {
      const candidate = p * q
      if (bitLength(candidate) === bits) {
        return candidate
      }
    }
  }
  throw new Error(`${bits}-bit semiprime nomzodini yaratib bo'lmadi`)
}

function mean(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0) / values.length
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

function pstdev(values: number[]): number {
  const m = mean(values)
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length
  return Math.sqrt(variance)
}

export function runBenchmark(
  bitSizes: number[] = [64, 128, 256, 512, 1024, 2048],
  k = 20,
  trials = 3,
): BenchmarkRow[] {
  if (
    !Array.isArray(bitSizes) ||
    bitSizes.length === 0 ||
    bitSizes.some(b => !Number.isInteger(b) || b < 8 || b > 4096)
  ) {
    throw new RangeError("bit_sizes 8 dan 4096 gacha bo'lgan butun sonlar ro'yxati bo'lishi kerak")
  }
  if (new Set(bitSizes).size !== bitSizes.length) {
    throw new RangeError("bit_sizes ichida takroriy qiymatlar bo'lmasligi kerak")
  }
  if (!Number.isInteger(k) || k < 1 || k > 256) {
    throw new RangeError("k 1 dan 256 gacha bo'lgan butun son bo'lishi kerak")
  }
  if (!Number.isInteger(trials) || trials < 1 || trials > 100) {
    throw new RangeError("trials 1 dan 100 gacha bo'lgan butun son bo'lishi kerak")
  }

  const rows: BenchmarkRow[] = []
  const genK = Math.max(k, 20)

  for (const bits of bitSizes) {
    const [prime] = generatePrime(bits, genK)
    const composite = makeSemiprime(bits, genK)

    const candidates: readonly [string, bigint][] = [
      ['Tub nomzod', prime],
      ['Murakkab (semiprime)', composite],
    ]

    for (const [candidateType, candidate] of candidates) {
      for (const [algorithmName, algorithm] of ALGORITHMS) {
        algorithm(candidate, k, true) // warm-up, not timed

        const samples: number[] = []
        const verdicts: string[] = []
        const roundsRun: number[] = []
        const bounds: string[] = []

        for (let t = 0; t < trials; t++) {
          const started = performance.now()
          const result = algorithm(candidate, k, true)
          samples.push(performance.now() - started)
          verdicts.push(result.verdict)
          roundsRun.push(result.rounds_run)
          bounds.push(result.error_bound)
        }

        const stableVerdict = new Set(verdicts).size === 1
        const verdict = stableVerdict ? verdicts[0] : 'Mixed'
        const bound = new Set(bounds).size === 1 ? bounds[0] : 'Varies'

        rows.push({
          Bit_Length: bits,
          Candidate_Type: candidateType,
          Algorithm: algorithmName,
          Trials: trials,
          Rounds: k,
          Avg_Time_ms: Number(mean(samples).toFixed(4)),
          Median_Time_ms: Number(median(samples).toFixed(4)),
          Std_Dev_ms: Number(pstdev(samples).toFixed(4)),
          Min_Time_ms: Number(Math.min(...samples).toFixed(4)),
          Max_Time_ms: Number(Math.max(...samples).toFixed(4)),
          Verdict: verdict,
          Error_Bound: bound,
          Verdict_Consistency: stableVerdict ? 'Consistent' : 'Mixed',
          Avg_Rounds_Run: Number(mean(roundsRun).toFixed(2)),
          Min_Rounds_Run: Math.min(...roundsRun),
          Max_Rounds_Run: Math.max(...roundsRun),
        })
      }
    }
  }

  return rows
}
