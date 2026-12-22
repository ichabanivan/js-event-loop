// Numbered instrument panel, chips and a generic queue panel.
import type { ReactNode } from 'react';
import type { Item } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import { itemCid, toneVar, type Tone } from './regions.ts';

interface PanelProps {
  num: string;
  /** On phones the explanation column comes first, so these panels count in that order. */
  phoneNum?: string;
  title: string;
  subtitle?: string | undefined;
  /** Right-aligned mono readout, e.g. a count. */
  meta?: ReactNode;
  /** The step's highlighted region: draws a ring in `hlTone`. */
  active?: boolean;
  hlTone?: Tone;
  className?: string;
  children?: ReactNode;
}

export function Panel({
  num,
  phoneNum = num,
  title,
  subtitle,
  meta,
  active = false,
  hlTone = 'accent',
  className = '',
  children,
}: PanelProps) {
  return (
    <section
      data-hl={active}
      style={toneVar(hlTone)}
      className={`relative min-w-0 bg-surface p-4 transition-shadow duration-(--duration-base) data-[hl=true]:z-1 data-[hl=true]:shadow-[inset_0_0_0_2px_var(--c)] ${className}`}
    >
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="flex items-baseline gap-2 text-body font-semibold text-ink">
          <span className="font-mono text-label text-accent max-sm:hidden">{num}</span>
          <span className="font-mono text-label text-accent sm:hidden">{phoneNum}</span>
          {title}
        </h2>
        {meta !== undefined && <span className="font-mono text-label text-muted">{meta}</span>}
      </header>
      {subtitle && <p className="-mt-2 mb-3 text-small text-muted">{subtitle}</p>}
      {children}
    </section>
  );
}

interface ChipProps {
  cid: string;
  region: string;
  tone: Tone;
  label: string;
  info?: string | undefined;
  top?: boolean;
}

export function Chip({ cid, region, tone, label, info, top = false }: ChipProps) {
  return (
    <li
      data-cid={cid}
      data-region={region}
      data-top={top || undefined}
      style={toneVar(tone)}
      className="flex max-w-full min-w-0 items-baseline gap-2 border border-(--c) tint px-2.5 py-1.5 font-mono text-small break-all text-ink"
    >
      <span>{label}</span>
      {info && <small className="text-label whitespace-nowrap text-muted">{info}</small>}
    </li>
  );
}

interface ChipListProps {
  items: readonly Item[];
  region: string;
  tone: Tone;
  label: string;
  info?: ((item: Item) => string | undefined) | undefined;
}

export function ChipList({ items, region, tone, label, info }: ChipListProps) {
  const { panels } = useUi();
  if (!items.length) return <p className="font-mono text-small text-muted">{panels.emptyQueue}</p>;
  return (
    <ol aria-label={label} className="flex flex-wrap gap-2">
      {items.map((x) => (
        <Chip key={x.id} cid={itemCid(x)} region={region} tone={tone} label={x.label} info={info?.(x)} />
      ))}
    </ol>
  );
}

interface QueuePanelProps extends Omit<PanelProps, 'children' | 'meta'> {
  items: readonly Item[];
  region: string;
  tone: Tone;
  info?: (item: Item) => string | undefined;
  children?: ReactNode;
}

/** A panel that lists one queue as chips, with its length as the readout. */
export function QueuePanel({ items, region, tone, info, children, ...panel }: QueuePanelProps) {
  return (
    <Panel {...panel} meta={items.length}>
      <ChipList items={items} region={region} tone={tone} label={panel.title} info={info} />
      {children}
    </Panel>
  );
}
