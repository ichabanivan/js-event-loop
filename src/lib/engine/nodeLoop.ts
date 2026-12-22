// Node.js event loop (libuv): timers → pending → poll → check → close, microtasks after every callback.
import { SIM_DEFAULTS } from '../../data/ui.ts';
import { messages } from '../../data/messages.ts';
import { advanceTo, isTimerEvent, upcomingEvents } from './clock.ts';
import { drainMicrotasks } from './microtasks.ts';
import { record } from './recorder.ts';
import { runJob } from './stack.ts';
import { isTimer, type Job, type SimState } from './state.ts';
import { rearmInterval } from './timers.ts';
import type { PhaseName } from './types.ts';

const { network, nodeLoop } = messages;

const dueOf = (job: Job): number => (isTimer(job) ? job.due : 0);

function enterPhase(sim: SimState, name: PhaseName): void {
  sim.phase = name;
  record(sim, nodeLoop.enterPhase(sim.iter, name, sim.q[name].length), 'phase', name);
}

function runPhase(sim: SimState, name: PhaseName, jobs: Job[]): void {
  for (const job of jobs) {
    if (sim.cancelled.has(job.id)) continue;
    const started = sim.clock; // Node re-arms an interval from the time its callback started
    runJob(sim, job, nodeLoop.runInPhase(name, job.label), 'macro', name);
    rearmInterval(sim, job, started);
    drainMicrotasks(sim);
  }
}

/** Run the jobs queued for a phase when it starts; jobs added meanwhile wait for the next turn. */
const runQueued = (sim: SimState, name: PhaseName): void => runPhase(sim, name, sim.q[name].splice(0));

const hasWork = (sim: SimState): boolean =>
  sim.apis.length > 0 ||
  sim.pool.workers.some(Boolean) ||
  sim.pool.waiting.length > 0 ||
  sim.deferredClose.length > 0 ||
  Object.values(sim.q).some((q) => q.length);

/** Poll phase with nothing to run: block until I/O completes, or until the next timer is due. */
function waitForEvents(sim: SimState): void {
  const events = upcomingEvents(sim);
  const firstIo = events.find((e) => !isTimerEvent(e));
  const firstTimer = events.find(isTimerEvent);
  if (firstIo && (!firstTimer || firstIo.time <= firstTimer.time)) {
    record(sim, nodeLoop.pollWaitIo(firstIo.time), 'idle', 'poll');
    advanceTo(sim, firstIo.time);
    runQueued(sim, 'poll');
  } else if (firstTimer) {
    record(sim, nodeLoop.pollWaitTimer(firstTimer.time), 'idle', 'poll');
    advanceTo(sim, firstTimer.time);
  }
}

export function runNodeLoop(sim: SimState): void {
  while (hasWork(sim)) {
    sim.iter++;
    // shortcut: virtual time per loop turn; the first turn pays Node's startup cost instead
    advanceTo(sim, sim.clock + (sim.iter > 1 ? sim.timings.nodeIterationMs : SIM_DEFAULTS.nodeBootstrapMs));

    enterPhase(sim, 'timers');
    // Only timers already due when the phase starts run in it, earliest first. One that expires during
    // a callback (or an interval re-armed while it ran) waits for the next loop turn, as in Node 26.
    runPhase(
      sim,
      'timers',
      sim.q.timers.splice(0).sort((a, b) => dueOf(a) - dueOf(b)),
    );

    enterPhase(sim, 'pending');
    runQueued(sim, 'pending');
    if (sim.deferredClose.length) {
      sim.q.close.push(...sim.deferredClose.splice(0));
      record(sim, network.socketClose, 'io', 'close');
    }

    enterPhase(sim, 'poll');
    advanceTo(sim, sim.clock); // pick up I/O that already finished
    runQueued(sim, 'poll');
    // libuv does not block in poll while a timer has expired or a callback is pending
    if (![sim.q.check, sim.q.close, sim.q.timers, sim.q.pending].some((q) => q.length)) waitForEvents(sim);

    enterPhase(sim, 'check');
    runQueued(sim, 'check');
    enterPhase(sim, 'close');
    runQueued(sim, 'close');
  }
  sim.phase = null;
  record(sim, nodeLoop.done, 'done', null, true);
}
