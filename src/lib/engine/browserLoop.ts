// Browser event loop: one task, then all microtasks, then a frame when one is due.
import { messages } from '../../data/messages.ts';
import { advanceTo, upcomingEvents } from './clock.ts';
import { drainMicrotasks } from './microtasks.ts';
import { record } from './recorder.ts';
import { runJob } from './stack.ts';
import { isTimer, type SimState } from './state.ts';
import { rearmInterval } from './timers.ts';

const { browserLoop, render } = messages;

/** One display frame at 60 Hz, rounded to whole ms. */
const FRAME_MS = 16;

/** Time of the next frame boundary after `clock`. */
export const nextFrameTime = (clock: number): number => Math.floor(clock / FRAME_MS) * FRAME_MS + FRAME_MS;

function paintFrame(sim: SimState): void {
  sim.rendering = true;
  record(sim, render.frameDue(sim.clock), 'render', 'raf');
  for (const job of sim.raf.splice(0)) {
    job.args = [sim.clock];
    runJob(sim, job, render.runRaf(job.label), 'render', 'raf');
    drainMicrotasks(sim);
  }
  record(sim, render.paint, 'render', 'raf');
  sim.rendering = false;
  sim.rafDue = sim.raf.length ? nextFrameTime(sim.clock) : null;
}

/** When the next frame is due, or null if no rAF callback is waiting for one. */
const pendingFrame = (sim: SimState): number | null => (sim.raf.length ? sim.rafDue : null);

export function runBrowserLoop(sim: SimState): void {
  for (;;) {
    const task = sim.tasks.shift();
    if (task) {
      // setTimeout called inside this task inherits its timer nesting level
      sim.nesting = isTimer(task) ? task.nesting : 0;
      runJob(sim, task, browserLoop.task(task.label), 'macro', 'tasks');
      rearmInterval(sim, task);
      drainMicrotasks(sim); // microtasks of a task keep its nesting level
      sim.nesting = 0;
      const frame = pendingFrame(sim);
      if (frame !== null && frame <= sim.clock) paintFrame(sim);
      continue;
    }
    const next = upcomingEvents(sim)[0]?.time ?? null;
    const frame = pendingFrame(sim);
    if (frame !== null && (next === null || frame <= next)) {
      advanceTo(sim, frame);
      paintFrame(sim);
      continue;
    }
    if (next === null) break;
    if (next > sim.clock) record(sim, browserLoop.idle(next), 'idle', 'apis');
    advanceTo(sim, next);
  }
  record(sim, browserLoop.done, 'done', null, true);
}
