import { type AlgorithmName, type RoundLog } from './models.js'
import { gcd, jacobiSymbol, modPow } from './numberTheory.js'

const MAX_VISIBLE_SQUARES = 128
const ALGORITHMS: readonly AlgorithmName[] = ['Fermat', 'Solovay-Strassen', 'Miller-Rabin']

export interface TraceStep {
  title: string
  formula: string
  value: string
  explanation: string
  status: 'pass' | 'fail' | 'info'
}

export interface RoundTrace {
  steps: TraceStep[]
  matches_log: boolean
  computed_pass: boolean
  truncated: boolean
}

export function buildRoundTrace(
  algorithm: string,
  n: bigint,
  log: RoundLog,
): RoundTrace {
  if (!ALGORITHMS.includes(algorithm as AlgorithmName)) {
    throw new Error(`Noma'lum algoritm: ${algorithm}`)
  }
  if (n < 5n || n % 2n === 0n) {
    throw new Error("Raund tafsilotlari uchun n >= 5 toq butun son bo'lishi kerak")
  }
  const a = log.witness_a
  if (a < 2n || a > n - 2n) {
    throw new Error('Raunddagi asos a ruxsat etilgan oraliqda emas')
  }

  const steps: TraceStep[] = []
  let truncated = false

  const add = (
    title: string,
    formula: string,
    value: string | number | bigint,
    explanation: string,
    status: 'pass' | 'fail' | 'info' = 'info',
  ) => {
    steps.push({
      title,
      formula,
      value: String(value),
      explanation,
      status,
    })
  }

  const finish = (passed: boolean, value: string, explanation: string): RoundTrace => {
    add(
      'Raund xulosasi',
      '\\text{guvoh topildi yoki sinovdan o\'tildi}',
      passed ? "Sinovdan o'tdi" : 'Murakkablik guvohi topildi',
      explanation,
      passed ? 'pass' : 'fail',
    )
    return {
      steps,
      computed_pass: passed,
      matches_log: passed === log.passed && value === log.computed_value,
      truncated,
    }
  }

  add(
    'Tanlangan tasodifiy asos',
    '2 \\leq a \\leq n - 2',
    `a = ${a}`,
    `Algoritm avval bajargan ${log.round_idx}-raunddagi asos saqlandi. Qayta tasodifiy son tanlanmaydi.`,
  )

  const factor = gcd(a, n)
  add(
    "O'zaro tublikni tekshirish",
    'g = \\gcd(a,n)',
    `g = ${factor}`,
    "Agar EKUB 1 dan katta bo'lsa, umumiy bo'luvchi topilgan va n murakkab.",
    factor > 1n ? 'fail' : 'pass',
  )
  if (factor > 1n) {
    return finish(false, factor.toString(), `EKUB(${a}, ${n}) = ${factor} > 1.`)
  }

  if (algorithm === 'Fermat') {
    const value = modPow(a, n - 1n, n)
    add(
      "Modul bo'yicha darajaga oshirish",
      'v = a^{n-1}\\bmod n',
      `v = ${value}`,
      "Fermatning kichik teoremasi bo'yicha tub n uchun v = 1 bo'lishi shart.",
    )
    const passed = value === 1n
    add(
      'Fermat shartini solishtirish',
      'v \\stackrel{?}{=} 1',
      `${value} ${passed ? '=' : '≠'} 1`,
      passed
        ? 'Shart bajarilishi tublikni isbotlamaydi: Karmaykl sonlari ham buni bajarishi mumkin.'
        : 'Tenglik bajarilmadi, demak n aniq murakkab.',
      passed ? 'pass' : 'fail',
    )
    return finish(passed, value.toString(), 'Fermat sinovining ushbu raundi yakunlandi.')
  }

  if (algorithm === 'Solovay-Strassen') {
    const j = jacobiSymbol(a, n)
    const jMod = ((BigInt(j) % n) + n) % n
    const value = modPow(a, (n - 1n) / 2n, n)
    add(
      'Yakobi belgisini hisoblash',
      'J = \\left(\\frac{a}{n}\\right), \\quad J_n = J \\bmod n',
      `J = ${j}; J mod n = ${jMod}`,
      "Yakobi belgisi -1, 0 yoki 1 bo'lishi mumkin.",
    )
    add(
      'Eyler darajasini hisoblash',
      'v = a^{(n-1)/2}\\bmod n',
      `v = ${value}`,
      "Yakobi belgisi bilan taqqoslanadigan modul bo'yicha qoldiq.",
    )
    const passed = value === jMod
    add(
      'Eyler–Yakobi mezoni',
      'v \\stackrel{?}{\\equiv} J \\pmod n',
      `${value} ${passed ? '=' : '≠'} ${jMod} (mod ${n})`,
      passed
        ? "Ushbu asos sinovdan o'tdi; bu hali tublik isboti emas."
        : 'Mos kelmadi: murakkablik guvohi topildi.',
      passed ? 'pass' : 'fail',
    )
    const recorded = `${value} vs ${jMod} (J=${j})`
    return finish(passed, recorded, 'Solovay–Strassen raundi yakunlandi.')
  }

  let d = n - 1n
  let s = 0
  while (d % 2n === 0n) {
    d /= 2n
    s += 1
  }
  add(
    'n − 1 ni ajratish',
    'n-1 = 2^s d, \\quad d\\ \\text{toq}',
    `s = ${s}; d = ${d}`,
    'Miller–Rabin testi toq d va kvadratlashlar ketma-ketligidan foydalanadi.',
  )

  let x = modPow(a, d, n)
  add(
    'Dastlabki qoldiq',
    'x_0 = a^d\\bmod n',
    `x0 = ${x}`,
    "x0 = 1 yoki x0 = n − 1 bo'lsa, raund shu yerda sinovdan o'tadi.",
  )
  if (x === 1n || x === n - 1n) {
    return finish(true, x.toString(), 'Dastlabki Miller–Rabin sharti bajarildi.')
  }

  let passed = false
  let previous = x
  for (let r = 1; r < s; r++) {
    previous = x
    x = modPow(x, 2n, n)
    if (r <= MAX_VISIBLE_SQUARES) {
      add(
        `Kvadratlash: ${r}-qadam`,
        `x_{${r}} = x_{${r - 1}}^2\\bmod n`,
        `${previous}² mod ${n} = ${x}`,
        "Agar n − 1 ga yetilsa, raund o'tadi. Agar 1 ga kutilmaganda qaytilsa, n murakkab.",
        x === n - 1n ? 'pass' : x === 1n ? 'fail' : 'info',
      )
    } else {
      truncated = true
    }

    if (x === n - 1n) {
      passed = true
      break
    }
    if (x === 1n) {
      break
    }
  }

  let explanation: string
  if (x === 1n) {
    explanation = `1 ning trivial bo'lmagan kvadrat ildizi topildi: ${previous}² ≡ 1 (mod ${n}).`
  } else if (passed) {
    explanation = `Kvadratlash zanjirida n − 1 = ${n - 1n} ga erishildi.`
  } else {
    explanation = `n − 1 = ${n - 1n} ga erishilmadi; murakkablik guvohi bor.`
  }

  if (truncated) {
    explanation += ` Dastlabki ${MAX_VISIBLE_SQUARES} ta kvadratlash ko'rsatildi; qolganlari natijani hisoblashda hisobga olindi.`
  }
  return finish(passed, x.toString(), explanation)
}
