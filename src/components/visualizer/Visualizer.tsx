// The visualizer island: toolbar, code + console, explanation + call stack, and the mode's board.
import { useRef } from 'react';
import { EMPTY_SNAPSHOT } from '../../lib/engine/empty.ts';
import type { Mode } from '../../lib/engine/types.ts';
import { uiFor, type Locale } from '../../lib/locales.ts';
import { BrowserBoard } from './BrowserBoard.tsx';
import { CodeEditor } from './CodeEditor.tsx';
import { ConsolePanel } from './ConsolePanel.tsx';
import { ExplainCard } from './ExplainCard.tsx';
import { NodeBoard } from './NodeBoard.tsx';
import { Panel } from './QueuePanel.tsx';
import { Predict } from './Predict.tsx';
import { PseudocodePanel } from './PseudocodePanel.tsx';
import { Walkthrough } from './Walkthrough.tsx';
import { StackPanel } from './StackPanel.tsx';
import { Toolbar, Transport } from './Toolbar.tsx';
import { kindTone, panelFor } from './regions.ts';
import { useCourier } from './useCourier.ts';
import { usePresenterKeys } from './usePresenterKeys.ts';
import { LocaleContext } from './useUi.ts';
import { useSimulation, type Example } from './useSimulation.ts';

interface Props {
  mode: Mode;
  locale: Locale;
  examples: Example[];
}

export default function Visualizer({ mode, locale, examples }: Props) {
  const { intro, panels } = uiFor(locale);
  const root = useRef<HTMLDivElement>(null);
  const sim = useSimulation(mode, locale, examples, () => capture());
  const capture = useCourier(root, sim.index);

  const s = sim.snapshot ?? EMPTY_SNAPSHOT;
  const hl = sim.snapshot ? panelFor(s.hl, mode) : null;
  const hlTone = kindTone[s.kind];
  const example = examples.find((e) => e.slug === sim.slug);
  const atEnd = !sim.editing && sim.trace.length > 0 && sim.index === sim.trace.length - 1;
  const nextExample = atEnd ? examples[examples.findIndex((e) => e.slug === sim.slug) + 1] : undefined;

  usePresenterKeys(root, sim);

  // inline-size containment: no column's content (e.g. the editor before its styles mount) can resize the grid.
  const col = 'flex min-w-0 flex-col gap-px bg-line [contain:inline-size] [&>*:last-child]:grow';
  return (
    <LocaleContext.Provider value={locale}>
      <div
        ref={root}
        tabIndex={-1}
        aria-busy={sim.running}
        className="relative border border-line bg-surface pb-dock outline-none sm:pb-0"
      >
        <Toolbar sim={sim} examples={examples} />
        {example && <p className="border-b border-line px-4 py-2 text-small text-muted">{example.summary}</p>}

        <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.85fr)_minmax(0,1.2fr)]">
          <div className={col}>
            <Panel
              num="01"
              phoneNum="03"
              title={panels.code.title}
              subtitle={sim.editing ? panels.code.hintEditing : panels.code.hintRunning}
              meta={!sim.editing && s.line ? panels.code.line(s.line) : undefined}
            >
              <CodeEditor
                code={sim.code}
                editing={sim.editing}
                line={s.line}
                onChange={sim.setCode}
                onRun={() => void sim.run(sim.code, true)}
                failed={sim.error !== null}
              />
            </Panel>
            {!sim.editing && sim.trace.length > 0 && (
              <Predict key={`${sim.slug}:${sim.code}`} seed={sim.slug} answer={sim.trace.at(-1)!.console} />
            )}
          </div>

          <div className={`${col} max-sm:order-first`}>
            <ExplainCard
              mode={mode}
              kind={sim.running ? 'running' : sim.error ? 'error' : sim.snapshot ? s.kind : 'ready'}
              msg={sim.running ? intro.running : (sim.error ?? (sim.snapshot ? s.msg : intro[mode]))}
              time={sim.snapshot ? s.clock : null}
              phase={s.phase}
              iter={s.iter}
              announce={!sim.playing}
              next={
                nextExample && {
                  title: nextExample.title,
                  go: () => {
                    sim.selectExample(nextExample.slug);
                    // The button unmounts with the old run: keep focus in the visualizer so arrow keys still step.
                    root.current?.focus();
                  },
                }
              }
            />
            <StackPanel frames={s.stack} active={hl === 'stack'} hlTone={hlTone} />
            <ConsolePanel lines={s.console} active={hl === 'console'} hlTone={hlTone} />
          </div>

          <div className={`${col} sm:col-span-2 lg:col-span-1`}>
            {mode === 'node' ? (
              <NodeBoard s={s} hl={hl} hlTone={hlTone} />
            ) : (
              <BrowserBoard s={s} hl={hl} hlTone={hlTone} />
            )}
            <PseudocodePanel mode={mode} s={sim.snapshot ?? null} prev={sim.trace[sim.index - 1]} />
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-(--z-header) border-t border-line bg-surface p-3 sm:hidden">
          <Transport sim={sim} />
        </div>
        <div
          data-courier-layer
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-(--z-courier)"
        />
      </div>
      {example?.walkthrough && sim.code === example.code && (
        <Walkthrough title={example.title} text={example.walkthrough} />
      )}
    </LocaleContext.Provider>
  );
}
