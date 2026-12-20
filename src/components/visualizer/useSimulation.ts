// Visualizer state: code, trace, current step, playback. Runs code through the engine worker.
import { useCallback, useEffect, useRef, useState } from 'react';
import { runSimulation } from '../../lib/engine/client.ts';
import type { Mode, Snapshot } from '../../lib/engine/types.ts';

export interface Example {
  slug: string;
  title: string;
  summary: string;
  code: string;
}

/** How the current step was reached: only `forward` animates the courier; `manual` decides announcements. */
export type Move = 'forward' | 'jump';

const delayFor = (speed: number) => 2200 - speed * 20; // speed 0..100 → 2.2 s .. 0.2 s per step

export function useSimulation(mode: Mode, examples: readonly Example[], onBeforeForward?: () => void) {
  const [slug, setSlug] = useState(examples[0]?.slug ?? '');
  const [code, setCode] = useState(examples[0]?.code ?? '');
  const [trace, setTrace] = useState<readonly Snapshot[]>([]);
  const [index, setIndex] = useState(0);
  const [move, setMove] = useState<Move>('jump');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(55);
  const [editing, setEditing] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runId = useRef(0);
  const before = useRef(onBeforeForward);
  before.current = onBeforeForward;
  const last = trace.length - 1;

  const run = useCallback(
    async (src: string, autoplay = false) => {
      const id = ++runId.current;
      setPlaying(false);
      setRunning(true);
      const result = await runSimulation(src, mode).catch(
        (e: unknown) => ({ ok: false, error: String(e) }) as const,
      );
      if (id !== runId.current) return; // a newer run replaced this one
      setRunning(false);
      setMove('jump');
      setIndex(0);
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
    [mode],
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
    setMove('forward');
    setIndex(index + 1);
    return true;
  }, [index, last]);

  const seek = useCallback(
    (i: number) => {
      setPlaying(false);
      setMove('jump');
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
    if (index >= last) {
      setMove('jump');
      setIndex(0);
    }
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
    setPlaying(false);
    setEditing(true);
  }, []);

  return {
    slug,
    code,
    setCode,
    trace,
    index,
    snapshot: trace[index] ?? null,
    move,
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
