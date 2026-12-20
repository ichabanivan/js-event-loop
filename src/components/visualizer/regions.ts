// Typed maps from engine values to color tokens, plus small formatting helpers.
import type { CSSProperties } from 'react';
import type { Item, Region, StepKind } from '../../lib/engine/types.ts';

/** Color token names from global.css. */
export type Tone =
  | 'sync'
  | 'micro'
  | 'macro'
  | 'tick'
  | 'io'
  | 'render'
  | 'frame'
  | 'phase'
  | 'danger'
  | 'accent'
  | 'muted'
  | 'line-strong';

export const kindTone: Record<StepKind, Tone> = {
  sync: 'sync',
  micro: 'micro',
  macro: 'macro',
  io: 'io',
  render: 'render',
  phase: 'phase',
  idle: 'line-strong',
  done: 'muted',
  error: 'danger',
};

/** Where a console line came from → its color: the same colors as the queues and the legend. */
export const sourceTone = {
  main: 'sync',
  micro: 'micro',
  promise: 'micro',
  nextTick: 'tick',
  tasks: 'macro',
  raf: 'render',
  timers: 'macro',
  pending: 'macro',
  poll: 'macro',
  check: 'macro',
  close: 'macro',
} as const satisfies Record<string, Tone>;
export type ConsoleSource = keyof typeof sourceTone;

/** Dynamic colors go through a CSS variable, never a runtime class name. */
export const toneVar = (tone: Tone): CSSProperties => ({ '--c': `var(--${tone})` }) as CSSProperties;

/** Region the step names, mapped to the panel that shows it in each mode. */
export const panelFor = (hl: Region | null, mode: 'browser' | 'node'): Region | null =>
  mode === 'node' && hl === 'micro' ? 'promise' : mode === 'node' && hl === 'apis' ? 'pool' : hl;

/** "t = 0.5 ms", "t = 502 ms". */
export const formatMs = (ms: number): string => `${Number(ms.toFixed(ms < 10 ? 1 : 0))} ms`;

/**
 * Courier id of a chip: queue items use their id; a stack frame uses the id of the queue item it came
 * from (sourceId) so it is "the same chip", and an own `f` prefix otherwise.
 */
export const itemCid = (item: Item): string => String(item.id);
export const frameCid = (frame: { id: number; sourceId?: number | undefined }): string =>
  frame.sourceId === undefined ? `f${frame.id}` : String(frame.sourceId);
