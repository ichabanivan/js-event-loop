// libuv thread pool: fs and crypto work runs on worker threads, callbacks go to the poll queue.
import { messages } from '../../data/messages.ts';
import { DEFAULT_POOL_SIZE } from './empty.ts';
import { record } from './recorder.ts';
import { recordCall, setLine } from './stack.ts';
import { nextId, type Fn, type PoolJob, type SimState } from './state.ts';
import { pretty } from './transform.ts';

const { threadPool } = messages;

/** libuv's upper bound for UV_THREADPOOL_SIZE. */
const MAX_POOL_SIZE = 1024;

function ensurePool(sim: SimState): void {
  if (sim.pool.size) return;
  // libuv reads UV_THREADPOOL_SIZE once, at first use
  const requested = parseInt(String(sim.env['UV_THREADPOOL_SIZE']), 10) || DEFAULT_POOL_SIZE;
  sim.pool.size = Math.min(MAX_POOL_SIZE, Math.max(1, requested));
  sim.pool.workers = new Array<PoolJob | null>(sim.pool.size).fill(null);
}

export function submitToPool(
  sim: SimState,
  line: number,
  label: string,
  apiName: string,
  dur: number,
  cb: unknown,
  args: unknown[],
): void {
  setLine(sim, line);
  ensurePool(sim);
  // the callback chip keeps the job's id, so it flies from the thread to the poll queue
  const id = nextId(sim);
  const job: PoolJob = {
    id,
    label,
    dur,
    done: 0,
    cb: { id, label: threadPool.callbackLabel(apiName, pretty(cb)), fn: cb as Fn, args, line },
  };
  const free = sim.pool.workers.indexOf(null);
  if (free >= 0) {
    job.done = sim.clock + dur;
    sim.pool.workers[free] = job;
  } else sim.pool.waiting.push(job);
  recordCall(
    sim,
    label,
    line,
    free >= 0
      ? threadPool.submitted(label, free + 1, sim.pool.size, dur)
      : threadPool.allBusy(label, sim.pool.size),
    'io',
    'pool',
  );
}

/** A worker finished: its callback goes to the poll queue and the worker takes the next waiting job. */
export function finishPoolJob(sim: SimState, worker: number): void {
  const job = sim.pool.workers[worker];
  if (!job) return;
  const next = sim.pool.waiting.shift() ?? null;
  if (next) next.done = sim.clock + next.dur;
  sim.pool.workers[worker] = next;
  sim.q.poll.push(job.cb);
  record(sim, threadPool.done(job.label, next?.label), 'io', 'poll');
}
