import path from 'node:path'
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import type { MathWorkerTask } from './mathWorker.js'

export class WorkerBusyError extends Error {
  status = 503
  constructor(message = 'Server hozir band: bir vaqtdagi hisoblash limiti to‘ldi. Birozdan so‘ng qayta urinib ko‘ring.') {
    super(message)
    this.name = 'WorkerBusyError'
  }
}

export class WorkerTimeoutError extends Error {
  status = 504
  constructor(message = 'Hisoblash belgilangan vaqt chegarasidan oshdi.') {
    super(message)
    this.name = 'WorkerTimeoutError'
  }
}

export class WorkerAbortedError extends Error {
  status = 499
  constructor(message = 'So‘rov bekor qilindi.') {
    super(message)
    this.name = 'WorkerAbortedError'
  }
}

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const workerModuleUrl = pathToFileURL(path.join(currentDir, 'mathWorker.ts')).href

export class BoundedWorkerPool {
  private active = 0
  private readonly maxConcurrent: number

  constructor(maxConcurrent = 2) {
    this.maxConcurrent = Math.max(1, maxConcurrent)
  }

  get activeCount(): number {
    return this.active
  }

  run<T>(
    task: MathWorkerTask,
    options: { timeoutMs?: number; signal?: AbortSignal } = {},
  ): Promise<T> {
    if (options.signal?.aborted) {
      return Promise.reject(new WorkerAbortedError())
    }
    if (this.active >= this.maxConcurrent) {
      return Promise.reject(new WorkerBusyError())
    }

    const timeoutMs = options.timeoutMs ?? 20_000
    this.active += 1

    return new Promise<T>((resolve, reject) => {
      let settled = false
      const bootstrap = `
        import('tsx/esm/api').then(async ({ register }) => {
          register();
          await import(${JSON.stringify(workerModuleUrl)});
        }).catch(err => {
          console.error('Worker bootstrap failed:', err);
          process.exit(1);
        });
      `
      const bundledWorker = path.resolve(process.cwd(), 'server/generated/mathWorker.cjs')
      let worker: Worker
      try {
        if (process.env.VERCEL && !existsSync(bundledWorker)) {
          throw new Error('Production math worker bundle is missing')
        }
        worker = existsSync(bundledWorker)
          ? new Worker(bundledWorker)
          : new Worker(bootstrap, { eval: true })
      } catch (error) {
        this.active = Math.max(0, this.active - 1)
        reject(error)
        return
      }

      const cleanup = () => {
        if (timer) clearTimeout(timer)
        if (options.signal) {
          options.signal.removeEventListener('abort', onAbort)
        }
      }

      const finishReject = (err: Error) => {
        if (settled) return
        settled = true
        this.active = Math.max(0, this.active - 1)
        cleanup()
        void worker.terminate()
        reject(err)
      }

      const onAbort = () => {
        finishReject(new WorkerAbortedError())
      }

      if (options.signal) {
        options.signal.addEventListener('abort', onAbort, { once: true })
      }

      const timer = setTimeout(() => {
        finishReject(new WorkerTimeoutError())
      }, timeoutMs)

      worker.on('message', (msg: { ok: boolean; result?: T; error?: string }) => {
        if (settled) return
        settled = true
        this.active = Math.max(0, this.active - 1)
        cleanup()
        void worker.terminate()
        if (msg.ok) {
          resolve(msg.result as T)
        } else {
          reject(new Error(msg.error || 'Worker hisoblash xatosi'))
        }
      })

      worker.on('error', err => {
        finishReject(err instanceof Error ? err : new Error(String(err)))
      })

      worker.on('exit', code => {
        if (!settled && code !== 0) {
          finishReject(new Error(`Worker kutilmaganda to‘xtadi (kod: ${code})`))
        }
      })

      worker.postMessage(task)
    })
  }
}
