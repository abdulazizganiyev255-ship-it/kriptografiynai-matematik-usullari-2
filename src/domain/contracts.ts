export type AlgorithmName = 'Fermat' | 'Solovay-Strassen' | 'Miller-Rabin'
export type Verdict = 'verified_prime' | 'probably_prime' | 'composite'

export interface RoundLog {
  round_idx: number
  witness_a: string
  expression: string
  computed_value: string
  passed: boolean
  note: string
}

export interface AlgorithmResult {
  algorithm: AlgorithmName
  verdict: 'Prime' | 'Probably Prime' | 'Composite'
  is_prime: boolean
  rounds_requested: number
  rounds_run: number
  elapsed_ms: number
  error_bound: string
  pre_filtered: boolean
  logs: RoundLog[]
}

export interface HealthResponse {
  status: string
  project: string
  core: string
}

export interface CheckResponse {
  n: string
  bit_length: number
  digit_length: number
  k: number
  verdict: Verdict
  explanation: string
  algorithms: AlgorithmResult[]
}

export interface TraceStep {
  title: string
  formula: string
  value: string
  explanation: string
  status: 'pass' | 'fail' | 'info'
}

export interface TraceResponse {
  steps: TraceStep[]
  matches_log: boolean
  computed_pass: boolean
  truncated: boolean
}

export interface CarmichaelResponse {
  n: string
  is_carmichael: boolean | null
  fermat_fooled: boolean
  factorization_complete: boolean
  factors: number[]
  factor_powers: [number, number][]
  korselt_details: string[]
  algorithms: AlgorithmResult[]
}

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

export interface BenchmarkResponse {
  rows: BenchmarkRow[]
  config: {
    bit_sizes: number[]
    k: number
    trials: number
  }
}

export interface PresetCandidate {
  value: string
  label: string
  note: string
}
