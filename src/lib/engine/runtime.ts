// Runtime: wires the simulated state, Promise, fake globals and the event loop for one run.
// Records one Snapshot per step into `trace`.
import { messages } from '../../data/messages.ts';
import { runBrowserLoop } from './browserLoop.ts';
import { createGlobals } from './globals.ts';
import { drainMicrotasks } from './microtasks.ts';
import { runNodeLoop } from './nodeLoop.ts';
import { createPromiseApi } from './promise.ts';
import { record } from './recorder.ts';
import { popFrame, pushFrame, reportUncaught } from './stack.ts';
import { CRASH, createState, isSentinel, STOP, type SimState } from './state.ts';
import type { Mode, SimTimings } from './types.ts';

const { frames, program, stop } = messages;

export type CompiledFn = (...globals: unknown[]) => unknown;

/** Run the user's top-level code as the first macrotask (the main script / module). */
function runMainScript(sim: SimState, compiled: CompiledFn, globals: Record<string, unknown>): void {
  sim.phase = sim.isNode ? 'main' : null;
  pushFrame(sim, sim.isNode ? frames.mainFrame.node : frames.mainFrame.browser, 1);
  record(sim, sim.isNode ? program.startNode : program.startBrowser, 'sync', 'stack');
  try {
    compiled(...Object.values(globals));
  } catch (e) {
    if (isSentinel(e)) throw e;
    sim.stack.length = 0;
    reportUncaught(sim, e);
  }
  if (sim.stack.length) {
    popFrame(sim);
    record(sim, program.syncDone, 'sync', 'stack');
  }
  drainMicrotasks(sim);
}

export function createRuntime(mode: Mode, timings: SimTimings) {
  const sim = createState(mode, timings);
  const globals = createGlobals(sim, createPromiseApi(sim));

  function start(compiled: CompiledFn): void {
    try {
      runMainScript(sim, compiled, globals);
      if (sim.isNode) {
        record(sim, program.loopStart, 'phase', 'timers');
        runNodeLoop(sim);
      } else runBrowserLoop(sim);
    } catch (e) {
      if (e === STOP) record(sim, stop.stepLimit(timings.maxSteps), 'error', null, true);
      else if (e !== CRASH) throw e;
    }
  }

  return { start, trace: sim.trace, globals };
}
