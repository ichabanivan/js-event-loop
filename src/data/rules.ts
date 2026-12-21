// Cheat sheets and color legends. `body` may contain inline `code` in backticks.
// Replaces the Russian <details> blocks in index.html (snapshot f9394b3), lines 219-247.
import type { Widen } from '../lib/locales.ts';

export type Rule = { readonly title: string; readonly body: string };
/** Region colors, named after their --token in global.css. */
export type RegionColor = 'sync' | 'micro' | 'macro' | 'tick' | 'io' | 'render' | 'frame' | 'phase';
export type LegendItem = { readonly label: string; readonly color: RegionColor };

export const browserRules = {
  title: 'Browser event loop rules: cheat sheet',
  rules: [
    {
      title: 'One thread, one call stack.',
      body: 'While anything is on the call stack, no callback can run and the page cannot repaint.',
    },
    {
      title: 'Web APIs run outside JS.',
      body: 'Timers, network and DOM events run outside the JS thread. When a result is ready, the callback only joins a queue.',
    },
    {
      title: 'One loop turn.',
      body: 'Take one task (macrotask) → run all microtasks → if a frame is due: `requestAnimationFrame` callbacks → render → next turn.',
    },
    {
      title: 'Microtasks.',
      body: '`then/catch/finally`, the code after `await`, and `queueMicrotask`. New microtasks run in the same pass, so an endless chain starves both timers and rendering.',
    },
    {
      title: 'An async function runs synchronously until its first `await`.',
      body: 'The code after `await` always runs as a microtask, even for `await null`.',
    },
    {
      title: '`setTimeout(fn, 0)` sets a minimum delay.',
      body: 'It is not an exact time. After 5 levels of nesting, the browser raises it to 4 ms.',
    },
    {
      title: 'Resolving with a promise adds extra ticks.',
      body: 'When a promise is resolved with another promise (`resolve(promise)`, or `return promise` from an async function), extra microtask ticks appear.',
    },
    {
      title: 'Don’t starve the event loop.',
      body: 'Long synchronous code (the book’s “don’t starve the event loop”) blocks everything. Split the work into chunks or move it to a Web Worker.',
    },
  ],
  legend: [
    { label: 'sync', color: 'sync' },
    { label: 'microtask', color: 'micro' },
    { label: 'macrotask', color: 'macro' },
    { label: 'I/O, network', color: 'io' },
    { label: 'render', color: 'render' },
    { label: 'stack frame', color: 'frame' },
  ],
} as const;

export const nodeRules = {
  title: 'Node.js event loop rules: cheat sheet',
  source: 'Based on the book “Distributed Systems with Node.js” by Thomas Hunter II and the Node.js docs',
  rules: [
    {
      title: 'The whole module runs first.',
      body: 'Then the nextTick queue, then the promise queue, and only then does the event loop start. ES modules differ: the main code itself runs inside a promise job, so its promise callbacks run before its nextTick callbacks.',
    },
    {
      title: 'Phases go in a circle.',
      body: 'timers → pending callbacks → idle, prepare → poll → check → close callbacks. Each phase has its own queue (timers are ordered by expiry time): it runs its callbacks, then moves on to the next phase.',
    },
    {
      title: 'After every callback (Node.js ≥ 11),',
      body: 'the whole `process.nextTick` queue runs, then the whole promise queue. nextTick callbacks go before promise callbacks, with one exception: a nextTick queued from inside a promise callback waits until the promise queue drains.',
    },
    {
      title: '`setTimeout(fn, 0)` means 1 ms in Node.js.',
      body: 'In the main module, the order of `setTimeout(0)` and `setImmediate` is not guaranteed. Inside an I/O callback, `setImmediate` always runs first.',
    },
    {
      title: '`setImmediate` called in the check phase goes to the next iteration,',
      body: 'so the event loop stays alive. A recursive `process.nextTick` never gives control back: “never break up work using process.nextTick()”.',
    },
    {
      title: 'poll waits.',
      body: 'If there are no callbacks and no pending `setImmediate`, the event loop waits here for I/O to finish or for the nearest timer.',
    },
    {
      title: 'The libuv thread pool',
      body: 'serves fs, crypto, dns.lookup and zlib: 4 threads by default, up to 1024 with `UV_THREADPOOL_SIZE`. Networking uses non-blocking OS sockets, not the thread pool.',
    },
    {
      title: 'Don’t release Zalgo.',
      body: 'A callback must always be asynchronous. Deliver early errors with `process.nextTick(cb, err)`.',
    },
    {
      title: 'The process exits',
      body: 'when no active timers, I/O or callbacks are left. An uncaught exception or an unhandled rejection crashes it.',
    },
  ],
  legend: [
    { label: 'nextTick', color: 'tick' },
    { label: 'promise', color: 'micro' },
    { label: 'phase callback', color: 'macro' },
    { label: 'libuv / I/O', color: 'io' },
    { label: 'active phase', color: 'phase' },
    { label: 'stack frame', color: 'frame' },
  ],
} as const;

export const rules = { browser: browserRules, node: nodeRules } as const;
/** src/data/<locale>/rules.ts exports `rules` in this shape. */
export type RulesStrings = Widen<typeof rules>;
