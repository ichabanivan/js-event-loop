import type { Example, Simulation } from './useSimulation.ts';
import { toolbar as t } from '../../data/ui.ts';

const btn =
  'inline-flex min-h-11 items-center justify-center gap-2 border border-line bg-surface px-4 text-small font-medium text-ink hover:border-line-strong disabled:opacity-50';
const primary =
  'inline-flex min-h-11 items-center justify-center gap-2 border border-accent bg-accent px-5 text-small font-semibold text-on-accent hover:shadow-glow disabled:opacity-50';

/** Back · Step · Play: the presenter's controls. Also used in the sticky bottom bar on phones. */
export function Transport({ sim, className = '' }: { sim: Simulation; className?: string }) {
  const none = !sim.trace.length || sim.editing;
  const atEnd = sim.index >= sim.trace.length - 1;
  const play = sim.playing ? t.pause : t.play;
  return (
    <div className={`flex gap-2 ${className}`}>
      <button
        type="button"
        className={btn}
        onClick={sim.back}
        disabled={none || sim.index === 0}
        title={t.back.title}
        aria-label={t.back.aria}
      >
        <span aria-hidden="true">←</span> {t.back.label}
      </button>
      <button
        type="button"
        className={`${primary} grow`}
        onClick={sim.step}
        disabled={none || atEnd}
        title={t.step.title}
        aria-label={t.step.aria}
      >
        {t.step.label} <span aria-hidden="true">→</span>
      </button>
      <button
        type="button"
        className={btn}
        onClick={sim.togglePlay}
        disabled={none}
        aria-pressed={sim.playing}
        title={play.title}
        aria-label={play.aria}
      >
        <span aria-hidden="true">{sim.playing ? '❚❚' : '▶'}</span> {play.label}
      </button>
    </div>
  );
}

export function Toolbar({ sim, examples }: { sim: Simulation; examples: readonly Example[] }) {
  const total = sim.trace.length;
  const none = !total || sim.editing;
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-line bg-surface px-4 py-3">
      <label className="flex min-w-0 grow flex-col gap-1 sm:grow-0">
        <span className="font-mono text-label text-muted uppercase">{t.example.label}</span>
        <select
          className="min-h-11 max-w-full min-w-0 border border-line bg-surface px-3 text-small text-ink sm:max-w-72"
          value={sim.slug}
          onChange={(e) => sim.selectExample(e.target.value)}
          aria-label={t.example.aria}
        >
          {examples.map((e) => (
            <option key={e.slug} value={e.slug}>
              {e.title}
            </option>
          ))}
        </select>
      </label>

      <Transport sim={sim} className="max-[640px]:hidden" />

      <div className="flex gap-2">
        <button
          type="button"
          className={btn}
          onClick={sim.restart}
          disabled={none}
          title={t.restart.title}
          aria-label={t.restart.aria}
        >
          <span aria-hidden="true">⇤</span> {t.restart.label}
        </button>
        {sim.editing ? (
          <button
            type="button"
            className={primary}
            onClick={() => void sim.run(sim.code, true)}
            disabled={sim.running}
            title={t.run.title}
            aria-label={t.run.aria}
          >
            {t.run.label} <span aria-hidden="true">↵</span>
          </button>
        ) : (
          <button
            type="button"
            className={btn}
            onClick={sim.edit}
            title={t.edit.title}
            aria-label={t.edit.aria}
          >
            {t.edit.label}
          </button>
        )}
      </div>

      <label className="flex flex-col gap-1">
        <span className="font-mono text-label text-muted uppercase">{t.speed.label}</span>
        <span className="flex min-h-11 items-center gap-2 text-small text-muted">
          {t.speed.slow}
          <input
            type="range"
            min={0}
            max={100}
            value={sim.speed}
            onChange={(e) => sim.setSpeed(Number(e.target.value))}
            aria-label={t.speed.aria}
            className="w-24 accent-(--accent)"
          />
          {t.speed.fast}
        </span>
      </label>

      <div className="flex min-w-48 grow items-center gap-3">
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={sim.index}
          disabled={none}
          onChange={(e) => sim.seek(Number(e.target.value))}
          aria-label={t.scrubber.aria}
          aria-valuetext={t.scrubber.valueText(sim.index + 1, total)}
          className="min-h-11 grow accent-(--accent)"
        />
        <span className="font-mono text-small whitespace-nowrap text-ink tabular-nums">
          step {total ? sim.index + 1 : 0} / {total}
        </span>
      </div>
    </div>
  );
}
