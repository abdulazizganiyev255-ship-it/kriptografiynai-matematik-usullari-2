import { analyzeCarmichael } from './carmichael.js'
import { fermatTest } from './fermat.js'
import { millerRabinTest } from './millerRabin.js'
import { type PrimalityResult } from './models.js'
import { bitLength, isPrimeDeterministic64 } from './numberTheory.js'
import { solovayStrassenTest } from './solovayStrassen.js'

const UINT64_LIMIT = 1n << 64n

export function serializeResult(result: PrimalityResult) {
  return {
    algorithm: result.algorithm,
    verdict: result.verdict,
    is_prime: result.is_prime,
    rounds_requested: result.rounds_requested,
    rounds_run: result.rounds_run,
    elapsed_ms: result.elapsed_ms,
    error_bound: result.error_bound,
    pre_filtered: result.pre_filtered,
    prefilter_detail: result.prefilter_detail ?? null,
    prefilter_factor: result.prefilter_factor ?? null,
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

export function executeCheckPayload(n: bigint, k: number) {
  const results = [
    serializeResult(fermatTest(n, k)),
    serializeResult(solovayStrassenTest(n, k)),
    serializeResult(millerRabinTest(n, k)),
  ]
  const provenComposite = results.some(r => !r.is_prime)
  const reference = n < UINT64_LIMIT ? isPrimeDeterministic64(n) : null
  const preFilteredEvidence = results.find(r => r.pre_filtered && r.prefilter_detail)?.prefilter_detail
  let verdict: 'composite' | 'verified_prime' | 'probably_prime'
  let explanation: string

  if (provenComposite || reference === false) {
    verdict = 'composite'
    explanation = preFilteredEvidence
      ? `Dastlabki kichik tub sonlar tekshiruvida aniqlandi: ${preFilteredEvidence}`
      : 'Murakkablik guvohi yoki deterministik etalon topildi.'
  } else if (reference === true) {
    verdict = 'verified_prime'
    explanation = preFilteredEvidence
      ? `Dastlabki tekshiruv va 64-bitli etalon tasdiqladi: ${preFilteredEvidence}`
      : '64-bitli diapazonda deterministik etalon tublikni tasdiqladi.'
  } else {
    verdict = 'probably_prime'
    explanation = 'Barcha raundlar sinovdan o‘tdi; bu matematik tublik isboti emas.'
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

export function executeCarmichaelPayload(n: bigint, k: number) {
  const report = analyzeCarmichael(n, k)
  return {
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
  }
}
