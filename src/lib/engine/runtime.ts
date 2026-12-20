// Runtime: fake browser/Node APIs, a spec-like Promise on the simulated microtask queues,
// and both event loops. Records one Snapshot per step. Ported from engine.js.
import { messages } from '../../data/messages.ts';
import { SIM_DEFAULTS } from '../../data/ui.ts';
import { fnLabels, pretty, selfFramed } from './transform.ts';
import type {
  ApiItem,
  ConsoleLine,
  Item,
  Mode,
  PhaseName,
  Region,
  SimTimings,
  Snapshot,
  StackFrame,
  StepKind,
} from './types.ts';

const {
  frames,
  program,
  errors,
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
} = messages;

export type Fn = (...args: unknown[]) => unknown;
export type CompiledFn = (...globals: unknown[]) => unknown;
type ApiFn = (line: number, ...args: unknown[]) => unknown;

const STOP = { stop: true };
const CRASH = { crash: true };
const isSentinel = (e: unknown): boolean => e === STOP || e === CRASH;

interface Job extends Item {
  fn: Fn;
  args?: unknown[];
  line: number;
  /** The user handler wrapped by fn (promise reactions), used to detect self-framed functions. */
  handler?: Fn | null;
}
interface Timer extends Job {
  type: 'timer';
  delay: number;
  due: number;
  repeat: boolean;
  nesting: number;
}
interface FetchOp extends Item {
  type: 'fetch';
  url: string;
  line: number;
  due: number;
  done: Fn;
}
interface NetOp extends Item {
  type: 'net';
  line: number;
  due: number;
  fail: () => void;
}
type ApiOp = Timer | FetchOp | NetOp;
interface PoolJob extends Item {
  dur: number;
  done: number;
  cb: Job;
}
interface Frame {
  id: number;
  label: string;
  line: number;
  sourceId?: number;
}
type LoopEvent =
  | { kind: 'api'; time: number; id: number; a: ApiOp }
  | { kind: 'pool'; time: number; id: number; w: PoolJob; i: number };
interface Sock {
  on(ev: string, cb: Fn): Sock;
  once(ev: string, cb: Fn): Sock;
  destroy(): Sock;
  end(): Sock;
}

const isTimer = (j: Job): j is Timer => 'type' in j && j.type === 'timer';
const vis = (a: readonly Item[]): Item[] => a.map((x) => ({ id: x.id, label: x.label }));

export function createRuntime(mode: Mode, T: SimTimings) {
  const isNode = mode === 'node';
  const microRegion: Region = isNode ? 'promise' : 'micro';
  const S = {
    clock: 0,
    stack: [] as Frame[],
    apis: [] as ApiOp[],
    console: [] as ConsoleLine[],
    // browser
    tasks: [] as Job[],
    micro: [] as Job[],
    raf: [] as Job[],
    rafDue: null as number | null,
    rendering: false,
    nesting: 0,
    // node
    nextTick: [] as Job[],
    promise: [] as Job[],
    q: { timers: [], pending: [], poll: [], check: [], close: [] } as Record<PhaseName, Job[]>,
    phase: null as PhaseName | 'main' | null,
    iter: 0,
    pool: { size: 0, workers: [] as (PoolJob | null)[], waiting: [] as PoolJob[] },
    env: {} as Record<string, unknown>,
    hashN: 0,
    /** 'close' handlers of a refused socket: they move to the close queue after the pending phase. */
    deferredClose: [] as Job[],
    drainingPromise: false,
  };
  const trace: Snapshot[] = [];
  const cancelled = new Set<unknown>();
  const unhandled: SimPromise[] = [];
  let seq = 0;
  const nextId = () => ++seq;

  function snap(msg: string, kind: StepKind, hl: Region | null, force = false): void {
    if (!force && trace.length >= T.maxSteps) throw STOP;
    const top = S.stack.at(-1);
    trace.push({
      msg,
      kind,
      hl,
      clock: S.clock,
      line: top ? top.line : 0,
      stack: S.stack.map((f): StackFrame =>
        f.sourceId === undefined
          ? { id: f.id, label: f.label }
          : { id: f.id, label: f.label, sourceId: f.sourceId },
      ),
      apis: S.apis.map((a): ApiItem => ({ id: a.id, label: a.label, type: a.type, info: apiInfo(a) })),
      console: S.console.slice(),
      tasks: vis(S.tasks),
      micro: vis(S.micro),
      raf: vis(S.raf),
      rendering: S.rendering,
      nextTick: vis(S.nextTick),
      promise: vis(S.promise),
      q: {
        timers: vis(S.q.timers),
        pending: vis(S.q.pending),
        poll: vis(S.q.poll),
        check: vis(S.q.check),
        close: vis(S.q.close),
      },
      phase: S.phase,
      iter: S.iter,
      pool: {
        size: S.pool.size || 4,
        workers: S.pool.workers.map(
          (w) =>
            w && { id: w.id, label: w.label, info: threadPool.workerInfo(Math.max(0, w.done - S.clock)) },
        ),
        waiting: vis(S.pool.waiting),
      },
    });
  }
  function apiInfo(a: ApiOp): string {
    const left = Math.max(0, a.due - S.clock);
    if (a.type === 'timer') return timers.remaining(left);
    if (a.type === 'fetch') return network.fetchInfo(left);
    return network.netInfo(left);
  }

  function fmt(v: unknown, top = false): string {
    if (typeof v === 'string') return top ? v : JSON.stringify(v);
    if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (v instanceof SimPromise) return `Promise { <${v._state}> }`;
    if (v && typeof v === 'object') {
      try {
        return JSON.stringify(v);
      } catch {
        return String(v);
      }
    }
    return String(v);
  }

  /* stack frames */
  function curLine(): number {
    return S.stack.at(-1)?.line ?? 0;
  }
  function push(label: string, line: number, sourceId?: number): void {
    const frame: Frame = { id: nextId(), label, line: line || curLine() };
    if (sourceId !== undefined) frame.sourceId = sourceId;
    S.stack.push(frame);
  }
  function pop(): void {
    S.stack.pop();
  }
  function at(line: number): void {
    const top = S.stack.at(-1);
    if (line && top) top.line = line;
  }
  let pendingEnter: { msg: string; kind: StepKind; hl: Region; sourceId: number } | null = null;
  function enter(label: string, line: number): void {
    const m = pendingEnter;
    pendingEnter = null;
    push(label, line, m?.sourceId);
    if (m) snap(m.msg, m.kind, m.hl);
    else snap(frames.call(label), 'sync', 'stack');
  }
  function exit(): void {
    const f = S.stack.at(-1);
    pop();
    snap(frames.returned(f?.label, !S.stack.length), 'sync', 'stack');
  }
  /** Run a callback that came from a queue; its frame carries the queue item's id. */
  function run(job: Job, msg: string, kind: StepKind, hl: Region): void {
    const fn = job.handler ?? job.fn;
    const depth = S.stack.length;
    const own = selfFramed(fn);
    if (own) pendingEnter = { msg, kind, hl, sourceId: job.id };
    else {
      push(job.label, job.line, job.id);
      snap(msg, kind, hl);
    }
    try {
      job.fn(...(job.args ?? []));
    } catch (e) {
      if (isSentinel(e)) throw e;
      pendingEnter = null;
      S.stack.length = depth;
      uncaught(e);
      return;
    }
    pendingEnter = null;
    if (!own) {
      pop();
      snap(frames.callbackDone(job.label, !S.stack.length), kind, 'stack');
    }
  }
  function uncaught(e: unknown, inPromise = false): void {
    S.console.push({ text: `Uncaught ${inPromise ? '(in promise) ' : ''}${fmt(e)}`, type: 'error' });
    if (isNode) {
      snap(errors.uncaughtNode(fmt(e)), 'error', 'console', true);
      throw CRASH;
    }
    snap(errors.uncaughtBrowser(fmt(e)), 'error', 'console');
  }

  /* microtasks */
  function enqueueMicro(job: Job): void {
    (isNode ? S.promise : S.micro).push(job);
  }
  function checkUnhandled(): void {
    let p: SimPromise | undefined;
    while ((p = unhandled.shift())) if (!p._handled) uncaught(p._value, true);
  }
  function drain(): void {
    let j: Job | undefined;
    if (!isNode) {
      if (S.micro.length) {
        snap(microtasks.drainBrowser, 'micro', 'micro');
        while ((j = S.micro.shift())) run(j, microtasks.runBrowser(j.label), 'micro', 'micro');
      }
      return checkUnhandled();
    }
    if (!S.nextTick.length && !S.promise.length) return checkUnhandled();
    snap(microtasks.drainNode, 'micro', 'nextTick');
    do {
      while ((j = S.nextTick.shift())) run(j, microtasks.runNextTick(j.label), 'micro', 'nextTick');
      S.drainingPromise = true;
      while ((j = S.promise.shift())) run(j, microtasks.runPromise(j.label), 'micro', 'promise');
      S.drainingPromise = false;
    } while (S.nextTick.length);
    checkUnhandled();
  }

  /* Promise implementation that uses the simulated microtask queue */
  interface Reaction {
    onF: Fn | null;
    onR: Fn | null;
    derived: SimPromise;
    label: string;
    line: number;
  }
  type State = 'pending' | 'fulfilled' | 'rejected';
  class SimPromise {
    _state: State = 'pending';
    _value: unknown = undefined;
    _reactions: Reaction[] = [];
    _locked = false;
    _handled = false;
    constructor(executor: unknown) {
      if (typeof executor !== 'function') throw new TypeError('Promise resolver is not a function');
      let done = false;
      const res = (v: unknown) => {
        if (!done) {
          done = true;
          resolveP(this, v);
        }
      };
      const rej = (e: unknown) => {
        if (!done) {
          done = true;
          settle(this, 'rejected', e);
        }
      };
      fnLabels.set(res, 'resolve');
      fnLabels.set(rej, 'reject');
      try {
        (executor as Fn)(res, rej);
      } catch (e) {
        if (isSentinel(e)) throw e;
        rej(e);
      }
    }
    _then(onF: unknown, onR: unknown, label: string, line: number): SimPromise {
      const derived = new SimPromise(() => {});
      const r: Reaction = {
        onF: typeof onF === 'function' ? (onF as Fn) : null,
        onR: typeof onR === 'function' ? (onR as Fn) : null,
        derived,
        label,
        line,
      };
      this._handled = true;
      if (this._state === 'pending') this._reactions.push(r);
      else queueReaction(r, this._state, this._value);
      return derived;
    }
    then(onF?: unknown, onR?: unknown): SimPromise {
      return this._then(onF, onR, 'then: ' + pretty(onF), curLine());
    }
    catch(onR?: unknown): SimPromise {
      return this._then(undefined, onR, 'catch: ' + pretty(onR), curLine());
    }
    finally(f?: unknown): SimPromise {
      return this.finally_(0, f);
    }
    // Called by transformed code: `.then(` becomes `.then_(line,`.
    then_(line: number, onF?: unknown, onR?: unknown): SimPromise {
      return userThen(this, line, 'then', onF, onR);
    }
    catch_(line: number, onR?: unknown): SimPromise {
      return userThen(this, line, 'catch', undefined, onR);
    }
    finally_(line: number, f?: unknown): SimPromise {
      const lbl = 'finally: ' + pretty(f);
      return userThen(
        this,
        line,
        'finally',
        (v: unknown) => SimPromise.resolve((f as Fn)()).then(() => v),
        (e: unknown) =>
          SimPromise.resolve((f as Fn)()).then(() => {
            throw e;
          }),
        lbl,
      );
    }
    static resolve(v?: unknown): SimPromise {
      return v instanceof SimPromise ? v : new SimPromise((r: Fn) => r(v));
    }
    static reject(e?: unknown): SimPromise {
      return new SimPromise((_r: Fn, j: Fn) => j(e));
    }
    static all(list: Iterable<unknown>): SimPromise {
      return new SimPromise((res: Fn, rej: Fn) => {
        const arr = Array.from(list);
        const out: unknown[] = [];
        let left = arr.length;
        if (!left) res(out);
        arr.forEach((x, i) =>
          SimPromise.resolve(x)._then(
            (v: unknown) => {
              out[i] = v;
              if (--left === 0) res(out);
            },
            rej,
            promises.allItemLabel,
            curLine(),
          ),
        );
      });
    }
    static race(list: Iterable<unknown>): SimPromise {
      return new SimPromise((res: Fn, rej: Fn) =>
        Array.from(list).forEach((x) => SimPromise.resolve(x)._then(res, rej, promises.raceLabel, curLine())),
      );
    }
  }
  function userThen(
    p: SimPromise,
    line: number,
    name: string,
    onF: unknown,
    onR: unknown,
    lbl?: string,
  ): SimPromise {
    at(line);
    const h = name === 'catch' ? onR : onF;
    const label = lbl ?? `${name}: ${h ? pretty(h) : promises.noHandler}`;
    push(lbl ? `.${lbl.replace(': ', '(')})` : `.${name}(${h ? pretty(h) : ''})`, line);
    const d = p._then(onF, onR, label, line);
    snap(
      p._state === 'pending'
        ? promises.registerPending(name)
        : promises.registerSettled(name, p._state === 'fulfilled'),
      'micro',
      microRegion,
    );
    pop();
    return d;
  }
  function settle(p: SimPromise, state: 'fulfilled' | 'rejected', value: unknown): void {
    if (p._state !== 'pending') return;
    p._state = state;
    p._value = value;
    const rs = p._reactions;
    p._reactions = [];
    rs.forEach((r) => queueReaction(r, state, value));
    if (state === 'rejected' && !p._handled) unhandled.push(p);
    if (rs.length) snap(promises.settled(state === 'fulfilled', rs.length), 'micro', microRegion);
  }
  function resolveP(p: SimPromise, x: unknown): void {
    if (p._state !== 'pending' || p._locked) return;
    if (x === p) return settle(p, 'rejected', new TypeError('Chaining cycle detected for promise'));
    if (x !== null && (typeof x === 'object' || typeof x === 'function')) {
      let then: unknown;
      try {
        then = (x as { then?: unknown }).then;
      } catch (e) {
        return settle(p, 'rejected', e);
      }
      if (typeof then === 'function') {
        p._locked = true;
        enqueueMicro({
          id: nextId(),
          label: promises.thenableLabel,
          line: curLine(),
          fn: () => {
            let called = false;
            try {
              (then as Fn).call(
                x,
                (v: unknown) => {
                  if (!called) {
                    called = true;
                    p._locked = false;
                    resolveP(p, v);
                  }
                },
                (e: unknown) => {
                  if (!called) {
                    called = true;
                    settle(p, 'rejected', e);
                  }
                },
              );
            } catch (e) {
              if (isSentinel(e)) throw e;
              if (!called) settle(p, 'rejected', e);
            }
          },
        });
        return snap(promises.thenable, 'micro', microRegion);
      }
    }
    settle(p, 'fulfilled', x);
  }
  function queueReaction(r: Reaction, state: 'fulfilled' | 'rejected', value: unknown): void {
    const handler = state === 'fulfilled' ? r.onF : r.onR;
    enqueueMicro({
      id: nextId(),
      label: handler ? r.label : promises.passThroughLabel(r.label, state === 'fulfilled'),
      line: r.line,
      handler,
      fn: () => {
        if (!handler)
          return state === 'fulfilled' ? resolveP(r.derived, value) : settle(r.derived, 'rejected', value);
        let res: unknown;
        try {
          res = handler(value);
        } catch (e) {
          if (isSentinel(e)) throw e;
          return settle(r.derived, 'rejected', e);
        }
        resolveP(r.derived, res);
      },
    });
  }

  /** An async function body runs as a generator; each await = a promise reaction. */
  function asyncRun(genFn: () => Generator<unknown, unknown, unknown>, label: string): SimPromise {
    const outer = new SimPromise(() => {});
    const gen = genFn();
    const step = (method: 'next' | 'throw', arg?: unknown): void => {
      let r: IteratorResult<unknown, unknown>;
      try {
        r = method === 'next' ? gen.next(arg) : gen.throw(arg);
      } catch (e) {
        if (isSentinel(e)) throw e;
        return settle(outer, 'rejected', e);
      }
      if (r.done) return resolveP(outer, r.value);
      SimPromise.resolve(r.value)._then(
        (v: unknown) => step('next', v),
        (e: unknown) => step('throw', e),
        promises.awaitContinuationLabel(label),
        curLine(),
      );
      snap(promises.await(label), 'micro', microRegion);
    };
    step('next');
    return outer;
  }

  /* timers & other async sources */
  function addTimer(line: number, fn: unknown, delay: unknown, args: unknown[], repeat: boolean): number {
    if (typeof fn !== 'function') throw new TypeError('The "callback" argument must be of type function');
    at(line);
    let d = Math.trunc(Number(delay)) || 0;
    let nesting = 0;
    let clamped = false;
    if (isNode) {
      if (!(d >= 1 && d <= 2147483647)) d = 1;
    } else {
      if (d < 0) d = 0;
      if (S.nesting > 5 && d < 4) {
        d = 4; // HTML spec clamp for deeply nested timers
        clamped = true;
      }
      nesting = S.nesting + 1;
    }
    const name = repeat ? 'setInterval' : 'setTimeout';
    const t: Timer = {
      id: nextId(),
      label: `${name}: ${pretty(fn)}`,
      type: 'timer',
      fn: fn as Fn,
      args,
      line,
      delay: d,
      due: S.clock + d,
      repeat,
      nesting,
    };
    S.apis.push(t);
    push(`${name}(${pretty(fn)}, ${delay === undefined ? '' : String(delay)})`, line);
    snap(
      isNode ? timers.registeredNode(name, d, delay) : timers.registeredBrowser(name, d, clamped),
      'macro',
      'apis',
    );
    pop();
    return t.id;
  }
  function clearTimer(id: unknown): void {
    if (id && typeof id === 'object') id = (id as { id?: unknown }).id;
    cancelled.add(id);
    const rm = (a: Item[]) => {
      const i = a.findIndex((x) => x.id === id);
      if (i >= 0) a.splice(i, 1);
    };
    rm(S.apis);
    rm(S.tasks);
    rm(S.q.timers);
    rm(S.q.check);
  }
  function fetchSim(line: number, url: unknown): SimPromise {
    at(line);
    let resolve: Fn = () => {};
    const p = new SimPromise((r: Fn) => {
      resolve = r;
    });
    const response = {
      ok: true,
      status: 200,
      url,
      json: () => SimPromise.resolve({ id: 1, url }),
      text: () => SimPromise.resolve('ok'),
    };
    const op: FetchOp = {
      id: nextId(),
      label: `fetch ${String(url)}`,
      type: 'fetch',
      url: String(url),
      line,
      due: S.clock + T.fetchMs,
      done: () => resolve(response),
    };
    S.apis.push(op);
    push(`fetch(${fmt(url)})`, line);
    snap(network.fetchStart(isNode, T.fetchMs), 'io', 'apis');
    pop();
    return p;
  }
  function poolSubmit(
    line: number,
    label: string,
    apiName: string,
    dur: number,
    cb: unknown,
    args: unknown[],
  ): void {
    at(line);
    if (!S.pool.size) {
      // libuv reads UV_THREADPOOL_SIZE once, at first use
      S.pool.size = Math.min(1024, Math.max(1, parseInt(String(S.env['UV_THREADPOOL_SIZE']), 10) || 4));
      S.pool.workers = new Array<PoolJob | null>(S.pool.size).fill(null);
    }
    // the callback chip keeps the job's id, so it flies from the thread to the poll queue
    const id = nextId();
    const job: PoolJob = {
      id,
      label,
      dur,
      done: 0,
      cb: { id, label: threadPool.callbackLabel(apiName, pretty(cb)), fn: cb as Fn, args, line },
    };
    const free = S.pool.workers.indexOf(null);
    if (free >= 0) {
      job.done = S.clock + dur;
      S.pool.workers[free] = job;
    } else S.pool.waiting.push(job);
    push(label, line);
    snap(
      free >= 0
        ? threadPool.submitted(label, free + 1, S.pool.size, dur)
        : threadPool.allBusy(label, S.pool.size),
      'io',
      'pool',
    );
    pop();
  }

  function events(): LoopEvent[] {
    const ev: LoopEvent[] = [];
    for (const a of S.apis) ev.push({ kind: 'api', time: a.due, id: a.id, a });
    S.pool.workers.forEach((w, i) => {
      if (w) ev.push({ kind: 'pool', time: w.done, id: w.id, w, i });
    });
    return ev.sort((x, y) => x.time - y.time || x.id - y.id);
  }
  function fire(e: LoopEvent): void {
    if (e.kind === 'pool') {
      S.pool.workers[e.i] = null;
      const next = S.pool.waiting.shift();
      if (next) {
        next.done = S.clock + next.dur;
        S.pool.workers[e.i] = next;
      }
      S.q.poll.push(e.w.cb);
      return snap(threadPool.done(e.w.label, next?.label), 'io', 'poll');
    }
    const a = e.a;
    S.apis.splice(S.apis.indexOf(a), 1);
    if (a.type === 'timer') {
      (isNode ? S.q.timers : S.tasks).push(a);
      return snap(
        isNode ? timers.expiredNode(a.delay) : timers.expiredBrowser(a.delay),
        'macro',
        isNode ? 'timers' : 'tasks',
      );
    }
    if (a.type === 'fetch') {
      (isNode ? S.q.poll : S.tasks).push({
        id: a.id,
        label: network.fetchResponseLabel(a.url),
        fn: a.done,
        line: a.line,
      });
      return snap(network.fetchResponse(isNode), 'io', isNode ? 'poll' : 'tasks');
    }
    a.fail();
    snap(network.connRefused, 'io', 'pending');
  }
  function advanceTo(t: number): void {
    for (;;) {
      const e = events()[0];
      if (!e || e.time > t) break;
      S.clock = Math.max(S.clock, e.time);
      fire(e);
    }
    S.clock = Math.max(S.clock, t);
  }

  /* net (for pending / close phases) */
  function netConnect(port: unknown): Sock {
    const handlers: Record<string, Fn[]> = { error: [], close: [], connect: [] };
    let closed = false;
    const closeJobs = (line: number): Job[] =>
      (handlers['close'] ?? []).map((cb) => ({
        id: nextId(),
        label: `'close': ${pretty(cb)}`,
        fn: cb,
        line,
      }));
    const sock: Sock = {
      on(ev, cb) {
        (handlers[ev] ??= []).push(cb);
        return sock;
      },
      once(ev, cb) {
        return sock.on(ev, cb);
      },
      destroy() {
        closeSock();
        return sock;
      },
      end() {
        closeSock();
        return sock;
      },
    };
    function closeSock(): void {
      if (closed) return;
      closed = true;
      const i = S.apis.indexOf(op);
      if (i >= 0) S.apis.splice(i, 1);
      S.q.close.push(...closeJobs(curLine()));
      snap(network.socketClose, 'io', 'close');
    }
    const op: NetOp = {
      id: nextId(),
      label: `net.connect(${String(port)})`,
      type: 'net',
      due: S.clock + 2,
      line: curLine(),
      fail() {
        const err = Object.assign(new Error(`connect ECONNREFUSED 127.0.0.1:${String(port)}`), {
          code: 'ECONNREFUSED',
        });
        for (const cb of handlers['error'] ?? []) {
          S.q.pending.push({
            id: nextId(),
            label: `'error': ${pretty(cb)}`,
            fn: cb,
            args: [err],
            line: op.line,
          });
        }
        closed = true;
        // real Node emits 'error' first, then 'close': close handlers wait until the pending phase ran
        S.deferredClose.push(...closeJobs(op.line));
      },
    };
    S.apis.push(op);
    push(`net.connect(${String(port)})`, curLine());
    snap(network.netConnect, 'io', 'apis');
    pop();
    return sock;
  }

  /* public API object used by transformed code */
  const nodeOnly =
    (n: string): ApiFn =>
    () => {
      throw new ReferenceError(errors.nodeOnlyApi(n));
    };
  const browserOnly =
    (n: string): ApiFn =>
    () => {
      throw new ReferenceError(errors.browserOnlyApi(n));
    };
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
  const api: Record<ApiName, ApiFn> = {
    log(line, ...args) {
      at(line);
      const text = args.map((a) => fmt(a, true)).join(' ');
      push(`console.log(${args.map((a) => fmt(a)).join(', ')})`.replace(/^(.{50}).+$/, '$1…)'), line);
      S.console.push({ text, type: 'log' });
      snap(messages.console.log(text), 'sync', 'console');
      pop();
    },
    setTimeout: (line, fn, d, ...a) => addTimer(line, fn, d, a, false),
    setInterval: (line, fn, d, ...a) => addTimer(line, fn, d, a, true),
    queueMicrotask(line, fn) {
      at(line);
      enqueueMicro({ id: nextId(), label: `queueMicrotask: ${pretty(fn)}`, fn: fn as Fn, line });
      push(`queueMicrotask(${pretty(fn)})`, line);
      snap(microtasks.queueMicrotask, 'micro', microRegion);
      pop();
    },
    setImmediate: isNode
      ? (line, fn, ...args) => {
          at(line);
          const im: Job = { id: nextId(), label: `setImmediate: ${pretty(fn)}`, fn: fn as Fn, args, line };
          S.q.check.push(im);
          push(`setImmediate(${pretty(fn)})`, line);
          snap(nodeLoop.immediateQueued(S.phase === 'check'), 'macro', 'check');
          pop();
          return im.id;
        }
      : nodeOnly('setImmediate'),
    nextTick: isNode
      ? (line, fn, ...args) => {
          at(line);
          S.nextTick.push({ id: nextId(), label: `nextTick: ${pretty(fn)}`, fn: fn as Fn, args, line });
          push(`process.nextTick(${pretty(fn)})`, line);
          snap(microtasks.nextTickQueued(S.drainingPromise), 'micro', 'nextTick');
          pop();
        }
      : nodeOnly('process'),
    requestAnimationFrame: isNode
      ? browserOnly('requestAnimationFrame')
      : (line, fn) => {
          at(line);
          const r: Job = { id: nextId(), label: `rAF: ${pretty(fn)}`, fn: fn as Fn, line, args: [S.clock] };
          S.raf.push(r);
          S.rafDue ??= Math.floor(S.clock / 16) * 16 + 16;
          push(`requestAnimationFrame(${pretty(fn)})`, line);
          snap(render.rafQueued(S.rafDue), 'render', 'raf');
          pop();
          return r.id;
        },
    fetch: (line, url) => fetchSim(line, url),
    readFile: isNode
      ? (line, path, opts, cb) => {
          poolSubmit(
            line,
            `fs.readFile(${fmt(path)})`,
            'fs.readFile',
            T.readFileMs,
            typeof opts === 'function' ? opts : cb,
            [null, threadPool.fileContents(String(path))],
          );
        }
      : nodeOnly('fs'),
    pbkdf2: isNode
      ? (line, ...a) =>
          poolSubmit(line, `crypto.pbkdf2(#${++S.hashN})`, 'crypto.pbkdf2', T.pbkdf2Ms, a[5], [
            null,
            'derivedKey',
          ])
      : nodeOnly('crypto'),
    blockFor(line, ms) {
      const n = Number(ms);
      at(line);
      push(`blockFor(${n})`, line);
      snap(blocking.start(n), 'sync', 'stack');
      advanceTo(S.clock + n);
      snap(blocking.end(n), 'sync', 'stack');
      pop();
    },
  };
  const curApi =
    (n: ApiName) =>
    (...a: unknown[]) =>
      api[n](curLine(), ...a);
  // Any property access on `process` in the browser reports it as Node-only.
  const browserProcess = new Proxy(
    {},
    {
      get: () => {
        throw new ReferenceError(errors.nodeOnlyApi('process'));
      },
    },
  );

  const globals: Record<string, unknown> = {
    __api: api,
    __enter: enter,
    __exit: exit,
    __async: asyncRun,
    Promise: SimPromise,
    setTimeout: curApi('setTimeout'),
    setInterval: curApi('setInterval'),
    clearTimeout: clearTimer,
    clearInterval: clearTimer,
    clearImmediate: isNode ? clearTimer : nodeOnly('clearImmediate'),
    setImmediate: curApi('setImmediate'),
    queueMicrotask: curApi('queueMicrotask'),
    requestAnimationFrame: curApi('requestAnimationFrame'),
    fetch: curApi('fetch'),
    blockFor: curApi('blockFor'),
    console: { log: curApi('log'), info: curApi('log'), warn: curApi('log'), error: curApi('log') },
    performance: { now: () => S.clock },
    process: isNode ? { nextTick: curApi('nextTick'), env: S.env, platform: 'linux' } : browserProcess,
    __filename: isNode ? '/app/index.js' : undefined,
    require: isNode
      ? (name: unknown) => {
          const mods: Record<string, unknown> = {
            fs: {
              readFile: curApi('readFile'),
              promises: {
                readFile: (p: unknown) =>
                  new SimPromise((r: Fn, j: Fn) =>
                    api.readFile(curLine(), p, (e: unknown, d: unknown) => (e ? j(e) : r(d))),
                  ),
              },
            },
            crypto: { pbkdf2: curApi('pbkdf2') },
            net: { connect: netConnect, createConnection: netConnect },
          };
          const m = mods[String(name).replace(/^node:/, '')];
          if (!m) throw new Error(errors.unknownModule(String(name)));
          return m;
        }
      : nodeOnly('require'),
  };

  /* event loops */
  function loopBrowser(): void {
    for (;;) {
      const t = S.tasks.shift();
      if (t) {
        S.nesting = isTimer(t) ? t.nesting : 0;
        run(t, browserLoop.task(t.label), 'macro', 'tasks');
        S.nesting = 0;
        if (isTimer(t) && t.repeat && !cancelled.has(t.id)) {
          t.due = S.clock + Math.max(t.delay, 1);
          S.apis.push(t);
        }
        drain();
        if (S.raf.length && S.rafDue !== null && S.clock >= S.rafDue) paintFrame();
        continue;
      }
      const next = events()[0]?.time ?? null;
      if (S.raf.length && S.rafDue !== null && (next === null || S.rafDue <= next)) {
        advanceTo(S.rafDue);
        paintFrame();
        continue;
      }
      if (next === null) break;
      if (next > S.clock) snap(browserLoop.idle(next), 'idle', 'apis');
      advanceTo(next);
    }
    snap(browserLoop.done, 'done', null, true);
  }
  function paintFrame(): void {
    S.rendering = true;
    snap(render.frameDue(S.clock), 'render', 'raf');
    for (const r of S.raf.splice(0)) {
      r.args = [S.clock];
      run(r, render.runRaf(r.label), 'render', 'raf');
      drain();
    }
    snap(render.paint, 'render', 'raf');
    S.rendering = false;
    S.rafDue = S.raf.length ? Math.floor(S.clock / 16) * 16 + 16 : null;
  }

  function enterPhase(name: PhaseName): void {
    S.phase = name;
    snap(nodeLoop.enterPhase(S.iter, name, S.q[name].length), 'phase', name);
  }
  function runPhase(name: PhaseName, items: Job[]): void {
    for (const job of items) {
      if (cancelled.has(job.id)) continue;
      run(job, nodeLoop.runInPhase(name, job.label), 'macro', name);
      if (isTimer(job) && job.repeat && !cancelled.has(job.id)) {
        job.due = S.clock + job.delay;
        S.apis.push(job);
      }
      drain();
    }
  }
  const busy = () =>
    S.apis.length ||
    S.pool.workers.some(Boolean) ||
    S.pool.waiting.length ||
    S.deferredClose.length ||
    Object.values(S.q).some((q) => q.length);
  function loopNode(): void {
    while (busy()) {
      S.iter++;
      // shortcut: virtual time per loop turn; the first turn pays Node's startup cost instead
      advanceTo(S.clock + (S.iter > 1 ? T.nodeIterationMs : SIM_DEFAULTS.nodeBootstrapMs));
      enterPhase('timers');
      let t: Job | undefined;
      while ((t = S.q.timers.shift())) runPhase('timers', [t]);
      enterPhase('pending');
      runPhase('pending', S.q.pending.splice(0));
      if (S.deferredClose.length) {
        S.q.close.push(...S.deferredClose.splice(0));
        snap(network.socketClose, 'io', 'close');
      }
      enterPhase('poll');
      advanceTo(S.clock); // pick up I/O that already finished
      runPhase('poll', S.q.poll.splice(0));
      if (!S.q.check.length && !S.q.close.length) {
        const evs = events();
        const firstIo = evs.find((e) => !(e.kind === 'api' && e.a.type === 'timer'));
        const firstTimer = evs.find((e) => e.kind === 'api' && e.a.type === 'timer');
        if (firstIo && (!firstTimer || firstIo.time <= firstTimer.time)) {
          snap(nodeLoop.pollWaitIo(firstIo.time), 'idle', 'poll');
          advanceTo(firstIo.time);
          runPhase('poll', S.q.poll.splice(0));
        } else if (firstTimer) {
          snap(nodeLoop.pollWaitTimer(firstTimer.time), 'idle', 'poll');
          advanceTo(firstTimer.time);
        }
      }
      enterPhase('check');
      runPhase('check', S.q.check.splice(0));
      enterPhase('close');
      runPhase('close', S.q.close.splice(0));
    }
    S.phase = null;
    snap(nodeLoop.done, 'done', null, true);
  }

  function start(compiled: CompiledFn): void {
    try {
      S.phase = isNode ? 'main' : null;
      push(isNode ? frames.mainFrame.node : frames.mainFrame.browser, 1);
      snap(isNode ? program.startNode : program.startBrowser, 'sync', 'stack');
      try {
        compiled(...Object.values(globals));
      } catch (e) {
        if (isSentinel(e)) throw e;
        S.stack.length = 0;
        uncaught(e);
      }
      if (S.stack.length) {
        pop();
        snap(program.syncDone, 'sync', 'stack');
      }
      drain();
      if (isNode) {
        snap(program.loopStart, 'phase', 'timers');
        loopNode();
      } else loopBrowser();
    } catch (e) {
      if (e === STOP) snap(stop.stepLimit(T.maxSteps), 'error', null, true);
      else if (e !== CRASH) throw e;
    }
  }

  return { start, trace, globals };
}
