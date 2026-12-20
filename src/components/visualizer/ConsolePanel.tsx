import { useLayoutEffect, useRef } from 'react';
import type { ConsoleLine } from '../../lib/engine/types.ts';
import { panels } from '../../data/ui.ts';
import { Panel } from './QueuePanel.tsx';
import type { Tone } from './regions.ts';

interface Props {
  lines: readonly ConsoleLine[];
  active: boolean;
  hlTone: Tone;
}

export function ConsolePanel({ lines, active, hlTone }: Props) {
  const box = useRef<HTMLOListElement>(null);
  // Keep the newest line visible by scrolling the console itself, never the page.
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines.length]);

  return (
    <Panel num="02" title={panels.console.title} meta={lines.length} active={active} hlTone={hlTone}>
      <ol
        ref={box}
        tabIndex={0}
        aria-label={panels.console.title}
        className="max-h-56 min-h-16 overflow-y-auto border border-line bg-surface-2 p-3 font-mono text-small"
      >
        {lines.length ? (
          lines.map((l, i) => (
            <li key={i} className={l.type === 'error' ? 'text-danger' : 'text-ink'}>
              <span aria-hidden="true" className="mr-2 text-muted">
                ›
              </span>
              {l.text}
            </li>
          ))
        ) : (
          <li className="text-muted">{panels.console.empty}</li>
        )}
      </ol>
    </Panel>
  );
}
