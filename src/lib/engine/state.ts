// The simulation's mutable state: one explicit object per run, passed to every engine module.
// Nothing lives at module level, so a worker can run many simulations side by side.
import type { ConsoleLine, Item, Mode, PhaseName, Region, SimTimings, Snapshot, StepKind } from './types.ts';

export type Fn = (...args: unknown[]) => unknown;

/** A callback waiting in some queue; its `id` is the chip the UI moves between regions. */
export interface Job extends Item {
  fn: Fn;
  args?: unknown[];
  line: number;
  /** The user handler wrapped by fn (promise reactions), used to detect self-framed functions. */
  handler?: Fn | null;
}
export interface Timer extends Job {
  type: 'timer';
  delay: number;
  due: number;
  repeat: boolean;
  nesting: number;
}
export interface FetchOp extends Item {
  type: 'fetch';
  url: string;
  line: number;
  due: number;
  done: Fn;
}
export interface NetOp extends Item {
  type: 'net';
  line: number;
  due: number;
  fail: () => void;
}
/** Work handed to a Web API / the OS, shown in the "apis" region until it is due. */
export type ApiOp = Timer | FetchOp | NetOp;
export interface PoolJob extends Item {
  dur: number;
  done: number;
  cb: Job;
}
export interface Frame {
  id: number;
  label: string;
  line: number;
  sourceId?: number;
}

export type Settled = 'fulfilled' | 'rejected';
export interface Reaction {
  onF: Fn | null;
  onR: Fn | null;
  derived: PromiseState;
  label: string;
  line: number;
}
/** Data part of the simulated Promise; the class with behaviour is built per run in promise.ts. */
export class PromiseState {
  _state: 'pending' | Settled = 'pending';
  _value: unknown = undefined;
  _reactions: Reaction[] = [];
  _locked = false;
  _handled = false;
}

/** Thrown to unwind user code: the step limit was hit, or Node crashed on an uncaught error. */
export const STOP = { stop: true };
export const CRASH = { crash: true };
export const isSentinel = (e: unknown): boolean => e === STOP || e === CRASH;

export interface SimState {
  readonly isNode: boolean;
  /** Where promise reactions are queued: one microtask queue in the browser, the promise queue in Node. */
  readonly microRegion: Region;
  readonly timings: SimTimings;
  readonly trace: Snapshot[];
  clock: number;
  stack: Frame[];
  apis: ApiOp[];
  console: ConsoleLine[];
  // browser
  tasks: Job[];
  micro: Job[];
  raf: Job[];
  rafDue: number | null;
  rendering: boolean;
  /** HTML timer nesting level of the task that is running. */
  nesting: number;
  // node
  nextTick: Job[];
  promise: Job[];
  q: Record<PhaseName, Job[]>;
  phase: PhaseName | 'main' | null;
  iter: number;
  pool: { size: number; workers: (PoolJob | null)[]; waiting: PoolJob[] };
  env: Record<string, unknown>;
  pbkdf2Count: number;
  /** 'close' handlers of a refused socket: they move to the close queue after the pending phase. */
  deferredClose: Job[];
  drainingPromise: boolean;
  // bookkeeping
  lastId: number;
  cancelled: Set<unknown>;
  unhandled: PromiseState[];
  /** Step to record when a self-framed function pushes its frame (see runJob). */
  pendingEnter: { msg: string; kind: StepKind; hl: Region; sourceId: number } | null;
  /** Queue or phase of the callback running now (null while the main script runs). */
  runningFrom: Region | null;
}

export function createState(mode: Mode, timings: SimTimings): SimState {
  const isNode = mode === 'node';
  return {
    isNode,
    microRegion: isNode ? 'promise' : 'micro',
    timings,
    trace: [],
    runningFrom: null,
    clock: 0,
    stack: [],
    apis: [],
    console: [],
    tasks: [],
    micro: [],
    raf: [],
    rafDue: null,
    rendering: false,
    nesting: 0,
    nextTick: [],
    promise: [],
    q: { timers: [], pending: [], poll: [], check: [], close: [] },
    phase: null,
    iter: 0,
    pool: { size: 0, workers: [], waiting: [] },
    env: {},
    pbkdf2Count: 0,
    deferredClose: [],
    drainingPromise: false,
    lastId: 0,
    cancelled: new Set(),
    unhandled: [],
    pendingEnter: null,
  };
}

/** Ids are shared by frames, jobs and API ops, so a chip keeps one id across regions. */
export const nextId = (sim: SimState): number => ++sim.lastId;

export function makeJob(sim: SimState, label: string, fn: unknown, line: number, args?: unknown[]): Job {
  const job: Job = { id: nextId(sim), label, fn: fn as Fn, line };
  if (args) job.args = args;
  return job;
}

export const isTimer = (j: Job): j is Timer => 'type' in j && j.type === 'timer';
