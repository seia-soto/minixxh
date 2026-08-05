import xxhash from 'xxhash-wasm';

import { SEED, xxh32 } from '../src/xxh32.js';
import {
  createXxh32_v8,
  xxh32_u32_LE,
} from '../src/xxh32_v8.js';
import { CASES, createInput, runBench } from './runner.js';

const { h32Raw } = await xxhash();
const xxh32_v8 = createXxh32_v8();

for (const benchCase of CASES) {
  const input = createInput(benchCase.size);

  const expected = xxh32(input, 0, input.length) >>> 0;
  const v8Hash = xxh32_v8(input, 0, input.length) >>> 0;
  const u32Hash = xxh32_u32_LE(input, 0, input.length) >>> 0;
  const wasmHash = h32Raw(input, SEED) >>> 0;

  if (
    wasmHash !== expected ||
    v8Hash !== expected ||
    u32Hash !== expected
  ) {
    throw new Error(
      `hash mismatch: expected=${expected}, xxhash-wasm=${wasmHash}, v8=${v8Hash}, u32=${u32Hash}`,
    );
  }

  console.log(
    `Input: ${benchCase.label} x ${benchCase.iterations.toLocaleString()}`,
  );

  runBench(
    {
      name: 'minixxh',
      hash: () => xxh32(input, 0, input.length) >>> 0,
    },
    benchCase,
  );

  runBench(
    {
      name: 'minixxh-v8',
      hash: () => xxh32_v8(input, 0, input.length) >>> 0,
    },
    benchCase,
  );

  runBench(
    {
      name: 'minixxh-u32le',
      hash: () => xxh32_u32_LE(input, 0, input.length) >>> 0,
    },
    benchCase,
  );

  runBench(
    {
      name: 'xxhash-wasm',
      hash: () => h32Raw(input, SEED) >>> 0,
    },
    benchCase,
  );
}
