// The event loop as pseudocode, with the line the current step is on highlighted.
import type { Mode, Snapshot } from '../../lib/engine/types.ts';
import { pseudocode, pseudocodeLines } from '../../lib/pseudocode.ts';
import { Panel } from './QueuePanel.tsx';
import { useUi } from './useUi.ts';

interface Props {
  mode: Mode;
  s: Snapshot | null;
  /** The step before `s`, to spot callbacks added to a queue. */
  prev?: Snapshot | undefined;
}

export function PseudocodePanel({ mode, s, prev }: Props) {
  const { panels } = useUi();
  const on = new Set(s ? pseudocodeLines(mode, s, prev) : []);
  return (
    <Panel num="09" title={panels.pseudocode.title} subtitle={panels.pseudocode.subtitle}>
      <pre
        tabIndex={0}
        aria-label={panels.pseudocode.title}
        className="overflow-x-auto font-mono text-label leading-6 text-ink"
      >
        {pseudocode[mode].map((line, i) => (
          <span
            key={i}
            aria-current={on.has(i + 1) ? 'step' : undefined}
            className="group block border-l-4 border-transparent px-2 text-muted transition-colors duration-(--duration-base) aria-[current=step]:border-accent aria-[current=step]:bg-(--accent-wash-strong) aria-[current=step]:font-semibold aria-[current=step]:text-ink"
          >
            {/* A marker as well as color, so the line in progress reads without color vision. */}
            <span aria-hidden="true" className="inline-block w-[2ch] text-accent select-none">
              <span className="invisible group-aria-[current=step]:visible">▶</span>
            </span>
            {line}
          </span>
        ))}
      </pre>
    </Panel>
  );
}
