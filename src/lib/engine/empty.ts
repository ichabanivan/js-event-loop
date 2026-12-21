// The state before anything runs. Tiny and dependency-free, so the UI can import it without the engine.
import type { Snapshot } from './types.ts';

/** Pool size shown before the first pool job sets it (libuv's default). */
export const DEFAULT_POOL_SIZE = 4;

/** Every region empty: shown before the first run and after an error. */
export const EMPTY_SNAPSHOT: Snapshot = {
  msg: '',
  kind: 'idle',
  hl: null,
  clock: 0,
  line: 0,
  from: null,
  stack: [],
  apis: [],
  console: [],
  tasks: [],
  micro: [],
  raf: [],
  rendering: false,
  nextTick: [],
  promise: [],
  q: { timers: [], pending: [], poll: [], check: [], close: [] },
  phase: null,
  iter: 0,
  pool: { size: DEFAULT_POOL_SIZE, workers: Array(DEFAULT_POOL_SIZE).fill(null), waiting: [] },
};
