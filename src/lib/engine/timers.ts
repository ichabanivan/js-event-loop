// setTimeout / setInterval / clear*, with the browser's and Node's delay rules.
import { messages } from '../../data/messages.ts';
import { recordCall, setLine } from './stack.ts';
import { isTimer, nextId, type Fn, type Job, type SimState, type Timer } from './state.ts';
import { pretty } from './transform.ts';
import type { Item } from './types.ts';

const { timers } = messages;

/** HTML spec: above nesting level 5, delays below 4 ms are raised to 4 ms. */
const MAX_UNCLAMPED_NESTING = 5;
const NESTED_MIN_DELAY_MS = 4;
/** Node: a delay outside 1..TIMEOUT_MAX ms becomes 1 ms. */
const TIMEOUT_MAX = 2 ** 31 - 1;

function normalizeDelay(sim: SimState, delay: unknown): { delay: number; nesting: number; clamped: boolean } {
  let d = Math.trunc(Number(delay)) || 0;
  if (sim.isNode) {
    if (!(d >= 1 && d <= TIMEOUT_MAX)) d = 1;
    return { delay: d, nesting: 0, clamped: false };
  }
  d = Math.max(0, Number(delay) | 0); // WebIDL long: NaN, Infinity and overflow become 0
  const clamped = sim.nesting > MAX_UNCLAMPED_NESTING && d < NESTED_MIN_DELAY_MS;
  if (clamped) d = NESTED_MIN_DELAY_MS;
  return { delay: d, nesting: sim.nesting + 1, clamped };
}

export function addTimer(
  sim: SimState,
  line: number,
  fn: unknown,
  delay: unknown,
  args: unknown[],
  repeat: boolean,
): number {
  if (typeof fn !== 'function') throw new TypeError('The "callback" argument must be of type function');
  setLine(sim, line);
  const { delay: d, nesting, clamped } = normalizeDelay(sim, delay);
  const name = repeat ? 'setInterval' : 'setTimeout';
  const t: Timer = {
    id: nextId(sim),
    label: `${name}: ${pretty(fn)}`,
    type: 'timer',
    fn: fn as Fn,
    args,
    line,
    delay: d,
    due: sim.clock + d,
    repeat,
    nesting,
  };
  sim.apis.push(t);
  recordCall(
    sim,
    `${name}(${pretty(fn)}, ${delay === undefined ? '' : String(delay)})`,
    line,
    sim.isNode ? timers.registeredNode(name, d, delay) : timers.registeredBrowser(name, d, clamped),
    'macro',
    'apis',
  );
  return t.id;
}

/** clearTimeout / clearInterval / clearImmediate: also removes an already queued callback. */
export function clearTimer(sim: SimState, id: unknown): void {
  if (id && typeof id === 'object') id = (id as { id?: unknown }).id;
  sim.cancelled.add(id);
  const remove = (list: Item[]) => {
    const i = list.findIndex((x) => x.id === id);
    if (i >= 0) list.splice(i, 1);
  };
  remove(sim.apis);
  remove(sim.tasks);
  remove(sim.q.timers);
  remove(sim.q.check);
}

/** After an interval callback ran, start its next period unless it was cleared. */
export function rearmInterval(sim: SimState, job: Job, from = sim.clock): void {
  if (!isTimer(job) || !job.repeat || sim.cancelled.has(job.id)) return;
  job.due = from + Math.max(job.delay, 1);
  sim.apis.push(job);
}
