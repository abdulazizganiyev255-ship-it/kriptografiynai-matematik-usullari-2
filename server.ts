import express, { type Request, type Response } from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { runBenchmark } from './server/math/benchmark'
import { analyzeCarmichael } from './server/math/carmichael'
import { fermatTest } from './server/math/fermat'
import { millerRabinTest } from './server/math/millerRabin'
import { type AlgorithmName, type PrimalityResult, type RoundLog } from './server/math/models'
import { bitLength, isPrimeDeterministic64 } from './server/math/numberTheory'
import { buildRoundTrace } from './server/math/roundExplainer'
import { solovayStrassenTest } from './server/math/solovayStrassen'

const MAX_DIGITS = 2048
const UINT64_LIMIT = 1n << 64n
const VALID_ALGORITHMS = new Set<AlgorithmName>(['Fermat', 'Solovay-Strassen', 'Miller-Rabin'])
const VALID_BENCH_BITS = new Set<number>([64, 128, 256, 512])

class ApiValidationError extends Error {
  status: number
  constructor(message: string, status = 422) {
    super(message)
    this.status = status
  }
}

function parseNumber(text: unknown, carmichael = false): bigint {
  if (typeof text !== 'string' || text.length < 1 || text.length > 4096) {
    throw new ApiValidationError("2 dan boshlangan, ko'pi bilan 2048 raqamli natural son kiriting.")
  }
  const digits = text.trim().replace(/[\s_]/g, '')
  if (!digits || digits.length > MAX_DIGITS || !/^[0-9]+$/.test(digits)) {
    throw new ApiValidationError("2 dan boshlangan, ko'pi bilan 2048 raqamli natural son kiriting.")
  }
  const n = BigInt(digits)
  if (n < 2n) {
    throw new ApiValidationError("n kamida 2 bo'lishi kerak.")
  }
  if (carmichael && (n < 5n || n % 2n === 0n || n > 1_000_000n)) {
    throw new ApiValidationError("Karmaykl tajribasi uchun 5 dan 1 000 000 gacha toq son kiriting.")
  }
  return n
}

function parseIntRange(value: unknown, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new ApiValidationError(`${label} ${min} dan ${max} gacha butun son bo'lishi kerak.`)
  }
  return value
}

function serializeResult(result: PrimalityResult) {
  return {
    algorithm: result.algorithm,
    verdict: result.verdict,
    is_prime: result.is_prime,
    rounds_requested: result.rounds_requested,
    rounds_run: result.rounds_run,
    elapsed_ms: result.elapsed_ms,
    error_bound: result.error_bound,
    pre_filtered: result.pre_filtered,
    logs: result.logs.map(log => ({
      round_idx: log.round_idx,
      witness_a: log.witness_a.toString(),
      expression: log.expression,
      computed_value: log.computed_value,
      passed: log.passed,
      note: log.note,
    })),
  }
}

function inspectNumber(n: bigint, k: number) {
  const results = [
    serializeResult(fermatTest(n, k)),
    serializeResult(solovayStrassenTest(n, k)),
    serializeResult(millerRabinTest(n, k)),
  ]
  const provenComposite = results.some(r => !r.is_prime)
  const reference = n < UINT64_LIMIT ? isPrimeDeterministic64(n) : null
  let verdict: 'composite' | 'verified_prime' | 'probably_prime'
  let explanation: string

  if (provenComposite || reference === false) {
    verdict = 'composite'
    explanation = 'Murakkablik guvohi yoki deterministik etalon topildi.'
  } else if (reference === true) {
    verdict = 'verified_prime'
    explanation = '64-bitli diapazonda deterministik etalon tublikni tasdiqladi.'
  } else {
    verdict = 'probably_prime'
    explanation = "Raundlar sinovdan o'tdi; bu matematik tublik isboti emas."
  }

  const nStr = n.toString()
  return {
    n: nStr,
    bit_length: bitLength(n),
    digit_length: nStr.length,
    k,
    verdict,
    explanation,
    algorithms: results,
  }
}

async function startServer() {
  const app = express()
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', project: 'PrimeGuard', core: 'nodejs-bigint' })
  })

  app.post('/api/check', (req: Request, res: Response) => {
    try {
      const body = req.body ?? {}
      const n = parseNumber(body.n)
      const k = body.k === undefined ? 20 : parseIntRange(body.k, 1, 64, 'Raundlar (k)')
      res.json(inspectNumber(n, k))
    } catch (err) {
      if (err instanceof ApiValidationError) {
        return res.status(err.status).json({ detail: err.message })
      }
      return res.status(500).json({ detail: err instanceof Error ? err.message : 'Server xatosi' })
    }
  })

  app.post('/api/trace', (req: Request, res: Response) => {
    try {
      const body = req.body ?? {}
      const n = parseNumber(body.n)
      if (!VALID_ALGORITHMS.has(body.algorithm)) {
        throw new ApiValidationError(`Noma'lum algoritm: ${String(body.algorithm)}`)
      }
      const rawLog = body.log
      if (!rawLog || typeof rawLog !== 'object') {
        throw new ApiValidationError("Raund jurnali noto'g'ri.")
      }
      const roundIdx = parseIntRange(rawLog.round_idx, 1, 64, 'round_idx')
      const witness = parseNumber(rawLog.witness_a)
      if (
        typeof rawLog.expression !== 'string' ||
        typeof rawLog.computed_value !== 'string' ||
        typeof rawLog.passed !== 'boolean' ||
        typeof rawLog.note !== 'string'
      ) {
        throw new ApiValidationError("Raund maydonlari noto'g'ri.")
      }

      const log: RoundLog = {
        round_idx: roundIdx,
        witness_a: witness,
        expression: rawLog.expression,
        computed_value: rawLog.computed_value,
        passed: rawLog.passed,
        note: rawLog.note,
      }
      const trace = buildRoundTrace(body.algorithm, n, log)
      res.json(trace)
    } catch (err) {
      if (err instanceof ApiValidationError) {
        return res.status(err.status).json({ detail: err.message })
      }
      if (err instanceof Error && err.message) {
        return res.status(422).json({ detail: err.message })
      }
      return res.status(500).json({ detail: 'Server xatosi' })
    }
  })

  app.post('/api/carmichael', (req: Request, res: Response) => {
    try {
      const body = req.body ?? {}
      const n = parseNumber(body.n, true)
      const k = body.k === undefined ? 20 : parseIntRange(body.k, 1, 64, 'Raundlar (k)')
      const report = analyzeCarmichael(n, k)
      res.json({
        n: report.n.toString(),
        is_carmichael: report.is_carmichael,
        fermat_fooled: report.fermat_fooled,
        factorization_complete: report.factorization_complete,
        factors: report.factors,
        factor_powers: report.factor_powers,
        korselt_details: report.korselt_details,
        algorithms: [
          serializeResult(report.fermat),
          serializeResult(report.solovay_strassen),
          serializeResult(report.miller_rabin),
        ],
      })
    } catch (err) {
      if (err instanceof ApiValidationError) {
        return res.status(err.status).json({ detail: err.message })
      }
      return res.status(500).json({ detail: err instanceof Error ? err.message : 'Server xatosi' })
    }
  })

  app.post('/api/benchmark', (req: Request, res: Response) => {
    try {
      const body = req.body ?? {}
      const bitSizes: unknown = body.bit_sizes === undefined ? [64, 128, 256] : body.bit_sizes
      if (
        !Array.isArray(bitSizes) ||
        bitSizes.length < 1 ||
        bitSizes.length > 3 ||
        !bitSizes.every(b => typeof b === 'number' && VALID_BENCH_BITS.has(b))
      ) {
        throw new ApiValidationError("Bit uzunliklari 64, 128, 256 yoki 512 dan 1–3 ta bo'lishi kerak.")
      }
      if (new Set(bitSizes).size !== bitSizes.length) {
        throw new ApiValidationError('Bit uzunliklari takrorlanmasligi kerak.')
      }
      const k = body.k === undefined ? 20 : parseIntRange(body.k, 5, 64, 'Raundlar (k)')
      const trials = body.trials === undefined ? 10 : parseIntRange(body.trials, 3, 12, 'Takrorlashlar')
      const sortedBits = [...bitSizes].sort((a, b) => a - b)
      const rows = runBenchmark(sortedBits, k, trials)
      res.json({
        rows,
        config: { bit_sizes: bitSizes, k, trials },
      })
    } catch (err) {
      if (err instanceof ApiValidationError) {
        return res.status(err.status).json({ detail: err.message })
      }
      return res.status(422).json({ detail: err instanceof Error ? err.message : 'Benchmark xatosi' })
    }
  })

  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist')
    app.use(express.static(distDir))
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  } else {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  }

  const port = Number(process.env.PORT ?? 3000)
  app.listen(port, '0.0.0.0', () => {
    console.log(`PrimeGuard server listening on http://0.0.0.0:${port}`)
  })
}

startServer().catch(err => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
