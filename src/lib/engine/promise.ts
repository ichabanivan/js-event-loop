// A spec-like Promise whose reactions go through the simulated microtask queue, plus async/await.
import { messages } from '../../data/messages.ts';
import { enqueueMicrotask } from './microtasks.ts';
import { record } from './recorder.ts';
import { currentLine, popFrame, pushFrame, setLine } from './stack.ts';
import {
  isSentinel,
  nextId,
  PromiseState,
  type Fn,
  type Reaction,
  type Settled,
  type SimState,
} from './state.ts';
import { fnLabels, pretty } from './transform.ts';

const { promises } = messages;

/** Builds the `Promise` class for one simulation; its static methods need that run's state. */
export function createPromiseApi(sim: SimState) {
  class SimPromise extends PromiseState {
    constructor(executor: unknown) {
      super();
      if (typeof executor !== 'function') throw new TypeError('Promise resolver is not a function');
      let done = false;
      const res = (v: unknown) => {
        if (!done) {
          done = true;
          resolvePromise(this, v);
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
      return this._then(onF, onR, 'then: ' + pretty(onF), currentLine(sim));
    }
    catch(onR?: unknown): SimPromise {
      return this._then(undefined, onR, 'catch: ' + pretty(onR), currentLine(sim));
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
      return userThen(
        this,
        line,
        'finally',
        (v: unknown) => SimPromise.resolve((f as Fn)()).then(() => v),
        (e: unknown) =>
          SimPromise.resolve((f as Fn)()).then(() => {
            throw e;
          }),
        'finally: ' + pretty(f),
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
            currentLine(sim),
          ),
        );
      });
    }
    static allSettled(list: Iterable<unknown>): SimPromise {
      const settle = (x: unknown) =>
        SimPromise.resolve(x)._then(
          (value: unknown) => ({ status: 'fulfilled', value }),
          (reason: unknown) => ({ status: 'rejected', reason }),
          promises.allItemLabel,
          currentLine(sim),
        );
      return SimPromise.all(Array.from(list, settle));
    }
    static any(list: Iterable<unknown>): SimPromise {
      return new SimPromise((res: Fn, rej: Fn) => {
        const arr = Array.from(list);
        const errors: unknown[] = [];
        let left = arr.length;
        const fail = () => rej(new AggregateError(errors, 'All promises were rejected'));
        if (!left) fail();
        arr.forEach((x, i) =>
          SimPromise.resolve(x)._then(
            res,
            (e: unknown) => {
              errors[i] = e;
              if (--left === 0) fail();
            },
            promises.raceLabel,
            currentLine(sim),
          ),
        );
      });
    }
    static withResolvers(): { promise: SimPromise; resolve: Fn; reject: Fn } {
      let resolve!: Fn;
      let reject!: Fn;
      const promise = new SimPromise((r: Fn, j: Fn) => {
        resolve = r;
        reject = j;
      });
      return { promise, resolve, reject };
    }
    static race(list: Iterable<unknown>): SimPromise {
      return new SimPromise((res: Fn, rej: Fn) =>
        Array.from(list).forEach((x) =>
          SimPromise.resolve(x)._then(res, rej, promises.raceLabel, currentLine(sim)),
        ),
      );
    }
  }

  /** `.then/.catch/.finally` written by the user: shown as a frame plus a "registered" step. */
  function userThen(
    p: SimPromise,
    line: number,
    name: 'then' | 'catch' | 'finally',
    onF: unknown,
    onR: unknown,
    finallyLabel?: string,
  ): SimPromise {
    setLine(sim, line);
    const h = name === 'catch' ? onR : onF;
    const label = finallyLabel ?? `${name}: ${h ? pretty(h) : promises.noHandler}`;
    pushFrame(
      sim,
      finallyLabel ? `.${finallyLabel.replace(': ', '(')})` : `.${name}(${h ? pretty(h) : ''})`,
      line,
    );
    const derived = p._then(onF, onR, label, line);
    record(
      sim,
      p._state === 'pending'
        ? promises.registerPending(name)
        : promises.registerSettled(name, p._state === 'fulfilled'),
      'micro',
      sim.microRegion,
    );
    popFrame(sim);
    return derived;
  }

  function settle(p: PromiseState, state: Settled, value: unknown): void {
    if (p._state !== 'pending') return;
    p._state = state;
    p._value = value;
    const reactions = p._reactions;
    p._reactions = [];
    reactions.forEach((r) => queueReaction(r, state, value));
    if (state === 'rejected' && !p._handled) sim.unhandled.push(p);
    if (reactions.length)
      record(sim, promises.settled(state === 'fulfilled', reactions.length), 'micro', sim.microRegion);
  }

  /** The spec's promise resolve function: adopts thenables via an extra microtask. */
  function resolvePromise(p: PromiseState, x: unknown): void {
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
        enqueueMicrotask(sim, {
          id: nextId(sim),
          label: promises.thenableLabel,
          line: currentLine(sim),
          fn: () => {
            let called = false;
            try {
              (then as Fn).call(
                x,
                (v: unknown) => {
                  if (!called) {
                    called = true;
                    p._locked = false;
                    resolvePromise(p, v);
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
        return record(sim, promises.thenable, 'micro', sim.microRegion);
      }
    }
    settle(p, 'fulfilled', x);
  }

  function queueReaction(r: Reaction, state: Settled, value: unknown): void {
    const handler = state === 'fulfilled' ? r.onF : r.onR;
    enqueueMicrotask(sim, {
      id: nextId(sim),
      label: handler ? r.label : promises.passThroughLabel(r.label, state === 'fulfilled'),
      line: r.line,
      handler,
      fn: () => {
        if (!handler)
          return state === 'fulfilled'
            ? resolvePromise(r.derived, value)
            : settle(r.derived, 'rejected', value);
        let result: unknown;
        try {
          result = handler(value);
        } catch (e) {
          if (isSentinel(e)) throw e;
          return settle(r.derived, 'rejected', e);
        }
        resolvePromise(r.derived, result);
      },
    });
  }

  /** `__async` in transformed code: the async body runs as a generator; each await = a promise reaction. */
  function runAsync(genFn: () => Generator<unknown, unknown, unknown>, label: string): SimPromise {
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
      if (r.done) return resolvePromise(outer, r.value);
      SimPromise.resolve(r.value)._then(
        (v: unknown) => step('next', v),
        (e: unknown) => step('throw', e),
        promises.awaitContinuationLabel(label),
        currentLine(sim),
      );
      record(sim, promises.await(label), 'micro', sim.microRegion);
    };
    step('next');
    return outer;
  }

  return { SimPromise, runAsync };
}

export type SimPromise = InstanceType<ReturnType<typeof createPromiseApi>['SimPromise']>;
export type PromiseCtor = ReturnType<typeof createPromiseApi>['SimPromise'];
