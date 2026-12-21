// Call stack: frames for user functions, API calls and callbacks taken from a queue.
import { messages } from '../../data/messages.ts';
import { SIM_DEFAULTS } from '../../data/ui.ts';
import { formatValue } from './format.ts';
import { record } from './recorder.ts';
import { CRASH, isSentinel, nextId, type Frame, type Job, type SimState } from './state.ts';
import { selfFramed } from './transform.ts';
import type { ConsoleLine, Region, StepKind } from './types.ts';

const { frames, errors } = messages;

export const currentLine = (sim: SimState): number => sim.stack.at(-1)?.line ?? 0;

/** Like a real engine: one frame too many throws a RangeError the user's code can catch. */
function checkDepth(sim: SimState): void {
  if (sim.stack.length >= SIM_DEFAULTS.maxStackFrames)
    throw new RangeError('Maximum call stack size exceeded');
}

export function pushFrame(sim: SimState, label: string, line: number, sourceId?: number): void {
  checkDepth(sim);
  const frame: Frame = { id: nextId(sim), label, line: line || currentLine(sim) };
  if (sourceId !== undefined) frame.sourceId = sourceId;
  sim.stack.push(frame);
}

export function popFrame(sim: SimState): void {
  sim.stack.pop();
}

/** Move the top frame to `line` (the line of the API call being made). */
/** Start of every API call. Each one then pushes its own frame, so the depth check comes first:
 *  at the limit the call throws before it queues anything. */
export function setLine(sim: SimState, line: number): void {
  checkDepth(sim);
  const top = sim.stack.at(-1);
  if (line && top) top.line = line;
}

/** Show an API call as a short-lived frame: push it, record one step, pop it. */
export function recordCall(
  sim: SimState,
  frameLabel: string,
  line: number,
  msg: string,
  kind: StepKind,
  hl: Region,
): void {
  pushFrame(sim, frameLabel, line);
  record(sim, msg, kind, hl);
  popFrame(sim);
}

/** `__enter` in transformed code: a named user function starts. */
export function enterFunction(sim: SimState, label: string, line: number): void {
  const pending = sim.pendingEnter;
  sim.pendingEnter = null;
  pushFrame(sim, label, line, pending?.sourceId);
  if (pending) record(sim, pending.msg, pending.kind, pending.hl);
  else record(sim, frames.call(label), 'sync', 'stack');
}

/** `__exit` in transformed code. */
export function exitFunction(sim: SimState): void {
  const f = sim.stack.at(-1);
  popFrame(sim);
  record(sim, frames.returned(f?.label, !sim.stack.length), 'sync', 'stack');
}

/** Run a callback that came from a queue; its frame carries the queue item's id. */
export function runJob(sim: SimState, job: Job, msg: string, kind: StepKind, hl: Region): void {
  const fn = job.handler ?? job.fn;
  const depth = sim.stack.length;
  // A self-framed function pushes its own frame via __enter; hand it this step to record there.
  const own = selfFramed(fn);
  if (own) sim.pendingEnter = { msg, kind, hl, sourceId: job.id };
  else {
    pushFrame(sim, job.label, job.line, job.id);
    record(sim, msg, kind, hl);
  }
  const outer = sim.runningFrom;
  sim.runningFrom = hl;
  try {
    job.fn(...(job.args ?? []));
    sim.pendingEnter = null;
    // Recorded while runningFrom still names this callback's queue, so the step stays attributed to it.
    if (!own) {
      popFrame(sim);
      record(sim, frames.callbackDone(job.label, !sim.stack.length), kind, 'stack');
    }
  } catch (e) {
    if (isSentinel(e)) throw e;
    sim.pendingEnter = null;
    sim.stack.length = depth;
    reportUncaught(sim, e);
  } finally {
    sim.runningFrom = outer;
  }
}

/** A console line tagged with the queue or phase it was printed from. */
export const consoleLine = (sim: SimState, text: string, type: ConsoleLine['type']): ConsoleLine =>
  sim.runningFrom ? { text, type, source: sim.runningFrom } : { text, type };

/** The browser logs the error and goes on; Node crashes the process. */
export function reportUncaught(sim: SimState, e: unknown, inPromise = false): void {
  sim.console.push(
    consoleLine(sim, `Uncaught ${inPromise ? '(in promise) ' : ''}${formatValue(e)}`, 'error'),
  );
  if (sim.isNode) {
    record(sim, errors.uncaughtNode(formatValue(e)), 'error', 'console', true);
    throw CRASH;
  }
  record(sim, errors.uncaughtBrowser(formatValue(e)), 'error', 'console');
}
