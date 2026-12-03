# PrimeGuard v3.3 — Design System (Mathematical Observatory)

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
Exactly two primary navigation destinations (accessible on mobile via focus-trapped drawer with `inert` background isolation, `Escape` close, and focus restoration):
1. **Sonni tublikka tekshirish** (`PrimalityPage`):
   - Input Workbench (starts cleanly empty `""`, live digit/bit metrics, round stepper `1–64`, non-auto-submitting presets, stale-result warning when edited inputs differ from immutable snapshot)
   - Dominant Final Verdict Banner + JSON export
   - Contextual Result-Detail Views (`Matematik asos`, `Algoritmlar`, `Nazariy ehtimollik`):
     - **Matematik asos**: Round Explorer with separated `Amaliy raund` vs `O‘quv rejimi`, exact small-prime prefilter mathematical evidence, and interactive Miller–Rabin squaring residue sequence (`x₀ →² x₁ →² …`)
     - **Algoritmlar**: Aligned Three-Algorithm Comparison Matrix (including `prefilter_factor` / `prefilter_detail`) + Single-Run Timing Bar Chart
     - **Nazariy ehtimollik**: Theoretical Error-Bound Explorer (`k = 1..64`) + Collapsible Carmichael & Korselt Experiment (`561 = 3 × 11 × 17`)
2. **Algoritmlarni taqqoslash** (`BenchmarkPage`):
   - Equivalent prime & semiprime candidates across `64, 128, 256, 512` bits executed inside bounded worker threads
   - Grouped Bar Chart and Discrete Linear Line Chart
   - Full Statistical Table, reproducible candidate & individual trial records (`candidates`, `trials_log`), plus Summary CSV, Raw Trials CSV, and Full JSON Report exports
