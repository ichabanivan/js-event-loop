// Public entry of the simulator: transform user code, run it in the fake runtime, return snapshots.
import { messages } from '../../data/messages.ts';
import { SIM_DEFAULTS } from '../../data/ui.ts';
import { createRuntime, type CompiledFn } from './runtime.ts';
import { transform } from './transform.ts';
import type { Mode, SimResult, SimTimings } from './types.ts';

export type * from './types.ts';

export const DEFAULT_TIMINGS: SimTimings = SIM_DEFAULTS;

const errorText = (e: unknown) => messages.program.codeError(e instanceof Error ? e.message : String(e));

export function simulate(code: string, mode: Mode, timings: Partial<SimTimings> = {}): SimResult {
  const rt = createRuntime(mode, { ...DEFAULT_TIMINGS, ...timings });
  let compiled: CompiledFn;
  try {
    compiled = new Function(...Object.keys(rt.globals), '"use strict";\n' + transform(code)) as CompiledFn;
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
  try {
    rt.start(compiled);
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
  return { ok: true, trace: rt.trace };
}
