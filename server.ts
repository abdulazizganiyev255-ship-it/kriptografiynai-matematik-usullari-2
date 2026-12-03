import express, { type Request, type Response } from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { type DetailedBenchmarkReport } from './server/math/benchmark'
import { type AlgorithmName, type RoundLog } from './server/math/models'
import { buildRoundTrace } from './server/math/roundExplainer'
import { executeCheckPayload } from './server/math/service'
import {
  BoundedWorkerPool,
  WorkerAbortedError,
  WorkerBusyError,
  WorkerTimeoutError,
} from './server/workerRunner'

const MAX_DIGITS = 2048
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

function attachRequestAbort(req: Request, res: Response): AbortController {
  const controller = new AbortController()
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort()
    }
  })
  return controller
}

function handleApiError(res: Response, err: unknown) {
  if (err instanceof ApiValidationError) {
    return res.status(err.status).json({ detail: err.message })
  }
  if (err instanceof WorkerBusyError || err instanceof WorkerTimeoutError) {
    return res.status(err.status).json({ detail: err.message })
  }
  if (err instanceof WorkerAbortedError) {
    return res.status(499).end()
  }
  return res.status(500).json({ detail: err instanceof Error ? err.message : 'Server xatosi' })
}

async function startServer() {
  const app = express()
  const workerPool = new BoundedWorkerPool(2)
  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', project: 'PrimeGuard', core: 'nodejs-bigint' })
  })

  app.post('/api/check', async (req: Request, res: Response) => {
    const controller = attachRequestAbort(req, res)
    try {
      const body = req.body ?? {}
      const n = parseNumber(body.n)
      const k = body.k === undefined ? 20 : parseIntRange(body.k, 1, 64, 'Raundlar (k)')
      const nStr = n.toString()

      // Keep small/fast checks instantaneous; offload heavy arbitrary-precision workloads to bounded worker
      if (nStr.length > 64 || k > 24) {
        const payload = await workerPool.run(
          { type: 'check', n: nStr, k },
          { timeoutMs: 15_000, signal: controller.signal },
        )
        return res.json(payload)
      }

      return res.json(executeCheckPayload(n, k))
    } catch (err) {
      return handleApiError(res, err)
    }
  })

  app.post('/api/trace', (req: Request, res: Response) => {
    try {
      const body = req.body ?? {}
      const n = parseNumber(body.n)
      if (!VALID_ALGORITHMS.has(body.algorithm)) {
        throw new ApiValidationError(`Noma'lum algoritm: ${String(body.algorithm)}`)
      }

      if (body.educational === true) {
        const witness = parseNumber(body.witness_a)
        const syntheticLog: RoundLog = {
          round_idx: 1,
          witness_a: witness,
          expression: 'educational',
          computed_value: '',
          passed: false,
          note: "O'quv namoyishi",
        }
        const trace = buildRoundTrace(body.algorithm, n, syntheticLog)
        return res.json({
          steps: trace.steps,
          computed_pass: trace.computed_pass,
          matches_log: true,
          truncated: trace.truncated,
          educational: true,
        })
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
      return res.json({
        ...trace,
        educational: false,
      })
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

  app.post('/api/carmichael', async (req: Request, res: Response) => {
    const controller = attachRequestAbort(req, res)
    try {
      const body = req.body ?? {}
      const n = parseNumber(body.n, true)
      const k = body.k === undefined ? 20 : parseIntRange(body.k, 1, 64, 'Raundlar (k)')
      const payload = await workerPool.run(
        { type: 'carmichael', n: n.toString(), k },
        { timeoutMs: 15_000, signal: controller.signal },
      )
      return res.json(payload)
    } catch (err) {
      return handleApiError(res, err)
    }
  })

  app.post('/api/benchmark', async (req: Request, res: Response) => {
    const controller = attachRequestAbort(req, res)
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
      const report = await workerPool.run<DetailedBenchmarkReport>(
        { type: 'benchmark', bitSizes: sortedBits, k, trials },
        { timeoutMs: 30_000, signal: controller.signal },
      )
      return res.json({
        rows: report.rows,
        candidates: report.candidates,
        trials_log: report.trials_log,
        config: {
          bit_sizes: bitSizes,
          k,
          trials,
          warmup_excluded: true,
          runtime: 'nodejs-bigint',
          timestamp_iso: new Date().toISOString(),
        },
      })
    } catch (err) {
      if (err instanceof ApiValidationError) {
        return res.status(err.status).json({ detail: err.message })
      }
      if (err instanceof WorkerBusyError || err instanceof WorkerTimeoutError) {
        return res.status(err.status).json({ detail: err.message })
      }
      if (err instanceof WorkerAbortedError) {
        return res.status(499).end()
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
