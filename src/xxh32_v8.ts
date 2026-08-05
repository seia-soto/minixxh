import { SEED, xxh32 } from "./xxh32.js";

const PRIME32_1 = 0x9e3779b1;
const PRIME32_2 = 0x85ebca77;
const PRIME32_3 = 0xc2b2ae3d;
const PRIME32_4 = 0x27d4eb2f;
const PRIME32_5 = 0x165667b1;

const IS_LITTLE_ENDIAN =
  new Uint8Array(new Uint32Array([1]).buffer)[0]! === 1;

export function xxh32_u32_LE(
  input: Uint8Array,
  beg: number,
  end: number,
): number {
  const len = end - beg;
  const base = input.byteOffset + beg;
  const u32 = new Uint32Array(input.buffer, base, len >>> 2);
  const end4 = len - 4;
  let p = 0;
  let h32: number;

  if (len >= 16) {
    const limit16 = len - 16;
    let v1 = SEED + PRIME32_1 + PRIME32_2;
    let v2 = SEED + PRIME32_2;
    let v3 = SEED;
    let v4 = SEED - PRIME32_1;
    let lane: number;

    while (p <= limit16) {
      lane = u32[p >>> 2]!;
      v1 += Math.imul(lane, PRIME32_2);
      v1 = Math.imul((v1 << 13) | (v1 >>> 19), PRIME32_1);
      lane = u32[(p + 4) >>> 2]!;
      v2 += Math.imul(lane, PRIME32_2);
      v2 = Math.imul((v2 << 13) | (v2 >>> 19), PRIME32_1);
      lane = u32[(p + 8) >>> 2]!;
      v3 += Math.imul(lane, PRIME32_2);
      v3 = Math.imul((v3 << 13) | (v3 >>> 19), PRIME32_1);
      lane = u32[(p + 12) >>> 2]!;
      v4 += Math.imul(lane, PRIME32_2);
      v4 = Math.imul((v4 << 13) | (v4 >>> 19), PRIME32_1);
      p += 16;
    }

    h32 =
      ((v1 << 1) | (v1 >>> 31)) +
      ((v2 << 7) | (v2 >>> 25)) +
      ((v3 << 12) | (v3 >>> 20)) +
      ((v4 << 18) | (v4 >>> 14));
  } else {
    h32 = SEED + PRIME32_5;
  }

  h32 += len;

  while (p <= end4) {
    h32 += Math.imul(u32[p >>> 2]!, PRIME32_3);
    h32 = Math.imul((h32 << 17) | (h32 >>> 15), PRIME32_4);
    p += 4;
  }

  while (p < len) {
    h32 += Math.imul(input[beg + p++]!, PRIME32_5);
    h32 = Math.imul((h32 << 11) | (h32 >>> 21), PRIME32_1);
  }

  h32 ^= h32 >>> 15;
  h32 = Math.imul(h32, PRIME32_2);
  h32 ^= h32 >>> 13;
  h32 = Math.imul(h32, PRIME32_3);
  h32 ^= h32 >>> 16;

  return h32 >>> 0;
}

export function xxh32_v8(
  input: Uint8Array,
  beg: number,
  end: number,
): number {
  beg >>>= 0;
  end >>>= 0;

  if (
    IS_LITTLE_ENDIAN &&
    ((input.byteOffset + beg) & 3) === 0 &&
    end - beg > 64
  ) {
    return xxh32_u32_LE(input, beg, end);
  }

  return xxh32(input, beg, end);
}

export function createXxh32_v8(tierShaping = 16_384): (
  input: Uint8Array,
  beg: number,
  end: number,
) => number {
  // Warm up xxh32_u32_LE with a small aligned input so TurboFan
  // compiles it before the first real call. The Uint32Array view
  // allocated inside xxh32_u32_LE must be elided by EA to avoid
  // per-call heap allocation: without this warmup the
  // dispatcher's size gate delays compilation of the u32 path,
  // and EA may fail to fire on the first real (large) input.
  // This makes the fast path more deterministic rather than
  // dependent on when V8 decides to tier up.
  const b = new Uint8Array(64);
  for (let i = 0; i < 64; i++) b[i] = (i * 31 + 17) & 0xff;
  for (let i = 0; i < tierShaping; i++) xxh32_u32_LE(b, 0, 64);

  return xxh32_v8;
}
