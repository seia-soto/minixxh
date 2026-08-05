import test from 'ava';
import fc from 'fast-check';
import XXH from 'xxhashjs';
import { Buffer } from 'node:buffer';

import { createXxh32_v8 } from '../src/xxh32_v8.js';

test('createXxh32_v8 matches xxhashjs h32', (t) => {
  const SEED = 0x9e3779b1 | 0;
  const xxh32_v8 = createXxh32_v8();

  fc.assert(
    fc.property(fc.uint8Array({ maxLength: 1024 }), (bytes) => {
      const actual = xxh32_v8(bytes, 0, bytes.length) >>> 0;
      const expected =
        XXH.h32(Buffer.from(bytes), SEED).toNumber() >>> 0;

      t.is(actual, expected, `Uint8Array<${bytes.toString()}>`);
    }),
    {
      numRuns: 1_000_000,
      seed: 0x12345678,
    },
  );
});
