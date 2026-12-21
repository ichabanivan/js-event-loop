// Contract between the simulator (engine) and the visualizer UI. Owned by the lead.
// A simulation is a list of immutable snapshots; the UI renders snapshot[i] and animates
// items whose `id` moves between regions from snapshot[i - 1] to snapshot[i].

export type Mode = 'browser' | 'node';

export type StepKind = 'sync' | 'micro' | 'macro' | 'io' | 'render' | 'phase' | 'idle' | 'done' | 'error';

/** Region the step is about; the UI highlights it. */
export type Region =
  'stack' | 'console' | 'apis' | 'tasks' | 'micro' | 'raf' | 'nextTick' | 'promise' | 'pool' | PhaseName;

export type PhaseName = 'timers' | 'pending' | 'poll' | 'check' | 'close';

export interface Item {
  /** Stable for the whole life of a callback: the same id travels from Web APIs to a queue. */
  readonly id: number;
  readonly label: string;
}

export interface StackFrame extends Item {
  /** id of the queue item this frame came from, so the UI can fly it from the queue to the stack. */
  readonly sourceId?: number;
}

export interface ApiItem extends Item {
  readonly type: 'timer' | 'fetch' | 'net';
  /** Human-readable status, e.g. "2 ms left". */
  readonly info: string;
}

export interface Worker extends Item {
  readonly info: string;
}

export interface ConsoleLine {
  readonly text: string;
  readonly type: 'log' | 'error';
  /** Queue or phase of the callback that printed it; absent for the main script. */
  readonly source?: Region;
}

export interface Snapshot {
  readonly msg: string;
  readonly kind: StepKind;
  readonly hl: Region | null;
  /** Virtual time in ms. */
  readonly clock: number;
  /** 1-based line in the user's code; 0 = none. */
  readonly line: number;
  /** Queue or phase of the callback that is running; null for the main script and between callbacks. */
  readonly from: Region | null;
  readonly stack: readonly StackFrame[];
  readonly apis: readonly ApiItem[];
  readonly console: readonly ConsoleLine[];
  // browser
  readonly tasks: readonly Item[];
  readonly micro: readonly Item[];
  readonly raf: readonly Item[];
  readonly rendering: boolean;
  // node
  readonly nextTick: readonly Item[];
  readonly promise: readonly Item[];
  readonly q: Readonly<Record<PhaseName, readonly Item[]>>;
  readonly phase: PhaseName | 'main' | null;
  readonly iter: number;
  readonly pool: {
    readonly size: number;
    readonly workers: readonly (Worker | null)[];
    readonly waiting: readonly Item[];
  };
}

export interface SimTimings {
  readonly readFileMs: number;
  readonly pbkdf2Ms: number;
  readonly fetchMs: number;
  readonly nodeIterationMs: number;
  readonly maxSteps: number;
  /** Wall-clock limit for running user code in the worker. */
  readonly timeoutMs: number;
}

export type SimResult =
  { readonly ok: true; readonly trace: readonly Snapshot[] } | { readonly ok: false; readonly error: string };
