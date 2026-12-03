function generateSmallPrimes(count = 2000): bigint[] {
  const limit = 25000
  const sieve = new Uint8Array(limit + 1)
  sieve.fill(1)
  sieve[0] = 0
  sieve[1] = 0
  const maxI = Math.floor(Math.sqrt(limit))
  for (let i = 2; i <= maxI; i++) {
    if (sieve[i] === 1) {
      for (let j = i * i; j <= limit; j += i) {
        sieve[j] = 0
      }
    }
  }
  const primes: bigint[] = []
  for (let i = 2; i <= limit && primes.length < count; i++) {
    if (sieve[i] === 1) {
      primes.push(BigInt(i))
    }
  }
  return primes
}

export const SMALL_PRIMES: bigint[] = generateSmallPrimes(2000)
const SMALL_PRIMES_SET = new Set<bigint>(SMALL_PRIMES)
const DETERMINISTIC_MR_BASES_64 = [2n, 325n, 9375n, 28178n, 450775n, 9780504n, 1795265022n]
const UINT64_LIMIT = 1n << 64n

export function bitLength(n: bigint): number {
  if (n === 0n) return 0
  const abs = n < 0n ? -n : n
  return abs.toString(2).length
}

export function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  if (mod <= 0n) throw new Error('Modulus must be positive')
  if (mod === 1n) return 0n
  let result = 1n
  let b = ((base % mod) + mod) % mod
  let e = exp
  while (e > 0n) {
    if ((e & 1n) === 1n) {
      result = (result * b) % mod
    }
    e >>= 1n
    b = (b * b) % mod
  }
  return result
}

export function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

export function isPrimeDeterministic64(n: bigint): boolean {
  if (n < 0n) return false
  if (n >= UINT64_LIMIT) {
    throw new Error("Aniq 64-bit tekshiruv faqat n < 2**64 uchun kafolatlangan")
  }
  if (n < 2n) return false
  for (let i = 0; i < 25; i++) {
    const prime = SMALL_PRIMES[i]
    if (n === prime) return true
    if (n % prime === 0n) return false
  }
  let d = n - 1n
  let s = 0
  while (d % 2n === 0n) {
    d /= 2n
    s += 1
  }
  for (const base of DETERMINISTIC_MR_BASES_64) {
    const a = base % n
    if (a === 0n || a === 1n) continue
    let x = modPow(a, d, n)
    if (x === 1n || x === n - 1n) continue
    let matched = false
    for (let r = 0; r < s - 1; r++) {
      x = modPow(x, 2n, n)
      if (x === n - 1n) {
        matched = true
        break
      }
      if (x === 1n) return false
    }
    if (!matched) return false
  }
  return true
}

export function jacobiSymbol(a: bigint, n: bigint): number {
  if (n <= 0n || n % 2n === 0n) {
    throw new Error('n must be an odd positive integer')
  }
  let aa = ((a % n) + n) % n
  let nn = n
  let result = 1
  while (aa !== 0n) {
    while (aa % 2n === 0n) {
      aa /= 2n
      const mod8 = nn % 8n
      if (mod8 === 3n || mod8 === 5n) {
        result = -result
      }
    }
    if (aa % 4n === 3n && nn % 4n === 3n) {
      result = -result
    }
    const temp = aa
    aa = nn
    nn = temp
    aa %= nn
  }
  return nn === 1n ? result : 0
}

export interface SmallPrimeInspection {
  isPrime: boolean | null
  detail: string
  factor: bigint | null
}

export function inspectSmallPrimes(n: bigint): SmallPrimeInspection {
  if (n < 2n) {
    return {
      isPrime: false,
      detail: `n = ${n} ≤ 1 bo‘lgani sababli tub son emas.`,
      factor: null,
    }
  }
  if (SMALL_PRIMES_SET.has(n)) {
    return {
      isPrime: true,
      detail: `n = ${n} dastlabki ${SMALL_PRIMES.length} ta kichik tub sonlar jadvalida mavjud (aniq tub).`,
      factor: null,
    }
  }
  for (const p of SMALL_PRIMES) {
    if (n % p === 0n) {
      const quotient = n / p
      return {
        isPrime: false,
        detail: `${n} soni ${p} tub soniga qoldiqsiz bo‘linadi (${n} = ${p} × ${quotient}).`,
        factor: p,
      }
    }
  }
  const lastPrime = SMALL_PRIMES[SMALL_PRIMES.length - 1]
  if (n <= lastPrime) {
    return {
      isPrime: false,
      detail: `n = ${n} ≤ ${lastPrime} bo‘lib, kichik tub sonlar jadvalida uchramadi (murakkab son).`,
      factor: null,
    }
  }
  return {
    isPrime: null,
    detail: `${SMALL_PRIMES.length} ta kichik tub son bo‘yicha bo‘linish tekshiruvidan o‘tdi.`,
    factor: null,
  }
}

export function checkSmallPrimes(n: bigint): [boolean | null, string] {
  const res = inspectSmallPrimes(n)
  return [res.isPrime, res.detail]
}
