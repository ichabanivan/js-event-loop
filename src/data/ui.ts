// Every UI string of the visualizer. US English.
// Replaces the Russian strings in index.html (snapshot f9394b3).
import type { Widen } from '../lib/locales.ts';

/** Toolbar. `key` is the keyboard shortcut shown in tooltips. */
export const toolbar = {
  example: { label: 'Example', aria: 'Choose an example' },
  step: { label: 'Step', title: 'Step forward (→)', aria: 'Step forward' },
  back: { label: 'Back', title: 'Step back (←)', aria: 'Step back' },
  play: { label: 'Play', title: 'Play (Space)', aria: 'Play' },
  pause: { label: 'Pause', title: 'Pause (Space)', aria: 'Pause' },
  restart: { label: 'Restart', title: 'Back to the first step (Home)', aria: 'Restart' },
  edit: { label: 'Edit', title: 'Edit the code', aria: 'Edit the code' },
  /** Visible only while editing. */
  run: { label: 'Run', title: 'Run the code (Ctrl/Cmd+Enter)', aria: 'Run the code' },
  scrubber: { aria: 'Step', valueText: (step: number, total: number) => `Step ${step} of ${total}` },
  speed: { label: 'Speed', aria: 'Playback speed', slow: 'Slow', fast: 'Fast' },
} as const;

/** Headings for the example picker, in order. Keys are the `group` field of each example's frontmatter. */
export const exampleGroups = {
  basics: 'Basics',
  promises: 'Promises and async/await',
  rendering: 'Long tasks and rendering',
  queues: 'nextTick, promises and timers',
  phases: 'Event loop phases',
  io: 'Thread pool and starvation',
  together: 'Everything together',
  practice: 'Practice: predict the output',
} as const;
export type ExampleGroup = keyof typeof exampleGroups;

export const editor = {
  aria: 'Code editor',
  /** Shown while the editor is focused (keyboard trap escape, WCAG 2.1.2). */
  leaveHint: 'Press Esc, then Tab to leave the editor',
  errorLine: (line: number) => `Check line ${line}: the code cannot be read from there`,
} as const;

/** "Predict the output": guess the console order before stepping. */
export const predict = {
  title: 'Predict the output',
  intro: 'Before you step, click the lines in the order you think they will print.',
  pool: 'Lines to place',
  yours: 'Your order',
  emptyYours: 'Click a line above to place it first',
  undo: 'Undo',
  reset: 'Start over',
  reveal: 'Show the answer',
  answer: 'Real order',
  score: (right: number, total: number) =>
    right === total
      ? `All ${total} in the right place. Step through to see why.`
      : `${right} of ${total} in the right place. Step through to see why.`,
  placeAria: (text: string) => `Place “${text}” next`,
  right: 'right place',
  wrong: 'wrong place',
} as const;

/** The book-style explanation under the visualizer. */
export const walkthrough = {
  title: (example: string) => `Walkthrough: ${example}`,
  lead: 'What happens in this example, in order, and why.',
} as const;

export const panels = {
  code: {
    title: 'Code',
    hintEditing: 'Press Run or Ctrl/Cmd+Enter',
    hintRunning: 'The highlighted line is running',
    line: (n: number) => `line ${n}`,
  },
  pseudocode: {
    title: 'Event loop, as pseudocode',
    subtitle: 'Highlighted: what the loop is doing now, and the queue a callback was just added to',
  },
  console: {
    title: 'Console',
    empty: 'Nothing logged yet',
    /** Tag on each line: where the code that printed it was queued. */
    source: {
      main: 'sync',
      micro: 'microtask',
      promise: 'promise',
      nextTick: 'nextTick',
      tasks: 'task',
      raf: 'rAF',
      timers: 'timers',
      pending: 'pending',
      poll: 'poll',
      check: 'check',
      close: 'close',
    },
    sourceAria: (text: string, from: string) => `${text}, printed from ${from}`,
  },
  explain: {
    aria: 'Step explanation',
    next: (title: string) => `Next example: ${title}`,
  },
  callStack: {
    title: 'Call stack',
    subtitle: 'One thread, one thing at a time',
    empty: 'The call stack is empty',
  },
  webApis: { title: 'Web APIs', subtitle: 'Timers and network run outside the JS thread' },
  microtaskQueue: { title: 'Microtask queue', subtitle: 'then / await / queueMicrotask: all of them run' },
  taskQueue: { title: 'Task queue (macrotasks)', subtitle: 'setTimeout, events, network: one per loop turn' },
  render: {
    title: 'requestAnimationFrame → Render',
    subtitle: 'About every 16 ms at 60 Hz, if the call stack is free',
    pipeline: 'Style → Layout → Paint',
  },
  nodeMain: { title: 'main', subtitle: "The module's synchronous code (before the event loop starts)" },
  nodeMicrotasks: {
    title: 'Microtasks',
    subtitle: 'After every callback in any phase, and after main',
    nextTick: '1. nextTick queue',
    promise: '2. Promise / queueMicrotask',
  },
  libuv: {
    title: 'libuv',
    subtitle: 'The thread pool and the OS work in parallel with JS',
    timersAndSockets: 'Timers (libuv heap) and sockets (OS)',
    threadPool: 'Thread pool (fs, crypto, dns.lookup, zlib)',
    threadPoolSized: (size: number) =>
      `Thread pool: ${size} ${size === 1 ? 'thread' : 'threads'} (fs, crypto, dns.lookup, zlib)`,
    waiting: 'Waiting for a free thread',
    thread: (n: number) => `thread ${n}`,
    threadBusy: (n: number, info: string) => `thread ${n} · ${info}`,
    free: 'free',
    more: (n: number) => `${n} more`,
  },
  /** Generic empty state for a queue. */
  emptyQueue: 'empty',
} as const;

/** Node.js phases, in loop order. Names as in the Node.js docs. */
export const phases = [
  { id: 'timers', name: 'timers', desc: 'setTimeout / setInterval' },
  { id: 'pending', name: 'pending callbacks', desc: 'Deferred system errors (TCP)' },
  { id: 'idle', name: 'idle, prepare', desc: 'Internal to libuv; no JS runs', internal: true },
  { id: 'poll', name: 'poll', desc: 'I/O callbacks (fs, network); the event loop waits here' },
  { id: 'check', name: 'check', desc: 'setImmediate' },
  { id: 'close', name: 'close callbacks', desc: "socket.on('close')" },
] as const;

export const phaseRing = {
  aria: 'Node.js event loop phases',
  iteration: (n: number) => `Iteration ${n}`,
  centerMain: 'main',
  centerIteration: 'iteration',
} as const;

/** Labels for the step kind badge. Keys match the engine's `kind`. */
export const stepKinds = {
  ready: 'ready',
  running: 'running',
  sync: 'sync',
  micro: 'microtask',
  macro: 'macrotask',
  io: 'I/O',
  render: 'render',
  phase: 'loop phase',
  idle: 'waiting',
  done: 'done',
  error: 'stopped',
} as const;

export const clock = {
  /** e.g. "t = 3 ms · iteration 2"; `ms` comes formatted with its unit. */
  time: (ms: string, where?: string | null) => (where ? `t = ${ms} · ${where}` : `t = ${ms}`),
  main: 'main',
  iteration: (n: number) => `iteration ${n}`,
} as const;

/** The event loop indicator between the call stack and the queues. */
export const loopIndicator = {
  stackBusy: 'Event loop is waiting: the call stack is busy',
  idle: 'Event loop is idle',
  checkingQueues: 'Event loop: the call stack is empty → checking the queues',
  done: 'Event loop: all done',
} as const;

export const intro = {
  running: 'Running your code…',
  browser:
    'Browser: watch code move through the call stack, Web APIs, the task queue and the microtask queue. Press Step to begin.',
  node: 'Node.js: watch callbacks move through the event loop phases, with the nextTick and promise queues running in between. Press Step to begin.',
} as const;

/** Virtual-time constants the footnote describes. Keep in sync with the engine. */
export const SIM_DEFAULTS = {
  readFileMs: 0.5,
  pbkdf2Ms: 40,
  fetchMs: 30,
  nodeIterationMs: 1,
  /** Virtual time before the first timers phase (Node.js startup). Not part of SimTimings. */
  nodeBootstrapMs: 0.5,
  maxSteps: 900,
  timeoutMs: 5000,
  /** Frames before a RangeError (real engines allow about 10,000; the simulator shows the overflow quickly). */
  maxStackFrames: 40,
} as const;

export type SimTimings = {
  readFileMs: number;
  pbkdf2Ms: number;
  fetchMs: number;
  nodeIterationMs: number;
  maxSteps: number;
};

export const footnote = {
  /** Inline `code` in backticks, as in rules.ts. */
  timing: (t: SimTimings = SIM_DEFAULTS) =>
    `This is a simulator with virtual time: fs.readFile takes ${t.readFileMs} ms, crypto.pbkdf2 ${t.pbkdf2Ms} ms, fetch ${t.fetchMs} ms, Node.js startup ${SIM_DEFAULTS.nodeBootstrapMs} ms, one Node.js loop iteration about ${t.nodeIterationMs} ms, and a run stops after ${t.maxSteps} steps.`,
  supported:
    "Supported: `setTimeout/Interval`, `setImmediate`, `process.nextTick`, `Promise`, `async/await`, `queueMicrotask`, `requestAnimationFrame`, `fetch`, `require('fs'|'crypto'|'net')` and `blockFor(ms)` (simulates heavy synchronous work). Not simulated: top-level `await` and call-stack frames for arrow functions.",
  infiniteLoop: `Code that runs longer than ${SIM_DEFAULTS.timeoutMs / 1000} s (for example, an endless \`while\` loop) is stopped.`,
  stackLimit: `The call stack holds ${SIM_DEFAULTS.maxStackFrames} frames; one more throws \`RangeError: Maximum call stack size exceeded\` (real engines allow about 10,000).`,
} as const;

/** Every translatable table above; src/data/<locale>/ui.ts exports the same shape. */
export const ui = {
  toolbar,
  exampleGroups,
  editor,
  predict,
  walkthrough,
  panels,
  phases,
  phaseRing,
  stepKinds,
  clock,
  loopIndicator,
  intro,
  footnote,
};
export type UiStrings = Widen<typeof ui>;
