import type { Mode, StepKind } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import { formatMs, kindTone, toneVar } from './regions.ts';

interface Props {
  mode: Mode;
  kind: StepKind | 'ready' | 'running';
  msg: string;
  /** Virtual time; null before the first run. */
  time: number | null;
  phase: string | null;
  iter: number;
  /** Announce to screen readers (manual steps only, silent during autoplay). */
  announce: boolean;
  /** At the last step: the next example in the learning path. */
  next?: { title: string; go: () => void } | undefined;
}

export function ExplainCard({ mode, kind, msg, time, phase, iter, announce, next }: Props) {
  const { clock, panels, stepKinds } = useUi();
  const tone = kind === 'ready' || kind === 'running' ? 'accent' : kindTone[kind];
  const where = mode === 'node' && phase ? (phase === 'main' ? clock.main : clock.iteration(iter)) : null;
  return (
    <section
      aria-label={panels.explain.aria}
      style={toneVar(tone)}
      className="border-l-4 border-(--c) bg-surface p-4"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-label">
        <span className="border border-(--c) px-2 py-0.5 text-ink">{stepKinds[kind]}</span>
        {time !== null && <span className="text-muted">{clock.time(formatMs(time), where)}</span>}
      </div>
      <p className={`min-h-[4lh] text-lead leading-snug ${kind === 'error' ? 'text-danger' : 'text-ink'}`}>
        {msg}
      </p>
      {next && (
        <button
          type="button"
          onClick={next.go}
          className="mt-3 min-h-11 border border-accent px-3 text-left text-small text-accent hover:bg-accent-wash"
        >
          {panels.explain.next(next.title)} <span aria-hidden="true">→</span>
        </button>
      )}
      <p className="sr-only" aria-live="polite">
        {announce ? msg : ''}
      </p>
    </section>
  );
}
