import type { StackFrame } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import { Chip, Panel } from './QueuePanel.tsx';
import { frameCid, type Tone } from './regions.ts';

interface Props {
  frames: readonly StackFrame[];
  active: boolean;
  hlTone: Tone;
}

/** Call stack, drawn bottom-up; the top frame is the one running now. */
export function StackPanel({ frames, active, hlTone }: Props) {
  const { panels } = useUi();
  const p = panels.callStack;
  return (
    <Panel
      num="03"
      phoneNum="01"
      title={p.title}
      subtitle={p.subtitle}
      meta={frames.length}
      active={active}
      hlTone={hlTone}
    >
      {frames.length ? (
        <ol aria-label={p.title} className="flex min-h-24 flex-col-reverse justify-start gap-2">
          {frames.map((f, i) => (
            <Chip
              key={f.id}
              cid={frameCid(f)}
              region="stack"
              tone={i === frames.length - 1 ? 'accent' : 'frame'}
              label={f.label}
              top={i === frames.length - 1}
            />
          ))}
        </ol>
      ) : (
        <p className="flex min-h-24 items-end font-mono text-small text-muted">{p.empty}</p>
      )}
    </Panel>
  );
}
