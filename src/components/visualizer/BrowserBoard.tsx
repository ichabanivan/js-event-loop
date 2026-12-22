import type { ApiItem, Region, Snapshot } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import type { UiStrings } from '../../data/ui.ts';
import { QueuePanel } from './QueuePanel.tsx';
import { toneVar, type Tone } from './regions.ts';

interface Props {
  s: Snapshot;
  hl: Region | null;
  hlTone: Tone;
}

const loopText = (s: Snapshot, loopIndicator: UiStrings['loopIndicator']) =>
  s.kind === 'done'
    ? loopIndicator.done
    : s.stack.length
      ? loopIndicator.stackBusy
      : s.kind === 'idle'
        ? loopIndicator.idle
        : loopIndicator.checkingQueues;

export function BrowserBoard({ s, hl, hlTone }: Props) {
  const { loopIndicator, panels } = useUi();
  const busy = !s.stack.length && s.kind !== 'done' && s.kind !== 'idle';
  return (
    <div className="grid gap-px bg-line">
      <QueuePanel
        num="05"
        title={panels.webApis.title}
        subtitle={panels.webApis.subtitle}
        items={s.apis}
        region="apis"
        tone="io"
        info={(x) => (x as ApiItem).info}
        active={hl === 'apis'}
        hlTone={hlTone}
      />
      <p
        style={toneVar(busy ? 'accent' : 'muted')}
        className="flex items-center gap-2 bg-surface-2 px-4 py-2 font-mono text-small text-(--c)"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M21 12a9 9 0 1 1-3-6.7" />
          <path d="M21 4v5h-5" />
        </svg>
        {loopText(s, loopIndicator)}
      </p>
      <QueuePanel
        num="06"
        title={panels.microtaskQueue.title}
        subtitle={panels.microtaskQueue.subtitle}
        items={s.micro}
        region="micro"
        tone="micro"
        active={hl === 'micro'}
        hlTone={hlTone}
      />
      <QueuePanel
        num="07"
        title={panels.taskQueue.title}
        subtitle={panels.taskQueue.subtitle}
        items={s.tasks}
        region="tasks"
        tone="macro"
        active={hl === 'tasks'}
        hlTone={hlTone}
      />
      <QueuePanel
        num="08"
        title={panels.render.title}
        subtitle={panels.render.subtitle}
        items={s.raf}
        region="raf"
        tone="render"
        active={hl === 'raf'}
        hlTone={hlTone}
      >
        <p
          data-on={s.rendering}
          className="mt-3 border border-dashed border-line-strong px-3 py-2 font-mono text-small text-muted data-[on=true]:border-solid data-[on=true]:border-render data-[on=true]:tint data-[on=true]:text-ink"
          style={toneVar('render')}
        >
          {panels.render.pipeline}
        </p>
      </QueuePanel>
    </div>
  );
}
