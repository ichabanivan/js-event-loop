// "Predict the output": the learner orders the console lines before stepping, then checks the guess.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ConsoleLine } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import { Panel } from './QueuePanel.tsx';
import { toneVar } from './regions.ts';
import { SourceTag } from './ConsolePanel.tsx';

/** More lines than this make the puzzle a chore, so the panel is hidden. */
const MAX_LINES = 12;
const MIN_LINES = 2;

interface Props {
  /** The run's final console: the answer. */
  answer: readonly ConsoleLine[];
  /** Changes with the example, so a fresh puzzle gets a fresh shuffle. */
  seed: string;
}

/** Deterministic shuffle (string hash → LCG), so the order is stable while the puzzle is open. */
function shuffled(n: number, seed: string): number[] {
  let h = [...seed].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const next = () => (h = (h * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  // A puzzle that starts solved teaches nothing: rotate by one if the shuffle kept the real order.
  return order.every((v, i) => v === i) ? [...order.slice(1), order[0]!] : order;
}

const chip = 'border border-line bg-surface px-2 py-1 text-left font-mono text-small text-ink';

export function Predict({ answer, seed }: Props) {
  const { predict: t } = useUi();
  const lines = answer.filter((l) => l.type === 'log');
  const pool = useMemo(() => shuffled(lines.length, seed), [lines.length, seed]);
  const [picked, setPicked] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  // The clicked chip unmounts; move focus to the next chip (or Undo) so keyboard users keep their place.
  const poolRef = useRef<HTMLUListElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    (poolRef.current?.querySelector('button') ?? undoRef.current)?.focus();
  }, [picked]);
  if (lines.length < MIN_LINES || lines.length > MAX_LINES) return null;

  // Lines with the same text are interchangeable, so compare texts, not indexes.
  const textAt = (i: number) => lines[i]!.text;
  const done = picked.length === lines.length;
  const right = picked.filter((p, i) => textAt(p) === textAt(i)).length;
  const restart = () => {
    setPicked([]);
    setRevealed(false);
  };

  return (
    <Panel num="02" phoneNum="04" title={t.title} subtitle={t.intro}>
      {!done && <h3 className="mb-2 font-mono text-label text-muted">{t.pool}</h3>}
      <ul ref={poolRef} className="flex flex-wrap gap-2">
        {pool
          .filter((i) => !picked.includes(i))
          .map((i) => (
            <li key={i}>
              <button
                type="button"
                className={`${chip} min-h-11 hover:border-accent`}
                onClick={() => {
                  refocus.current = true;
                  setPicked([...picked, i]);
                }}
                aria-label={t.placeAria(textAt(i))}
              >
                {textAt(i)}
              </button>
            </li>
          ))}
      </ul>

      <h3 className={`${done ? '' : 'mt-4'} mb-2 font-mono text-label text-muted`}>{t.yours}</h3>
      <ol className="flex flex-col gap-1">
        {picked.length === 0 && <li className="text-small text-muted">{t.emptyYours}</li>}
        {picked.map((p, i) => {
          const ok = textAt(p) === textAt(i);
          return (
            <li
              key={p}
              style={done ? toneVar(ok ? 'io' : 'danger') : undefined}
              className={`${chip} flex gap-3 ${done ? 'border-(--c)' : ''}`}
            >
              <span className="text-muted">{i + 1}</span>
              <span className="grow">{textAt(p)}</span>
              {done && (
                <span className="text-(--c)">
                  <span aria-hidden="true">{ok ? '✓' : '✗'}</span>
                  <span className="sr-only">{ok ? t.right : t.wrong}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-3 min-h-6 text-small text-ink" aria-live="polite">
        {done ? t.score(right, lines.length) : ''}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          ref={undoRef}
          className={`${chip} min-h-11 px-3 aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
          onClick={() => setPicked(picked.slice(0, -1))}
          aria-disabled={!picked.length}
        >
          {t.undo}
        </button>
        <button type="button" className={`${chip} min-h-11 px-3`} onClick={restart}>
          {t.reset}
        </button>
        {done && right < lines.length && (
          <button type="button" className={`${chip} min-h-11 px-3`} onClick={() => setRevealed(true)}>
            {t.reveal}
          </button>
        )}
      </div>

      {revealed && (
        <>
          <h3 className="mt-4 mb-2 font-mono text-label text-muted">{t.answer}</h3>
          <ol className="flex flex-col gap-1">
            {lines.map((l, i) => (
              <li key={i} className={`${chip} flex gap-3`}>
                <span className="text-muted">{i + 1}</span>
                <span className="grow">{l.text}</span>
                <SourceTag source={l.source} />
              </li>
            ))}
          </ol>
        </>
      )}
    </Panel>
  );
}
