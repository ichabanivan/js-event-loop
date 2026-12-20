// Turns the live state into one immutable Snapshot per step.
import { messages } from '../../data/messages.ts';
import { STOP, type ApiOp, type SimState } from './state.ts';
import type { ApiItem, Item, Region, StackFrame, StepKind } from './types.ts';

const { timers, network, threadPool } = messages;

/** Pool size shown before the first pool job sets it (libuv's default). */
export const DEFAULT_POOL_SIZE = 4;

const items = (a: readonly Item[]): Item[] => a.map((x) => ({ id: x.id, label: x.label }));

function apiInfo(sim: SimState, a: ApiOp): string {
  const left = Math.max(0, a.due - sim.clock);
  if (a.type === 'timer') return timers.remaining(left);
  if (a.type === 'fetch') return network.fetchInfo(left);
  return network.netInfo(left);
}

/** Record one step. Throws STOP at the step limit unless `force` (final and error steps). */
export function record(sim: SimState, msg: string, kind: StepKind, hl: Region | null, force = false): void {
  if (!force && sim.trace.length >= sim.timings.maxSteps) throw STOP;
  const top = sim.stack.at(-1);
  sim.trace.push({
    msg,
    kind,
    hl,
    clock: sim.clock,
    line: top ? top.line : 0,
    stack: sim.stack.map((f): StackFrame =>
      f.sourceId === undefined
        ? { id: f.id, label: f.label }
        : { id: f.id, label: f.label, sourceId: f.sourceId },
    ),
    apis: sim.apis.map((a): ApiItem => ({ id: a.id, label: a.label, type: a.type, info: apiInfo(sim, a) })),
    console: sim.console.slice(),
    tasks: items(sim.tasks),
    micro: items(sim.micro),
    raf: items(sim.raf),
    rendering: sim.rendering,
    nextTick: items(sim.nextTick),
    promise: items(sim.promise),
    q: {
      timers: items(sim.q.timers),
      pending: items(sim.q.pending),
      poll: items(sim.q.poll),
      check: items(sim.q.check),
      close: items(sim.q.close),
    },
    phase: sim.phase,
    iter: sim.iter,
    pool: {
      size: sim.pool.size || DEFAULT_POOL_SIZE,
      workers: sim.pool.workers.map(
        (w) =>
          w && { id: w.id, label: w.label, info: threadPool.workerInfo(Math.max(0, w.done - sim.clock)) },
      ),
      waiting: items(sim.pool.waiting),
    },
  });
}
