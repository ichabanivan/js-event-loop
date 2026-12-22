import { useLayoutEffect, useRef } from 'react';
import type { ConsoleLine } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import { Panel } from './QueuePanel.tsx';
import { sourceTone, toneVar, type ConsoleSource, type Tone } from './regions.ts';

interface Props {
  lines: readonly ConsoleLine[];
  active: boolean;
  hlTone: Tone;
}

export function ConsolePanel({ lines, active, hlTone }: Props) {
  const { panels } = useUi();
  const box = useRef<HTMLOListElement>(null);
  // Keep the newest line visible by scrolling the console itself, never the page.
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines.length]);

  return (
    <Panel
      num="04"
      phoneNum="02"
      title={panels.console.title}
      meta={lines.length}
      active={active}
      hlTone={hlTone}
    >
      <ol
        ref={box}
        tabIndex={0}
        aria-label={panels.console.title}
        className="max-h-56 min-h-16 overflow-y-auto border border-line bg-surface-2 p-3 font-mono text-small"
      >
        {lines.length ? (
          lines.map((l, i) => <ConsoleRow key={i} line={l} />)
        ) : (
          <li className="text-muted">{panels.console.empty}</li>
        )}
      </ol>
    </Panel>
  );
}

/** Where a line was printed from, as a colored tag (shared with the Predict panel). */
export function SourceTag({ source }: { source: ConsoleLine['source'] }) {
  const consoleCopy = useUi().panels.console;
  const from = (source && source in sourceTone ? source : 'main') as ConsoleSource;
  return (
    <span
      aria-hidden="true"
      style={toneVar(sourceTone[from])}
      className="w-24 shrink-0 truncate border-l-2 border-(--c) pl-1.5 text-label text-muted"
    >
      {consoleCopy.source[from]}
    </span>
  );
}

/** One printed line with a tag naming the queue or phase it came from. */
function ConsoleRow({ line }: { line: ConsoleLine }) {
  const consoleCopy = useUi().panels.console;
  const from = (line.source && line.source in sourceTone ? line.source : 'main') as ConsoleSource;
  return (
    <li
      className={`flex items-baseline gap-2 ${line.type === 'error' ? 'text-danger' : 'text-ink'}`}
      aria-label={consoleCopy.sourceAria(line.text, consoleCopy.source[from])}
    >
      <SourceTag source={line.source} />
      <span className="min-w-0 wrap-anywhere">{line.text}</span>
    </li>
  );
}
