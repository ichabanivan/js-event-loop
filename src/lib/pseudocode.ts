// The event loop as pseudocode, and which of its lines a snapshot is on. Pure, so the UI and tests share it.
import type { Mode, Snapshot } from './engine/types.ts';

export const pseudocode: Record<Mode, readonly string[]> = {
  browser: [
    'runScript(); // the script is the first task',
    'while (true) {',
    '  const task = taskQueue.takeOldest();',
    '  run(task);',
    '  while (microtaskQueue.length > 0) {',
    '    run(microtaskQueue.takeOldest());',
    '  }',
    '  if (isFrameDue()) {',
    '    for (const cb of rafCallbacks) run(cb);',
    '    styleLayoutPaint();',
    '  }',
    '  waitUntil(taskQueue.length > 0 || isFrameDue());',
    '}',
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
  ],
};

/** 1-based lines of `pseudocode[mode]` that the step is on; empty when the run is over. */
export function pseudocodeLines(mode: Mode, s: Snapshot): number[] {
  if (s.kind === 'done') return [];
  const bottom = s.stack[0];
  // What is running: a callback from some queue, the main script (its frame has no source), or nothing.
  // A step that enters a callback is recorded before `from` is set, so `kind` covers that case.
  const ctx = s.from ?? (bottom && bottom.sourceId === undefined ? 'script' : null);
  if (mode === 'browser') {
    if (ctx === 'script') return [1];
    if (ctx === 'tasks') return [4];
    if (ctx === 'micro') return [6];
    if (ctx === 'raf') return [9];
    if (s.kind === 'macro') return s.stack.length ? [3] : [12]; // empty stack: a timer expired and queued its task
    if (s.kind === 'micro') return [5, 6];
    if (s.kind === 'render') return s.stack.length ? [9] : [8, 9, 10];
    if (s.kind === 'idle' || s.kind === 'io') return [12];
    return [1];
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
