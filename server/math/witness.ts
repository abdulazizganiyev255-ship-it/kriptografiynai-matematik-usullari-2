import { randomBytes } from 'node:crypto'
import { bitLength, gcd } from './numberTheory.js'

export const MAX_ROUNDS = 4096

export function validateInputs(n: bigint, k: number): void {
  if (typeof n !== 'bigint') {
    throw new TypeError("n butun son bo'lishi kerak")
  }
  if (!Number.isInteger(k) || k < 1 || k > MAX_ROUNDS) {
    throw new RangeError(`k 1 dan ${MAX_ROUNDS} gacha butun son bo'lishi kerak`)
  }
}

export function randBits(bits: number): bigint {
  if (bits <= 0) return 0n
  const byteCount = Math.ceil(bits / 8)
  const buf = randomBytes(byteCount)
  const hex = buf.toString('hex')
  const val = BigInt('0x' + hex)
  const excessBits = byteCount * 8 - bits
  return val >> BigInt(excessBits)
}

export function randBelow(limit: bigint): bigint {
  if (limit <= 0n) throw new RangeError('limit must be > 0')
  if (limit === 1n) return 0n
  const bits = bitLength(limit - 1n)
  while (true) {
    const candidate = randBits(bits)
    if (candidate < limit) {
      return candidate
    }
  }
}

export function drawWitness(n: bigint, coprimeOnly = false): bigint {
  if (n < 5n || n % 2n === 0n) {
    throw new RangeError("Asos tanlash uchun n >= 5 toq butun son bo'lishi kerak")
  }
  while (true) {
    const a = randBelow(n - 3n) + 2n
    if (!coprimeOnly || gcd(a, n) === 1n) {
      return a
    }
  }
}
