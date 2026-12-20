// Node.js event loop (libuv): timers → pending → poll → check → close, microtasks after every callback.
import { SIM_DEFAULTS } from '../../data/ui.ts';
import { messages } from '../../data/messages.ts';
import { advanceTo, isTimerEvent, upcomingEvents } from './clock.ts';
import { drainMicrotasks } from './microtasks.ts';
import { record } from './recorder.ts';
import { runJob } from './stack.ts';
import type { Job, SimState } from './state.ts';
import { rearmInterval } from './timers.ts';
import type { PhaseName } from './types.ts';

const { network, nodeLoop } = messages;

function enterPhase(sim: SimState, name: PhaseName): void {
  sim.phase = name;
  record(sim, nodeLoop.enterPhase(sim.iter, name, sim.q[name].length), 'phase', name);
}

function runPhase(sim: SimState, name: PhaseName, jobs: Job[]): void {
  for (const job of jobs) {
    if (sim.cancelled.has(job.id)) continue;
    runJob(sim, job, nodeLoop.runInPhase(name, job.label), 'macro', name);
    rearmInterval(sim, job);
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
    // timers that expire while this phase runs still run in it
    let timer: Job | undefined;
    while ((timer = sim.q.timers.shift())) runPhase(sim, 'timers', [timer]);

    enterPhase(sim, 'pending');
    runQueued(sim, 'pending');
    if (sim.deferredClose.length) {
      sim.q.close.push(...sim.deferredClose.splice(0));
      record(sim, network.socketClose, 'io', 'close');
    }

    enterPhase(sim, 'poll');
    advanceTo(sim, sim.clock); // pick up I/O that already finished
    runQueued(sim, 'poll');
    if (!sim.q.check.length && !sim.q.close.length) waitForEvents(sim);

    enterPhase(sim, 'check');
    runQueued(sim, 'check');
    enterPhase(sim, 'close');
    runQueued(sim, 'close');
  }
  sim.phase = null;
  record(sim, nodeLoop.done, 'done', null, true);
}
