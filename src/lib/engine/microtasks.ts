// Microtask queues: one queue in the browser; nextTick + promise queues in Node.
import { messages } from '../../data/messages.ts';
import { record } from './recorder.ts';
import { reportUncaught, runJob } from './stack.ts';
import type { Job, PromiseState, SimState } from './state.ts';
import type { Region } from './types.ts';

const { microtasks } = messages;

export function enqueueMicrotask(sim: SimState, job: Job): void {
  (sim.isNode ? sim.promise : sim.micro).push(job);
}

/** Run jobs until the queue is empty, including jobs added while it runs. */
function runUntilEmpty(sim: SimState, queue: Job[], msg: (label: string) => string, hl: Region): void {
  let job: Job | undefined;
  while ((job = queue.shift())) runJob(sim, job, msg(job.label), 'micro', hl);
}

function reportUnhandledRejections(sim: SimState): void {
  let p: PromiseState | undefined;
  while ((p = sim.unhandled.shift())) if (!p._handled) reportUncaught(sim, p._value, true);
}

/** Microtask checkpoint, after every macrotask. */
export function drainMicrotasks(sim: SimState): void {
  if (!sim.isNode) {
    if (sim.micro.length) {
      record(sim, microtasks.drainBrowser, 'micro', 'micro');
      runUntilEmpty(sim, sim.micro, microtasks.runBrowser, 'micro');
    }
    return reportUnhandledRejections(sim);
  }
  if (!sim.nextTick.length && !sim.promise.length) return reportUnhandledRejections(sim);
  record(sim, microtasks.drainNode, 'micro', 'nextTick');
  // Node empties nextTick first, then promises; a nextTick queued by a promise job runs after them.
  do {
    runUntilEmpty(sim, sim.nextTick, microtasks.runNextTick, 'nextTick');
    sim.drainingPromise = true;
    runUntilEmpty(sim, sim.promise, microtasks.runPromise, 'promise');
    sim.drainingPromise = false;
  } while (sim.nextTick.length);
  reportUnhandledRejections(sim);
}
