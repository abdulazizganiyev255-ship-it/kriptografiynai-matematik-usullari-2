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
  prefilter_detail?: string | null
  prefilter_factor?: string | null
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
  educational?: boolean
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

export interface BenchmarkCandidateRecord {
  bit_length: number
  candidate_type: string
  value: string
  bit_length_actual: number
  digit_length: number
}

export interface BenchmarkTrialRecord {
  bit_length: number
  candidate_type: string
  algorithm: AlgorithmName
  trial_index: number
  elapsed_ms: number
  rounds_requested: number
  rounds_run: number
  verdict: string
  error_bound: string
  pre_filtered: boolean
}

export interface BenchmarkResponse {
  rows: BenchmarkRow[]
  candidates: BenchmarkCandidateRecord[]
  trials_log: BenchmarkTrialRecord[]
  config: {
    bit_sizes: number[]
    k: number
    trials: number
    warmup_excluded?: boolean
    runtime?: string
    timestamp_iso?: string
  }
}

export interface PresetCandidate {
  value: string
  label: string
  note: string
}
