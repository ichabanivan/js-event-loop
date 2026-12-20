import type { ApiItem, Snapshot } from '../../lib/engine/types.ts';
import { panels } from '../../data/ui.ts';
import { ChipList, Panel } from './QueuePanel.tsx';
import { itemCid, toneVar, type Tone } from './regions.ts';

const MAX_SLOTS = 8;

interface Props {
  s: Snapshot;
  active: boolean;
  hlTone: Tone;
}

/** libuv: timers and sockets, thread pool slots, and jobs waiting for a free thread. */
export function ThreadPool({ s, active, hlTone }: Props) {
  const l = panels.libuv;
  const { size, workers, waiting } = s.pool;
  const shown = Math.min(size, MAX_SLOTS);
  const sub = 'mb-2 font-mono text-label uppercase text-muted';
  return (
    <Panel num="07" title={l.title} subtitle={l.subtitle} active={active} hlTone={hlTone}>
      <h4 className={sub}>{l.timersAndSockets}</h4>
      <ChipList
        items={s.apis}
        region="apis"
        tone="io"
        label={l.timersAndSockets}
        info={(x) => (x as ApiItem).info}
      />
      <h4 className={`${sub} mt-4`}>{l.threadPoolSized(size)}</h4>
      <ol aria-label={l.threadPool} className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">
        {Array.from({ length: shown }, (_, k) => {
          const w = workers[k];
          return w ? (
            <li
              key={k}
              data-cid={itemCid(w)}
              data-region="pool"
              style={toneVar('io')}
              className="border border-(--c) bg-[color-mix(in_srgb,var(--c)_12%,var(--surface))] px-2.5 py-1.5 font-mono text-small break-all text-ink"
            >
              <span className="block text-label text-muted">{l.threadBusy(k + 1, w.info)}</span>
              {w.label}
            </li>
          ) : (
            <li
              key={k}
              className="border border-dashed border-line-strong px-2.5 py-1.5 font-mono text-small text-muted"
            >
              <span className="block text-label">{l.thread(k + 1)}</span>
              {l.free}
            </li>
          );
        })}
        {size > shown && (
          <li className="px-2.5 py-1.5 font-mono text-small text-muted">{l.more(size - shown)}</li>
        )}
      </ol>
      <h4 className={`${sub} mt-4`}>{l.waiting}</h4>
      <ChipList items={waiting} region="waiting" tone="io" label={l.waiting} />
    </Panel>
  );
}
