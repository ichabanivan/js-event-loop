// The fake globals user code runs against: browser or Node APIs, wired to the simulated runtime.
import { messages } from '../../data/messages.ts';
import { nextFrameTime } from './browserLoop.ts';
import { advanceTo } from './clock.ts';
import { formatValue } from './format.ts';
import { enqueueMicrotask } from './microtasks.ts';
import { connectSocket, startFetch } from './network.ts';
import type { createPromiseApi } from './promise.ts';
import {
  currentLine,
  enterFunction,
  exitFunction,
  popFrame,
  pushFrame,
  consoleLine,
  recordCall,
  setLine,
} from './stack.ts';
import { record } from './recorder.ts';
import { makeJob, type Fn, type SimState } from './state.ts';
import { submitToPool } from './threadPool.ts';
import { addTimer, clearTimer } from './timers.ts';
import { fnLabels, pretty } from './transform.ts';

const { errors, microtasks, threadPool, render, blocking, nodeLoop } = messages;

/** Transformed code calls `__api.name(line, ...args)`; see transform.ts. */
type ApiFn = (line: number, ...args: unknown[]) => unknown;
type ApiName =
  | 'log'
  | 'setTimeout'
  | 'setInterval'
  | 'queueMicrotask'
  | 'setImmediate'
  | 'nextTick'
  | 'requestAnimationFrame'
  | 'fetch'
  | 'readFile'
  | 'pbkdf2'
  | 'blockFor';

/** Longer console.log frame labels are cut, so the stack chip stays readable. */
const LOG_FRAME_MAX = 50;
const LOG_FRAME_TRIM = new RegExp(`^(.{${LOG_FRAME_MAX}}).+$`);

const unavailable =
  (message: (name: string) => string) =>
  (name: string): ApiFn =>
  () => {
    throw new ReferenceError(message(name));
  };
const nodeOnly = unavailable(errors.nodeOnlyApi);
const browserOnly = unavailable(errors.browserOnlyApi);

export function createGlobals(
  sim: SimState,
  { SimPromise, runAsync }: ReturnType<typeof createPromiseApi>,
): Record<string, unknown> {
  const { isNode } = sim;
  const startedAt = Date.now();

  const api: Record<ApiName, ApiFn> = {
    log(line, ...args) {
      setLine(sim, line);
      const text = args.map((a) => formatValue(a, true)).join(' ');
      pushFrame(
        sim,
        `console.log(${args.map((a) => formatValue(a)).join(', ')})`.replace(LOG_FRAME_TRIM, '$1…)'),
        line,
      );
      sim.console.push(consoleLine(sim, text, 'log'));
      record(sim, messages.console.log(text), 'sync', 'console');
      popFrame(sim);
    },
    setTimeout: (line, fn, d, ...a) => addTimer(sim, line, fn, d, a, false),
    setInterval: (line, fn, d, ...a) => addTimer(sim, line, fn, d, a, true),
    queueMicrotask(line, fn) {
      setLine(sim, line);
      enqueueMicrotask(sim, makeJob(sim, `queueMicrotask: ${pretty(fn)}`, fn, line));
      recordCall(
        sim,
        `queueMicrotask(${pretty(fn)})`,
        line,
        microtasks.queueMicrotask,
        'micro',
        sim.microRegion,
      );
    },
    setImmediate: isNode
      ? (line, fn, ...args) => {
          setLine(sim, line);
          const job = makeJob(sim, `setImmediate: ${pretty(fn)}`, fn, line, args);
          sim.q.check.push(job);
          recordCall(
            sim,
            `setImmediate(${pretty(fn)})`,
            line,
            nodeLoop.immediateQueued(sim.phase === 'check'),
            'macro',
            'check',
          );
          return job.id;
        }
      : nodeOnly('setImmediate'),
    nextTick: isNode
      ? (line, fn, ...args) => {
          setLine(sim, line);
          sim.nextTick.push(makeJob(sim, `nextTick: ${pretty(fn)}`, fn, line, args));
          recordCall(
            sim,
            `process.nextTick(${pretty(fn)})`,
            line,
            microtasks.nextTickQueued(sim.drainingPromise),
            'micro',
            'nextTick',
          );
        }
      : nodeOnly('process'),
    requestAnimationFrame: isNode
      ? browserOnly('requestAnimationFrame')
      : (line, fn) => {
          setLine(sim, line);
          const job = makeJob(sim, `rAF: ${pretty(fn)}`, fn, line, [sim.clock]);
          sim.raf.push(job);
          // a callback queued while a frame is being painted waits for the next frame
          const due = sim.rendering ? nextFrameTime(sim.clock) : (sim.rafDue ??= nextFrameTime(sim.clock));
          recordCall(
            sim,
            `requestAnimationFrame(${pretty(fn)})`,
            line,
            render.rafQueued(due),
            'render',
            'raf',
          );
          return job.id;
        },
    fetch: (line, url) => startFetch(sim, SimPromise, line, url),
    readFile: isNode
      ? (line, path, opts, cb) =>
          submitToPool(
            sim,
            line,
            `fs.readFile(${formatValue(path)})`,
            'fs.readFile',
            sim.timings.readFileMs,
            typeof opts === 'function' ? opts : cb,
            [null, threadPool.fileContents(String(path))],
          )
      : nodeOnly('fs'),
    pbkdf2: isNode
      ? (line, ...a) =>
          submitToPool(
            sim,
            line,
            `crypto.pbkdf2(#${++sim.pbkdf2Count})`,
            'crypto.pbkdf2',
            sim.timings.pbkdf2Ms,
            a[5], // pbkdf2(password, salt, iterations, keylen, digest, callback)
            [null, 'derivedKey'],
          )
      : nodeOnly('crypto'),
    blockFor(line, ms) {
      const n = Math.max(0, Number(ms) || 0);
      setLine(sim, line);
      pushFrame(sim, `blockFor(${n})`, line);
      record(sim, blocking.start(n), 'sync', 'stack');
      advanceTo(sim, sim.clock + n);
      record(sim, blocking.end(n), 'sync', 'stack');
      popFrame(sim);
    },
  };
  const curLine = () => currentLine(sim);
  /**
   * The same API called without the transform's line tag (e.g. `.then(console.log)` passes it as a value).
   * Labelled with its public name, so chips read "console.log", not the wrapper's source.
   */
  const untagged = (n: ApiName, name: string = n) => {
    const fn = (...a: unknown[]) => api[n](curLine(), ...a);
    fnLabels.set(fn, name);
    return fn;
  };
  // Any property access on `process` in the browser reports it as Node-only.
  const browserProcess = new Proxy(
    {},
    {
      get: () => {
        throw new ReferenceError(errors.nodeOnlyApi('process'));
      },
    },
  );
  const clear = (id: unknown) => clearTimer(sim, id);
  const nodeModules = (): Record<string, unknown> => ({
    fs: {
      readFile: untagged('readFile', 'fs.readFile'),
      promises: {
        readFile: (p: unknown) =>
          new SimPromise((r: Fn, j: Fn) =>
            api.readFile(curLine(), p, (e: unknown, d: unknown) => (e ? j(e) : r(d))),
          ),
      },
    },
    crypto: { pbkdf2: untagged('pbkdf2', 'crypto.pbkdf2') },
    net: { connect: connect, createConnection: connect },
  });
  const connect = (port: unknown) => connectSocket(sim, port);

  // Key order matters: index.ts passes these as the compiled function's parameters.
  return {
    __api: api,
    __enter: (label: string, line: number) => enterFunction(sim, label, line),
    __exit: () => exitFunction(sim),
    __async: runAsync,
    Promise: SimPromise,
    setTimeout: untagged('setTimeout'),
    setInterval: untagged('setInterval'),
    clearTimeout: clear,
    clearInterval: clear,
    clearImmediate: isNode ? clear : nodeOnly('clearImmediate'),
    setImmediate: untagged('setImmediate'),
    queueMicrotask: untagged('queueMicrotask'),
    requestAnimationFrame: untagged('requestAnimationFrame'),
    fetch: untagged('fetch'),
    blockFor: untagged('blockFor'),
    console: Object.fromEntries(
      (['log', 'info', 'warn', 'error'] as const).map((k) => [k, untagged('log', `console.${k}`)]),
    ),
    performance: { now: () => sim.clock },
    // shortcut: only Date.now() follows the virtual clock; `new Date()` is still the real time
    Date: class extends Date {
      static override now = () => startedAt + Math.floor(sim.clock);
    },
    process: isNode
      ? { nextTick: untagged('nextTick', 'process.nextTick'), env: sim.env, platform: 'linux' }
      : browserProcess,
    __filename: isNode ? '/app/index.js' : undefined,
    require: isNode
      ? (name: unknown) => {
          const m = nodeModules()[String(name).replace(/^node:/, '')];
          if (!m) throw new Error(errors.unknownModule(String(name)));
          return m;
        }
      : nodeOnly('require'),
  };
}
