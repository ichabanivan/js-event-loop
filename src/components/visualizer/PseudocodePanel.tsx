// The event loop as pseudocode, with the line the current step is on highlighted.
import type { Mode, Snapshot } from '../../lib/engine/types.ts';
import { pseudocode, pseudocodeLines } from '../../lib/pseudocode.ts';
import { Panel } from './QueuePanel.tsx';
import { useUi } from './useUi.ts';

interface Props {
  mode: Mode;
  s: Snapshot | null;
}

export function PseudocodePanel({ mode, s }: Props) {
  const { panels } = useUi();
  const on = new Set(s ? pseudocodeLines(mode, s) : []);
  return (
    <Panel num="09" title={panels.pseudocode.title} subtitle={panels.pseudocode.subtitle}>
      <pre className="overflow-x-auto font-mono text-label leading-6 text-ink">
        {pseudocode[mode].map((line, i) => (
          <div
            key={i}
            aria-current={on.has(i + 1) ? 'step' : undefined}
            className="px-2 text-muted transition-colors duration-(--duration-base) aria-[current=step]:bg-accent-wash aria-[current=step]:text-ink"
          >
            {line}
          </div>
        ))}
      </pre>
    </Panel>
  );
}
