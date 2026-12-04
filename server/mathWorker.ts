import { parentPort } from 'node:worker_threads'
import { runBenchmarkDetailed } from './math/benchmark.js'
import { executeCarmichaelPayload, executeCheckPayload } from './math/service.js'

export type MathWorkerTask =
  | { type: 'check'; n: string; k: number }
  | { type: 'carmichael'; n: string; k: number }
  | { type: 'benchmark'; bitSizes: number[]; k: number; trials: number }

export function handleWorkerTask(task: MathWorkerTask): unknown {
  if (task.type === 'check') {
    return executeCheckPayload(BigInt(task.n), task.k)
  }
  if (task.type === 'carmichael') {
    return executeCarmichaelPayload(BigInt(task.n), task.k)
  }
  if (task.type === 'benchmark') {
    return runBenchmarkDetailed(task.bitSizes, task.k, task.trials)
  }
  throw new Error('Noma’lum worker vazifasi')
}

if (parentPort) {
  parentPort.on('message', (task: MathWorkerTask) => {
    try {
      const result = handleWorkerTask(task)
      parentPort?.postMessage({ ok: true, result })
    } catch (error) {
      parentPort?.postMessage({
        ok: false,
        error: error instanceof Error ? error.message : 'Worker hisoblash xatosi',
      })
    }
  })
}
