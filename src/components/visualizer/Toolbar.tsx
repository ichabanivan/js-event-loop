import type { ReactNode } from 'react';
import type { ExampleGroup } from '../../data/ui.ts';
import { useUi } from './useUi.ts';
import { PLAYBACK, type Example, type Simulation } from './useSimulation.ts';

type Copy = { label: string; title: string; aria: string };

const variants = {
  plain: 'border-line bg-surface px-4 font-medium text-ink hover:border-line-strong',
  primary: 'border-accent bg-accent px-5 font-semibold text-on-accent hover:border-ink hover:bg-ink',
} as const;

/**
 * Toolbar button. Unavailable actions use aria-disabled, not `disabled`, so a focused button keeps
 * keyboard focus when it becomes unavailable (for example Step at the last step).
 */
function Action({
  copy,
  onClick,
  off = false,
  variant = 'plain',
  className = '',
  children,
}: {
  copy: Copy;
  onClick: () => void;
  off?: boolean;
  variant?: keyof typeof variants;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-disabled={off}
      onClick={off ? undefined : onClick}
      title={copy.title}
      aria-label={copy.aria}
      className={`inline-flex min-h-11 items-center justify-center gap-2 border text-small aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

const Icon = ({ children }: { children: string }) => <span aria-hidden="true">{children}</span>;

/** Back · Step · Play: the presenter's controls. Also used in the sticky bottom bar on phones. */
export function Transport({ sim, className = '' }: { sim: Simulation; className?: string }) {
  const { toolbar: t } = useUi();
  const none = !sim.trace.length || sim.editing;
  const atEnd = sim.index >= sim.trace.length - 1;
  const play = sim.playing ? t.pause : t.play;
  return (
    <div className={`flex gap-2 ${className}`}>
      <Action copy={t.back} onClick={sim.back} off={none || sim.index === 0}>
        <Icon>←</Icon> {t.back.label}
      </Action>
      <Action copy={t.step} onClick={sim.step} off={none || atEnd} variant="primary" className="grow">
        {t.step.label} <Icon>→</Icon>
      </Action>
      <Action copy={play} onClick={sim.togglePlay} off={none}>
        <Icon>{sim.playing ? '❚❚' : '▶'}</Icon> {play.label}
      </Action>
    </div>
  );
}

const fieldLabel = 'font-mono text-label text-muted';

/** Examples arrive sorted by `order`; consecutive ones with the same group share an optgroup. */
const groupBy = (examples: readonly Example[]) =>
  examples.reduce<Array<[ExampleGroup, Example[]]>>((acc, e) => {
    const last = acc.at(-1);
    if (last?.[0] === e.group) last[1].push(e);
    else acc.push([e.group, [e]]);
    return acc;
  }, []);

export function Toolbar({ sim, examples }: { sim: Simulation; examples: readonly Example[] }) {
  const { exampleGroups, toolbar: t } = useUi();
  const total = sim.trace.length;
  const none = !total || sim.editing;
  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-2 border-b border-line bg-surface px-4 py-3 sm:gap-x-4">
      <label className="flex min-w-0 grow flex-col gap-1 sm:grow-0">
        <span className={fieldLabel}>{t.example.label}</span>
        <select
          className="min-h-11 max-w-full min-w-0 border border-line bg-surface px-3 text-small text-ink sm:max-w-72"
          value={sim.slug}
          onChange={(e) => sim.selectExample(e.target.value)}
          aria-label={t.example.aria}
        >
          {groupBy(examples).map(([group, items]) => (
            <optgroup key={group} label={exampleGroups[group]}>
              {items.map((e) => (
                <option key={e.slug} value={e.slug}>
                  {e.title}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <Transport sim={sim} className="max-sm:hidden" />

      <div className="flex gap-2">
        <Action copy={t.restart} onClick={sim.restart} off={none}>
          <Icon>⇤</Icon> <span className="max-sm:sr-only">{t.restart.label}</span>
        </Action>
        {sim.editing ? (
          <Action
            copy={t.run}
            onClick={() => void sim.run(sim.code, true)}
            off={sim.running}
            variant="primary"
          >
            {t.run.label} <Icon>↵</Icon>
          </Action>
        ) : (
          <Action copy={t.edit} onClick={sim.edit}>
            {t.edit.label}
          </Action>
        )}
      </div>

      <label className="flex flex-col gap-1">
        <span className={`${fieldLabel} max-sm:sr-only`}>{t.speed.label}</span>
        <span className="flex min-h-11 items-center gap-2 text-small text-muted">
          {t.speed.slow}
          <input
            type="range"
            min={PLAYBACK.min}
            max={PLAYBACK.max}
            value={sim.speed}
            onChange={(e) => sim.setSpeed(Number(e.target.value))}
            aria-label={t.speed.aria}
            aria-valuetext={`${sim.speed}%`}
            className="min-h-11 w-20 accent-(--accent) sm:w-24"
          />
          {t.speed.fast}
        </span>
      </label>

      <div className="flex basis-full items-center gap-3">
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
        <span className="font-mono text-small whitespace-nowrap text-ink tabular-nums" aria-hidden="true">
          {t.scrubber.valueText(total ? sim.index + 1 : 0, total)}
        </span>
      </div>
    </div>
  );
}
