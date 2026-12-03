# PrimeGuard v3 — Design System (Mathematical Observatory)

## 1. Visual Direction
PrimeGuard v3 adopts a **Mathematical Observatory** aesthetic: calm, high-contrast scientific instrumentation paired with interactive educational inspection.

- **Canvas & Surfaces**: Restrained dark slate (`#0D1015` canvas, `#151A22` panels, `#1C232D` elevated inspector surfaces) separated by crisp `1px` borders (`#252D39`).
- **Semantic Status Colors** (always paired with explicit icons and Uzbek labels):
  - **Verified Prime (`Aniq tub son`)**: `#56C99A` (deterministic proof or `n < 2^64` reference)
  - **Probably Prime (`Ehtimoliy tub son`)**: `#E4BB73` (passed probabilistic rounds; not a proof)
  - **Composite (`Aniq murakkab son`)**: `#ED8592` (witness or factor found)
  - **Primary Accent**: `#82B4FF`
- **Anti-Slop Restraint**:
  - Zero decorative watermarks, zero glowing neon borders, zero static metadata pill capsules.
  - Tabular numerals (`font-variant-numeric: tabular-nums`) and `IBM Plex Mono` for witnesses, residues, and big integers.
  - Mathematical formulas rendered natively with KaTeX.

## 2. Information Architecture
Exactly two primary navigation destinations:
1. **Sonni tublikka tekshirish** (`PrimalityPage`):
   - Input Workbench (large-integer textarea, clear/copy/paste, live digit/bit metrics, round stepper `1–64`, non-auto-submitting presets)
   - Dominant Final Verdict Banner + JSON export
   - Aligned Three-Algorithm Comparison Matrix
   - Mathematical Round Explorer (saved `RoundLog` + `/api/trace` step verification + explicit educational demo state when prefiltered)
   - Single-Run Timing Bar Chart
   - Theoretical Error-Bound Explorer (`k = 1..64` slider + logarithmic chart for `2^-k` and `4^-k`)
   - Collapsible Carmichael & Korselt Experiment (`561 = 3 × 11 × 17` randomized test + fixed-base `a = 2` vs `a = 5` demonstration)
2. **Algoritmlarni taqqoslash** (`BenchmarkPage`):
   - Equivalent prime & semiprime candidates across `64, 128, 256, 512` bits
   - Clamped inherited round counts (`5–64`), repetitions (`3–12`, default `10`)
   - Grouped Bar Chart and Discrete Linear Line Chart (no spline interpolation between discrete bit lengths)
   - Full Statistical Table + CSV export
