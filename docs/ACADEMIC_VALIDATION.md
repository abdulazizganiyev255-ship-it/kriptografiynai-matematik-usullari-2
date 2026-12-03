# Academic & Mathematical Validation — PrimeGuard v3.3

## 1. Algorithmic Contracts

1. **Small-Prime Prefilter (`server/math/numberTheory.ts`)**
   - Checks divisibility against the first 2000 primes before range short-circuiting so composites like $561 = 3 \times 187$ receive exact factorization evidence (`prefilter_factor = 3`, `prefilter_detail`) rather than a generic rejection.
2. **Fermat Test (`server/math/fermat.ts`)**
   - Evaluates $a^{n-1} \equiv 1 \pmod n$ for independent uniform bases $a \in [2, n - 2]$ via `crypto.randomBytes` rejection sampling.
   - Never assigns a universal $2^{-k}$ false-positive error bound because Carmichael numbers (e.g. $561 = 3 \times 11 \times 17$) satisfy the congruence for every coprime base.
3. **Solovay–Strassen Test (`server/math/solovayStrassen.ts`)**
   - Computes Jacobi symbol $J(a, n)$ and Euler criterion $a^{(n-1)/2} \bmod n$, normalizing $-1 \bmod n = n - 1$.
   - Theoretical upper bound on composite false acceptance across $k$ independent uniform bases: $\le 2^{-k}$.
   - Single rounds can pass on Carmichael numbers (e.g., $a = 2$ passes for $n = 561$, whereas $a = 5$ reveals compositeness).
4. **Miller–Rabin Test (`server/math/millerRabin.ts`)**
   - Decomposes $n - 1 = 2^s \cdot d$ with odd $d$, computes $x_0 = a^d \bmod n$, and tracks modular squarings $x_r = x_{r-1}^2 \bmod n$.
   - Theoretical upper bound on composite false acceptance across $k$ independent uniform bases: $\le 4^{-k}$.

## 2. Verdict Semantics, Precision & Experimental Reproducibility

- `verified_prime` (**Aniq tub son**): assigned only when deterministic evidence holds ($n \in \text{SMALL\_PRIMES}$ or deterministic 64-bit Miller–Rabin base set for $n < 2^{64}$).
- `probably_prime` (**Ehtimoliy tub son**): assigned when $n \ge 2^{64}$ passes all probabilistic rounds; displayed distinctly from `verified_prime` (`#E4BB73` vs `#56C99A`).
- `composite` (**Aniq murakkab son**): assigned when prefiltering, deterministic reference, or a composite witness proves compositeness.
- **Educational vs. Executed Trace Separation**: Deterministic traces requested via `educational: true` with user-chosen $(n, a)$ are explicitly tagged `educational: true` and never presented as randomly sampled verification rounds.
- **Reproducible Benchmark Telemetry**: Benchmark runs record exact generated candidate integers (`candidates`), individual timing measurements (`trials_log`) with `rounds_run`, and aggregate summary rows (`rows`), exportable as summary CSV, raw trials CSV, and full JSON.
- All large integers, residues, and witnesses use arbitrary-precision `BigInt` on the server and decimal strings across JSON transport (`src/domain/contracts.ts`).
