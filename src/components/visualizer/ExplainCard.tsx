import type { Mode, StepKind } from '../../lib/engine/types.ts';
import { clock, panels, stepKinds } from '../../data/ui.ts';
import { formatMs, kindTone, toneVar } from './regions.ts';

interface Props {
  mode: Mode;
  kind: StepKind | 'ready';
  msg: string;
  /** Virtual time; null before the first run. */
  time: number | null;
  phase: string | null;
  iter: number;
  /** Announce to screen readers (manual steps only, silent during autoplay). */
  announce: boolean;
}

export function ExplainCard({ mode, kind, msg, time, phase, iter, announce }: Props) {
  const tone = kind === 'ready' ? 'accent' : kindTone[kind];
  const where = mode === 'node' && phase ? (phase === 'main' ? clock.main : clock.iteration(iter)) : null;
  return (
    <section
      aria-label={panels.explain.aria}
      style={toneVar(tone)}
      className="border-l-4 border-(--c) bg-surface p-4"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-label">
        <span className="border border-(--c) px-2 py-0.5 text-ink uppercase">{stepKinds[kind]}</span>
        {time !== null && (
          <span className="text-muted">
            t = {formatMs(time)}
            {where && ` · ${where}`}
          </span>
        )}
      </div>
      <p className={`text-lead leading-snug ${kind === 'error' ? 'text-danger' : 'text-ink'}`}>{msg}</p>
      <p className="sr-only" aria-live="polite">
        {announce ? msg : ''}
      </p>
    </section>
  );
}
