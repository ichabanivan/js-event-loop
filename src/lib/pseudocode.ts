// The event loop as pseudocode, and which of its lines a snapshot is on. Pure, so the UI and tests share it.
import type { Mode, Snapshot } from './engine/types.ts';

export const pseudocode: Record<Mode, readonly string[]> = {
  browser: [
    'taskQueue.push(script); // the first task',
    'while (true) {',
    '  if (taskQueue.length > 0) {',
    '    const task = taskQueue.takeOldest();',
    '    run(task);',
    '    while (microtaskQueue.length > 0) {',
    '      run(microtaskQueue.takeOldest());',
    '    }',
    '  }',
    '  if (isFrameDue()) {',
    '    for (const cb of rafCallbacks) run(cb);',
    '    render();',
    '  }',
    '  waitUntil(taskQueue.length > 0 || isFrameDue());',
    '}',
    '',
    '// Meanwhile, Web APIs fill the queues.',
    '// setTimeout, fetch, click:',
    'onTask((cb) => taskQueue.push(cb));',
    '// then, await, queueMicrotask:',
    'onMicrotask((cb) => microtaskQueue.push(cb));',
    '// requestAnimationFrame:',
    'onFrame((cb) => rafCallbacks.push(cb));',
  ],
  node: [
    'runMainModule();',
    'drain(nextTickQueue);',
    'drain(promiseQueue);',
    'while (loopIsAlive()) {',
    '  for (const phase of [timers, pending, poll, check, close]) {',
    '    for (const callback of phase.readyCallbacks()) {',
    '      run(callback);',
    '      drain(nextTickQueue);',
    '      drain(promiseQueue);',
    '    }',
    '  }',
    '}',
    '',
    "// Meanwhile, Node's APIs fill the queues.",
    '// process.nextTick:',
    'onNextTick((cb) => nextTickQueue.push(cb));',
    '// then, await, queueMicrotask:',
    'onMicrotask((cb) => promiseQueue.push(cb));',
    '// timers, I/O, setImmediate:',
    'onReady((cb, phase) => phase.queue.push(cb));',
  ],
};

/**
 * 1-based lines of `pseudocode[mode]` that the step is on; empty when the run is over.
 * With `prev`, a step that adds a callback to a queue (or hands work to a Web API) also lights the line that pushes it.
 */
export function pseudocodeLines(mode: Mode, s: Snapshot, prev?: Snapshot): number[] {
  if (s.kind === 'done') return [];
  const lines = new Set(loopLines(mode, s));
  if (prev) for (const n of pushLines(mode, s, prev)) lines.add(n);
  else if (mode === 'browser') lines.add(1); // the first step: the script is queued as the first task
  return [...lines].sort((a, b) => a - b);
}

const busy = (s: Snapshot) => s.apis.length + s.pool.waiting.length + s.pool.workers.filter(Boolean).length;

/** 1-based line of `pseudocode[mode]` containing `text`. */
const lineOf = (mode: Mode, text: string) => pseudocode[mode].findIndex((l) => l.includes(text)) + 1;

function pushLines(mode: Mode, s: Snapshot, p: Snapshot): number[] {
  const grew = (a: readonly unknown[], b: readonly unknown[]) => a.length > b.length;
  const out: number[] = [];
  if (mode === 'browser') {
    // A timer or fetch handed to Web APIs counts too: that is where its task will come from.
    if (grew(s.tasks, p.tasks) || grew(s.apis, p.apis)) out.push(lineOf(mode, 'taskQueue.push(cb)'));
    if (grew(s.micro, p.micro)) out.push(lineOf(mode, 'microtaskQueue.push'));
    if (grew(s.raf, p.raf)) out.push(lineOf(mode, 'rafCallbacks.push'));
    return out;
  }
  if (grew(s.nextTick, p.nextTick)) out.push(lineOf(mode, 'nextTickQueue.push'));
  if (grew(s.promise, p.promise)) out.push(lineOf(mode, 'promiseQueue.push'));
  const phases = Object.keys(s.q) as (keyof Snapshot['q'])[];
  if (phases.some((k) => grew(s.q[k], p.q[k])) || busy(s) > busy(p))
    out.push(lineOf(mode, 'phase.queue.push'));
  return out;
}

function loopLines(mode: Mode, s: Snapshot): number[] {
  const bottom = s.stack[0];
  // What is running: a callback from some queue, the main script (its frame has no source), or nothing.
  // A step that enters a callback is recorded before `from` is set, so `kind` covers that case.
  const ctx = s.from ?? (bottom && bottom.sourceId === undefined ? 'script' : null);
  if (mode === 'browser') {
    if (ctx === 'script') return [5]; // the script is the first task, so it runs inside run(task)
    if (ctx === 'tasks') return [5];
    if (ctx === 'micro') return [7];
    if (ctx === 'raf') return [11];
    if (s.kind === 'macro') return s.stack.length ? [4] : [14]; // empty stack: a timer expired and queued its task
    if (s.kind === 'micro') return [6, 7];
    if (s.kind === 'render') return s.stack.length ? [11] : [10, 11, 12];
    if (s.kind === 'idle' || s.kind === 'io') return [14];
    return [5]; // the script's frame just left the stack: the first task is finishing
  }
  const main = s.phase === 'main' || s.phase === null;
  if (ctx === 'script') return [1];
  if (ctx === 'nextTick' || (ctx === null && s.kind === 'micro' && s.hl === 'nextTick'))
    return main ? [2] : [8];
  if (ctx === 'promise' || (ctx === null && s.kind === 'micro')) return main ? [3] : [9];
  if (ctx !== null || (s.kind === 'macro' && s.stack.length)) return [7];
  if (s.kind === 'phase') return [5];
  if (s.kind === 'macro') return [5]; // a timer expired; it runs when the loop reaches the timers phase
  if (s.kind === 'idle' || s.kind === 'io') return [6];
  return main ? [1] : [7];
}
