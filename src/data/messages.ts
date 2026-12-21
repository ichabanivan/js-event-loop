// Step explanations shown in the explanation card, one builder per engine message.
// Replaces the Russian strings in engine.js (snapshot f9394b3), by group:
//   frames      → engine.js 183, 188, 209, 678
//   program     → engine.js 680-681, 690, 693, 712
//   errors      → engine.js 91, 216, 219, 502-503, 585
//   console     → engine.js 510
//   microtasks  → engine.js 237-238, 244-247, 519, 537
//   promises    → engine.js 288, 292, 299, 303-304, 315, 325, 335, 342, 362-363
//   timers      → engine.js 168, 386-387, 447
//   network     → engine.js 169-170, 406, 450, 452, 456, 483, 496
//   threadPool  → engine.js 163, 416, 422-423, 440, 553
//   browserLoop → engine.js 596, 606, 609
//   render      → engine.js 546, 613, 615-616
//   blocking    → engine.js 559, 561
//   nodeLoop    → engine.js 528-529, 631, 636, 658, 662, 672
//   PHASE_INFO  → engine.js 621-627
//   stop        → engine.js 698
import type { Locale, Widen } from '../lib/locales.ts';
import { messages as ru } from './ru/messages.ts';
import { messages as ua } from './ua/messages.ts';

export const frames = {
  /** A function call pushes a frame. */
  call: (label: string) => `${label} is called → a new frame goes on top of the call stack`,
  /** A function returns; `empty` = the stack is now empty. */
  returned: (label: string | undefined, empty: boolean) =>
    `${label ?? 'The function'} returns → its frame leaves the call stack${empty ? '. The call stack is empty' : ''}`,
  /** A queued callback finished. */
  callbackDone: (label: string, empty: boolean) =>
    `"${label}" finished → its frame leaves the call stack${empty ? '. The call stack is empty' : ''}`,
  /** Label of the bottom frame. */
  mainFrame: { node: 'main (module)', browser: 'script (global code)' },
} as const;

export const program = {
  startNode:
    'Node.js runs the module: all synchronous code runs on the call stack BEFORE the event loop starts',
  startBrowser:
    'The browser runs the script: the global code is the first task (macrotask) on the call stack',
  syncDone: 'The synchronous code is done → the call stack is empty',
  loopStart:
    'The event loop starts. Phase order: timers → pending callbacks → (idle, prepare) → poll → check → close callbacks',
  /** Prefix for a compile error in user code. */
  codeError: (message: string) => `Error in your code: ${message}`,
} as const;

export const errors = {
  missingBrace: 'missing closing brace }',
  uncaughtNode: (error: string) =>
    `Uncaught error: ${error}. In Node.js this crashes the process (exit code 1)`,
  uncaughtBrowser: (error: string) =>
    `Uncaught error: ${error}. The browser logs it to the console, and the event loop keeps running`,
  /** A Node-only API called in the browser visualizer. */
  nodeOnlyApi: (name: string) => `${name} is not defined (it's a Node.js API; browsers don't have it)`,
  /** A browser-only API called in the Node visualizer. */
  browserOnlyApi: (name: string) => `${name} is not defined (Node.js doesn't have ${name})`,
  unknownModule: (name: string) => `Cannot find module '${name}' (the simulator supports fs, crypto and net)`,
} as const;

export const console_ = {
  log: (text: string) => `console.log runs synchronously → prints "${text}"`,
} as const;

export const microtasks = {
  // browser
  drainBrowser:
    'The call stack is empty → the event loop runs ALL microtasks until the microtask queue is empty, including ones added along the way',
  runBrowser: (label: string) => `Microtask "${label}" → onto the call stack`,
  // node
  drainNode:
    'The callback is done → Node drains the microtasks: first the WHOLE nextTick queue, then the WHOLE promise queue',
  runNextTick: (label: string) =>
    `process.nextTick: "${label}" → onto the call stack (nextTick callbacks go first)`,
  runPromise: (label: string) => `Promise microtask: "${label}" → onto the call stack`,
  // both
  queueMicrotask:
    'queueMicrotask → the callback goes straight to the microtask queue (the same queue promises use)',
  /** `insidePromise` = called from a promise callback while the promise queue is draining. */
  nextTickQueued: (insidePromise: boolean) =>
    insidePromise
      ? 'process.nextTick → nextTick queue. It was queued from inside a promise callback, so it waits until the promise queue drains'
      : 'process.nextTick → nextTick queue. It runs as soon as the current callback finishes, BEFORE promise callbacks',
} as const;

export const promises = {
  /** Chip labels. */
  allItemLabel: 'Promise.all: item ready',
  raceLabel: 'Promise.race',
  noHandler: '(no handler)',
  thenableLabel: 'resolve(thenable): extra tick',
  passThroughLabel: (label: string, fulfilled: boolean) =>
    `${label} (passes the ${fulfilled ? 'value' : 'error'} through)`,
  awaitContinuationLabel: (fn: string) => `${fn}: continuation after await`,
  /** `.then()` / `.catch()` / `.finally()` registration. */
  registerPending: (method: string) =>
    `.${method}() registers a handler. The promise is still pending, so the handler waits and nothing is queued yet`,
  registerSettled: (method: string, fulfilled: boolean) =>
    `.${method}() on an already ${fulfilled ? 'fulfilled' : 'rejected'} promise → the handler goes straight to the microtask queue`,
  settled: (fulfilled: boolean, handlers: number) =>
    `The promise is ${fulfilled ? 'fulfilled' : 'rejected'} → ${handlers} ${handlers === 1 ? 'handler goes' : 'handlers go'} to the microtask queue`,
  thenable:
    'The promise was resolved with another promise (a thenable) → the spec adds two extra microtasks to unwrap it',
  await: (fn: string) =>
    `await → ${fn} pauses and leaves the call stack. Its continuation becomes a microtask once the awaited value is ready`,
} as const;

export const timers = {
  /** Chip info in Web APIs / libuv. */
  remaining: (ms: number) => (ms > 0 ? `${ms} ms left` : 'expired'),
  /** `requested` is the raw delay argument as written (undefined = omitted). */
  registeredNode: (api: string, ms: number, requested: unknown) => {
    const coerced = Number(requested) !== ms;
    const note = coerced
      ? ` (Node turns ${requested === undefined ? 'an empty delay' : String(requested)} into ${ms} ms)`
      : '';
    return `${api}: the timer is registered in libuv for ${ms} ms${note}. The callback runs in the timers phase, no sooner than ${ms} ms from now`;
  },
  /** `clampedByNesting` must be true only when the HTML nesting clamp raised the delay to 4 ms. */
  registeredBrowser: (api: string, ms: number, clampedByNesting: boolean) =>
    `${api}: the browser starts a timer in Web APIs for ${ms} ms${clampedByNesting ? ' (nesting level > 5 → at least 4 ms)' : ''}. This is a minimum delay: when it expires, the callback only joins the task queue`,
  expiredNode: (ms: number) => `The ${ms} ms timer expired → its callback waits in the timers phase queue`,
  expiredBrowser: (ms: number) =>
    `The ${ms} ms timer expired → Web APIs put its callback in the task queue (macrotasks)`,
} as const;

export const network = {
  fetchInfo: (ms: number) => `network: ${ms} ms left`,
  netInfo: (ms: number) => `connecting… ${ms} ms`,
  fetchStart: (node: boolean, ms: number) =>
    `fetch: the request goes to the network (${node ? 'libuv/undici' : 'Web APIs'}), about ${ms} ms. It returns a pending promise right away`,
  fetchResponseLabel: (url: string) => `fetch response ${url}`,
  fetchResponse: (node: boolean) =>
    `The network response arrived → a "resolve the fetch promise" task goes to the ${node ? 'poll queue' : 'task queue'}`,
  connRefused:
    'Connection refused (ECONNREFUSED) → on some systems the OS reports this error late, so its callback is deferred to the pending callbacks phase',
  socketClose: "The socket closes → its 'close' handlers go to the close callbacks phase",
  netConnect:
    'net.connect: the OS opens a non-blocking TCP socket; the connection itself uses no thread pool. (Real Node.js first resolves a host name such as localhost with dns.lookup in the thread pool; the simulator skips that step.)',
} as const;

export const threadPool = {
  /** Worker chip info. */
  workerInfo: (msLeft: number) => `${msLeft} ms`,
  /** `fs.readFile(...)` → `fs.readFile callback: …` */
  callbackLabel: (api: string, fn: string) => `${api} callback: ${fn}`,
  /** Fake data passed to a readFile callback. */
  fileContents: (path: string) => `<contents of ${path}>`,
  submitted: (label: string, thread: number, size: number, ms: number) =>
    `${label}: the work goes to the libuv thread pool (thread ${thread} of ${size}), about ${ms} ms. The JS thread doesn't wait`,
  allBusy: (label: string, size: number) =>
    `${label}: all ${size} ${size === 1 ? 'thread is' : 'threads are'} busy → the job waits for a free thread (UV_THREADPOOL_SIZE)`,
  done: (label: string, next?: string) =>
    `A thread pool thread finished "${label}" → its callback goes to the poll phase queue${next ? `; the freed thread picks up "${next}"` : ''}`,
} as const;

export const browserLoop = {
  task: (label: string) =>
    `The call stack is empty and there are no microtasks → the event loop takes ONE task from the task queue: "${label}"`,
  idle: (until: number) =>
    `The queues and the call stack are empty. The event loop idles until t = ${until} ms`,
  done: 'Done: the call stack, Web APIs and every queue are empty',
} as const;

export const render = {
  rafQueued: (frameAt: number) =>
    `requestAnimationFrame → the callback runs before the next frame is painted (about every 16 ms at 60 Hz; next frame at t = ${frameAt} ms)`,
  frameDue: (at: number) =>
    `Time to paint a frame (t = ${at} ms). Before painting, ALL requestAnimationFrame callbacks queued so far run`,
  runRaf: (label: string) => `rAF callback "${label}" → onto the call stack`,
  paint:
    "Style → Layout → Paint: the browser redraws the page. This step can't happen while the call stack is busy, which is why long-running JS freezes the UI",
} as const;

export const blocking = {
  start: (ms: number) =>
    `Heavy synchronous work for ${ms} ms. The call stack is busy → the event loop is blocked, and no callback can run`,
  end: (ms: number) =>
    `${ms} ms passed and the work is done. Everything that became ready meanwhile waits in the queues`,
} as const;

/** What each Node.js phase does (phase names as in the Node.js docs). */
export const PHASE_INFO = {
  timers: 'callbacks of setTimeout/setInterval whose time is up',
  pending: 'deferred system callbacks (for example, TCP errors such as ECONNREFUSED on some systems)',
  poll: 'I/O callbacks (fs, network). When there is nothing else to do, the event loop waits here',
  check: 'setImmediate callbacks',
  close: "'close' event handlers (socket.on('close'))",
} as const;

export type PhaseName = keyof typeof PHASE_INFO;

/** Display names, as in the Node.js docs. */
export const PHASE_NAMES: Record<PhaseName, string> = {
  timers: 'timers',
  pending: 'pending callbacks',
  poll: 'poll',
  check: 'check',
  close: 'close callbacks',
};

export const nodeLoop = {
  immediateQueued: (inCheckPhase: boolean) =>
    inCheckPhase
      ? 'setImmediate inside the check phase → the callback goes to the check phase of the NEXT iteration (that is why recursive setImmediate does not block the event loop)'
      : 'setImmediate → the callback goes to the check phase queue (it runs right after the poll phase)',
  enterPhase: (iteration: number, phase: PhaseName, queued: number) =>
    `Iteration ${iteration}, ${PHASE_NAMES[phase]} phase: ${PHASE_INFO[phase]}. ${queued ? `Queued: ${queued}` : 'The queue is empty → moving on'}`,
  runInPhase: (phase: PhaseName, label: string) =>
    `${PHASE_NAMES[phase]} phase: "${label}" → onto the call stack`,
  pollWaitIo: (until: number) =>
    `poll: no callbacks and no pending setImmediate → the event loop blocks in poll and waits for I/O to finish (until t = ${until} ms)`,
  pollWaitTimer: (until: number) =>
    `poll: nothing to do → the event loop waits here until the nearest timer (t = ${until} ms), then wraps around to timers`,
  done: 'No active timers, I/O or callbacks left → the event loop stops and the Node.js process exits',
} as const;

export const stop = {
  stepLimit: (maxSteps: number) =>
    `Stopped after ${maxSteps} steps: the simulator's step limit was reached. If the queues never empty (endless microtasks or nextTick calls), the event loop is starved, and a real tab or process would hang here`,
  /** Wall-clock limit hit while running user code in the worker. */
  timeout: (seconds: number) =>
    `Your code ran for more than ${seconds} s without finishing, so it was stopped. Check for an endless loop.`,
} as const;

const en = {
  frames,
  program,
  errors,
  console: console_,
  microtasks,
  promises,
  timers,
  network,
  threadPool,
  browserLoop,
  render,
  blocking,
  nodeLoop,
  stop,
  PHASE_INFO,
  PHASE_NAMES,
} as const;

/** src/data/<locale>/messages.ts exports `messages` in this shape. */
export type Messages = Widen<typeof en>;
const byLocale: Record<Locale, Messages> = { en, ru, ua };
export const messagesFor = (locale: Locale) => byLocale[locale];

/**
 * The current run's texts. Engine modules destructure this when they load, so the worker
 * calls setLocale() BEFORE it imports the engine (see worker.ts).
 */
export let messages: Messages = en;
export const setLocale = (locale: Locale) => {
  messages = byLocale[locale];
};
