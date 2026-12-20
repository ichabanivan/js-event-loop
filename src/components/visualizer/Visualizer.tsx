// The visualizer island: toolbar, code + console, explanation + call stack, and the mode's board.
import { useEffect, useRef } from 'react';
import type { Mode, Snapshot } from '../../lib/engine/types.ts';
import { intro, panels } from '../../data/ui.ts';
import { BrowserBoard } from './BrowserBoard.tsx';
import { CodeEditor } from './CodeEditor.tsx';
import { ConsolePanel } from './ConsolePanel.tsx';
import { ExplainCard } from './ExplainCard.tsx';
import { NodeBoard } from './NodeBoard.tsx';
import { Panel } from './QueuePanel.tsx';
import { StackPanel } from './StackPanel.tsx';
import { Toolbar, Transport } from './Toolbar.tsx';
import { kindTone, panelFor } from './regions.ts';
import { useCourier } from './useCourier.ts';
import { useSimulation, type Example } from './useSimulation.ts';

interface Props {
  mode: Mode;
  examples: Example[];
}

/** Shown before the first run and after an error: every region empty. */
const EMPTY: Snapshot = {
  msg: '',
  kind: 'idle',
  hl: null,
  clock: 0,
  line: 0,
  stack: [],
  apis: [],
  console: [],
  tasks: [],
  micro: [],
  raf: [],
  rendering: false,
  nextTick: [],
  promise: [],
  q: { timers: [], pending: [], poll: [], check: [], close: [] },
  phase: null,
  iter: 0,
  pool: { size: 4, workers: [null, null, null, null], waiting: [] },
};

export default function Visualizer({ mode, examples }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const sim = useSimulation(mode, examples, () => capture());
  const capture = useCourier(root, sim.index);

  const s = sim.snapshot ?? EMPTY;
  const hl = sim.snapshot ? panelFor(s.hl, mode) : null;
  const hlTone = kindTone[s.kind];
  const example = examples.find((e) => e.slug === sim.slug);

  // Presenter keys. Never take Space/Enter from a focused control, and nothing at all from fields or the editor.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (sim.editing) {
          e.preventDefault();
          void sim.run(sim.code, true);
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || sim.editing) return;
      if (target?.closest('input, select, textarea, [contenteditable="true"], .cm-editor')) return;
      const onControl = !!target?.closest('button, a, summary');
      if (e.key === 'ArrowRight') sim.step();
      else if (e.key === 'ArrowLeft') sim.back();
      else if (e.key === 'Home') sim.restart();
      else if (e.key === ' ' && !onControl) sim.togglePlay();
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sim]);

  const col = 'flex min-w-0 flex-col gap-px bg-line [&>*:last-child]:grow';
  return (
    <div ref={root} className="relative border border-line bg-surface pb-20 min-[641px]:pb-0">
      <Toolbar sim={sim} examples={examples} />
      {example && <p className="border-b border-line px-4 py-2 text-small text-muted">{example.summary}</p>}

      <div className="grid gap-px bg-line min-[641px]:grid-cols-2 min-[1025px]:grid-cols-[minmax(0,1.3fr)_minmax(0,0.85fr)_minmax(0,1.2fr)]">
        <div className={col}>
          <Panel
            num="01"
            title={panels.code.title}
            subtitle={sim.editing ? panels.code.hintEditing : panels.code.hintRunning}
            meta={!sim.editing && s.line ? `line ${s.line}` : undefined}
          >
            <CodeEditor
              code={sim.code}
              editing={sim.editing}
              line={s.line}
              onChange={sim.setCode}
              onRun={() => void sim.run(sim.code, true)}
            />
          </Panel>
        </div>

        <div className={`${col} max-[640px]:order-first`}>
          <ExplainCard
            mode={mode}
            kind={sim.error ? 'error' : sim.snapshot ? s.kind : 'ready'}
            msg={sim.error ?? (sim.snapshot ? s.msg : intro[mode])}
            time={sim.snapshot ? s.clock : null}
            phase={s.phase}
            iter={s.iter}
            announce={!sim.playing}
          />
          <StackPanel frames={s.stack} active={hl === 'stack'} hlTone={hlTone} />
          <ConsolePanel lines={s.console} active={hl === 'console'} hlTone={hlTone} />
        </div>

        <div className={`${col} min-[641px]:col-span-2 min-[1025px]:col-span-1`}>
          {mode === 'node' ? (
            <NodeBoard s={s} hl={hl} hlTone={hlTone} />
          ) : (
            <BrowserBoard s={s} hl={hl} hlTone={hlTone} />
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-(--z-header) border-t border-line bg-surface p-3 min-[641px]:hidden">
        <Transport sim={sim} />
      </div>
      <div
        data-courier-layer
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-(--z-courier)"
      />
    </div>
  );
}
