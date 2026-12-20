// Virtual time: Web API / OS operations and pool jobs complete in due order as the clock advances.
import { messages } from '../../data/messages.ts';
import { record } from './recorder.ts';
import type { ApiOp, PoolJob, SimState } from './state.ts';
import { finishPoolJob } from './threadPool.ts';

const { timers, network } = messages;

export type LoopEvent =
  | { kind: 'api'; time: number; id: number; op: ApiOp }
  | { kind: 'pool'; time: number; id: number; job: PoolJob; worker: number };

/** Everything that will complete later, soonest first (ties: oldest first). */
export function upcomingEvents(sim: SimState): LoopEvent[] {
  const events: LoopEvent[] = [];
  for (const op of sim.apis) events.push({ kind: 'api', time: op.due, id: op.id, op });
  sim.pool.workers.forEach((job, worker) => {
    if (job) events.push({ kind: 'pool', time: job.done, id: job.id, job, worker });
  });
  return events.sort((x, y) => x.time - y.time || x.id - y.id);
}

export const isTimerEvent = (e: LoopEvent): boolean => e.kind === 'api' && e.op.type === 'timer';

function complete(sim: SimState, e: LoopEvent): void {
  if (e.kind === 'pool') return finishPoolJob(sim, e.worker);
  const op = e.op;
  sim.apis.splice(sim.apis.indexOf(op), 1);
  if (op.type === 'timer') {
    (sim.isNode ? sim.q.timers : sim.tasks).push(op);
    return record(
      sim,
      sim.isNode ? timers.expiredNode(op.delay) : timers.expiredBrowser(op.delay),
      'macro',
      sim.isNode ? 'timers' : 'tasks',
    );
  }
  if (op.type === 'fetch') {
    (sim.isNode ? sim.q.poll : sim.tasks).push({
      id: op.id,
      label: network.fetchResponseLabel(op.url),
      fn: op.done,
      line: op.line,
    });
    return record(sim, network.fetchResponse(sim.isNode), 'io', sim.isNode ? 'poll' : 'tasks');
  }
  op.fail();
  record(sim, network.connRefused, 'io', 'pending');
}

/** Move the clock to `t`, completing every event due by then. */
export function advanceTo(sim: SimState, t: number): void {
  for (;;) {
    const e = upcomingEvents(sim)[0];
    if (!e || e.time > t) break;
    sim.clock = Math.max(sim.clock, e.time);
    complete(sim, e);
  }
  sim.clock = Math.max(sim.clock, t);
}
