# PrimeGuard — DESIGN.md (Obsidian Precision v2.1)

## 1. Loyiha Maqsadi va Dizayn Falsafasi
**Maqsad:** Sonlarni tublikka tekshiruvchi ehtimollikka asoslangan algoritmlarning kompleks dasturiy ta'minotini ishlab chiqish.
PrimeGuard — bu «neon hacker dashboard» emas, balki **akademik va ilmiy aniqlikka ega laboratoriya interfeysi**.

Dizayn uchta etalon tizimning intizomli sintezi asosida qurilgan:
1. **Uber Base (`uber/baseweb`):** Yuqori o‘qiluvchanlik (*go big on legibility*), bitta aniq asosiy harakat aksenti (`--accent: #2AD0EC`), 4px/8px tizimli bo‘shliqlar, `tabular-nums` raqam tekislash.
2. **Apple HIG (`apple-design-system` & `hig-doctor`):** *Restraint × Surface* intizomi — sun’iy AI neon gradientlaridan voz kechish, nozik `1px rgba(255,255,255,0.09)` chegaralar, kamida `12px` matn o‘lchami, WCAG AA (4.5:1+) kontrast, dekorativ ikonkalarda `aria-hidden="true"`.
3. **60fps GPU-Composited Motion (`60fps.design`):** Barcha animatsiyalar faqat `transform` va `opacity` orqali bajariladi (`cubic-bezier(0.22, 1, 0.36, 1)`), `scaleX` progress bar, `prefers-reduced-motion` to‘liq qo‘llab-quvvatlanadi.

## 2. Rang va Semantik Tokenlar
| Token | Qiymat | Vazifa |
|---|---|---|
| `--canvas` | `#070D1A` | Asosiy fon |
| `--sidebar` | `#0A1222` | Yon navigatsiya paneli |
| `--surface` | `#0F1B30` | Asosiy kartalar va panellar |
| `--surface-elevated` | `#14233C` | Jadval sarlavhalari, ikkilamchi tugmalar |
| `--accent` | `#2AD0EC` | Yagona asosiy harakat (CTA) |
| `--green` | `#2AD89B` | Aniq tub / Ehtimoliy tub |
| `--red` | `#FF7B93` | Aniq murakkab / Guvoh topildi |
| `--amber` | `#F0BE72` | Ogohlantirish / Karmaykl o‘quv eslatmasi |
| Algoritm spektral ranglari | `#9B8AFB` (Ferma), `#2CCBF2` (Solovay–Strassen), `#E27CE8` (Miller–Rabin) | Karta yuqori chizig‘i va grafik ustunlari |

## 3. O‘zbekcha Kriptografiya Copywriting Standarti
- **«Probabilistik»** o‘rniga → **«Ehtimoliy»** (yoki «Ehtimollikka asoslangan»).
- **«Murakkablik guvohi: Topilmadi»** (elak/dastlabki bo‘linishda) o‘rniga → **«Dastlabki bo‘linishda»** / **«Kichik tublar ro‘yxati»**.
- **«Murakkab (semiprime)»** → **«Murakkab son (yarimtub, p × q)»**.
- **Algoritm belgilari:** Ferma → `aⁿ⁻¹`, Solovay–Strassen → `(a/n)`, Miller–Rabin → `2ˢ·d`.
- O‘zbekcha tipografik belgilar: `o‘`, `g‘`, `’` barcha ekranlarda bir xil ishlatiladi.
