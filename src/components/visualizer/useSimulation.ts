// Visualizer state: code, trace, current step, playback. Runs code through the engine worker.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { runSimulation } from '../../lib/engine/client.ts';
import type { Mode, Snapshot } from '../../lib/engine/types.ts';
import type { ExampleGroup } from '../../data/ui.ts';
import type { Locale } from '../../lib/locales.ts';

export interface Example {
  slug: string;
  group: ExampleGroup;
  title: string;
  summary: string;
  code: string;
  /** Book-style explanation shown under the visualizer (light markdown: ###, 1., -, `code`, **bold**). */
  walkthrough?: string | undefined;
}

/** Autoplay speed slider: `min`..`max` maps linearly to `slowestMs`..`fastestMs` per step. */
export const PLAYBACK = { min: 0, max: 100, initial: 55, slowestMs: 2200, fastestMs: 200 } as const;

/** A run still computing after this long shows the "running" status. */
const SLOW_RUN_MS = 300;

const delayFor = (speed: number) => {
  const { min, max, slowestMs, fastestMs } = PLAYBACK;
  return slowestMs - ((speed - min) / (max - min)) * (slowestMs - fastestMs);
};

export function useSimulation(
  mode: Mode,
  locale: Locale,
  examples: readonly Example[],
  onBeforeForward?: () => void,
) {
  const [slug, setSlug] = useState(examples[0]?.slug ?? '');
  const [code, setCode] = useState(examples[0]?.code ?? '');
  const [trace, setTrace] = useState<readonly Snapshot[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(PLAYBACK.initial);
  const [editing, setEditing] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runId = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const slow = useRef<ReturnType<typeof setTimeout>>(undefined);
  const before = useRef(onBeforeForward);
  useLayoutEffect(() => {
    before.current = onBeforeForward;
  });
  const last = trace.length - 1;

  const run = useCallback(
    async (src: string, autoplay = false) => {
      const id = ++runId.current;
      abort.current?.abort(); // an older run still computing is thrown away
      const { signal } = (abort.current = new AbortController());
      setPlaying(false);
      // A normal run takes a few ms: say "running" only when it is slow, so the card does not flash.
      clearTimeout(slow.current);
      slow.current = setTimeout(() => setRunning(true), SLOW_RUN_MS);
      setTrace([]); // never show the new code against the old trace
      setIndex(0);
      const result = await runSimulation(src, mode, locale, signal).catch(
        (e: unknown) => ({ ok: false, error: String(e) }) as const,
      );
      if (id !== runId.current) return; // a newer run replaced this one
      clearTimeout(slow.current);
      setRunning(false);
      if (result.ok) {
        setTrace(result.trace);
        setError(null);
        setEditing(false);
        setPlaying(autoplay);
      } else {
        setTrace([]);
        setError(result.error);
        setEditing(true);
      }
    },
    [mode, locale],
  );

  const selectExample = useCallback(
    (next: string) => {
      const ex = examples.find((e) => e.slug === next);
      if (!ex) return;
      setSlug(ex.slug);
      setCode(ex.code);
      const url = new URL(location.href);
      url.searchParams.set('example', ex.slug);
      history.replaceState(history.state, '', url);
      void run(ex.code);
    },
    [examples, run],
  );

  // Deep link: ?example=<slug> on mount, else the first example.
  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get('example');
    const ex = examples.find((e) => e.slug === wanted) ?? examples[0];
    if (!ex) return;
    setSlug(ex.slug);
    setCode(ex.code);
    void run(ex.code);
  }, []); // mount only

  const forward = useCallback(() => {
    if (index >= last) return false;
    before.current?.();
    setIndex(index + 1);
    return true;
  }, [index, last]);

  const seek = useCallback(
    (i: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(last, i)));
    },
    [last],
  );

  const step = useCallback(() => {
    setPlaying(false);
    forward();
  }, [forward]);
  const back = useCallback(() => seek(index - 1), [seek, index]);
  const restart = useCallback(() => seek(0), [seek]);

  const play = useCallback(() => {
    if (!trace.length) return;
    if (index >= last) setIndex(0);
    setPlaying(true);
  }, [trace.length, index, last]);
  const pause = useCallback(() => setPlaying(false), []);
  const togglePlay = useCallback(() => (playing ? pause() : play()), [playing, pause, play]);

  // Autoplay: one forward step per tick; stop at the end.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (!forward()) setPlaying(false);
    }, delayFor(speed));
    return () => clearTimeout(t);
  }, [playing, index, speed, forward]);

  const edit = useCallback(() => {
    runId.current++; // drop a run still in flight, so it can't close the editor
    abort.current?.abort();
    clearTimeout(slow.current);
    setRunning(false);
    setPlaying(false);
    setTrace([]); // the board would show a run the edited code no longer matches
    setIndex(0);
    setEditing(true);
  }, []);

  return {
    slug,
    code,
    setCode,
    trace,
    index,
    snapshot: trace[index] ?? null,
    playing,
    speed,
    setSpeed,
    editing,
    running,
    error,
    run,
    selectExample,
    step,
    back,
    restart,
    seek,
    play,
    pause,
    togglePlay,
    edit,
  };
}

export type Simulation = ReturnType<typeof useSimulation>;
