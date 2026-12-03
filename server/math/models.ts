export type AlgorithmName = 'Fermat' | 'Solovay-Strassen' | 'Miller-Rabin'

export interface RoundLog {
  round_idx: number
  witness_a: bigint
  expression: string
  computed_value: string
  passed: boolean
  note: string
}

export interface PrimalityResult {
  algorithm: AlgorithmName
  n: bigint
  bit_length: number
  is_prime: boolean
  verdict: 'Prime' | 'Probably Prime' | 'Composite'
  rounds_requested: number
  rounds_run: number
  error_bound: string
  elapsed_ms: number
  pre_filtered: boolean
  prefilter_detail?: string
  prefilter_factor?: string | null
  logs: RoundLog[]
}
