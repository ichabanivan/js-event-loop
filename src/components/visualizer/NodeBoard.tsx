import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { PhaseName, Region, Snapshot } from '../../lib/engine/types.ts';
import { useUi } from './useUi.ts';
import { duration, ease, prefersReducedMotion } from '../../lib/motion.ts';
import { num } from '../../lib/format.ts';
import { ChipList, Panel } from './QueuePanel.tsx';
import { ThreadPool } from './ThreadPool.tsx';
import { toneVar, type Tone } from './regions.ts';

gsap.registerPlugin(useGSAP);

interface Props {
  s: Snapshot;
  hl: Region | null;
  hlTone: Tone;
}

const R = 80;
const midAngle = (i: number) => -90 + i * 60 + 30;
const point = (deg: number, r = R) => {
  const a = (deg * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};
const arc = (i: number) => `M ${point(-90 + i * 60 + 4)} A ${R} ${R} 0 0 1 ${point(-90 + (i + 1) * 60 - 4)}`;

// Small chevron at the end of segment i, pointing clockwise along the ring (SVG markers scaled unreliably).
const chevron = (i: number) => {
  const e = -90 + (i + 1) * 60 - 4;
  return `M ${point(e - 4, R - 6)} L ${point(e + 2)} L ${point(e - 4, R + 6)}`;
};
const shortName = (name: string) => name.split(/[ ,]/)[0];

/** Decorative ring: six segments, a needle on the active phase and the iteration in the middle. */
function PhaseRing({ active, iter }: { active: number; iter: number }) {
  const { phaseRing, phases } = useUi();
  return (
    <svg aria-hidden="true" viewBox="-152 -125 304 250" className="w-full max-w-80 shrink-0">
      {phases.map((p, i) => {
        const on = i === active;
        const [x, y] = point(midAngle(i), 108).split(' ');
        return (
          <g key={p.id}>
            {on && (
              <path data-pulse d={arc(i)} fill="none" strokeWidth="24" stroke="var(--phase)" opacity="0" />
            )}
            <path
              d={arc(i)}
              fill="none"
              strokeWidth={on ? 12 : 8}
              stroke={on ? 'var(--phase)' : 'var(--line-strong)'}
              strokeDasharray={'internal' in p ? '2 6' : undefined}
            />
            <path
              d={chevron(i)}
              fill="none"
              stroke={on ? 'var(--phase)' : 'var(--line-strong)'}
              strokeWidth="2.5"
            />
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className={
                on ? 'fill-ink font-mono text-small font-semibold' : 'fill-muted font-mono text-label'
              }
            >
              {shortName(p.name)}
            </text>
          </g>
        );
      })}
      <g data-needle opacity={active < 0 ? 0 : 1}>
        <line x1="0" y1="-34" x2="0" y2={-(R - 16)} stroke="var(--accent)" strokeWidth="3" />
        <circle cy={-(R - 16)} r="4" fill="var(--accent)" />
      </g>
      <text y="-2" textAnchor="middle" className="fill-ink font-mono text-h3 font-semibold">
        {active < 0 ? '—' : iter}
      </text>
      <text y="20" textAnchor="middle" className="fill-muted font-mono text-label">
        {active < 0 ? phaseRing.centerMain : phaseRing.centerIteration}
      </text>
    </svg>
  );
}

export function NodeBoard({ s, hl, hlTone }: Props) {
  const { panels, phaseRing, phases } = useUi();
  const scope = useRef<HTMLDivElement>(null);
  const rotation = useRef(0);
  const active = phases.findIndex((p) => p.id === s.phase);

  // Needle always turns clockwise to the active phase; the phase flashes once when it becomes active.
  useGSAP(
    () => {
      if (active < 0) return;
      const target = midAngle(active) + 90;
      rotation.current += (((target - rotation.current) % 360) + 360) % 360;
      const instant = prefersReducedMotion();
      gsap.to('[data-needle]', {
        rotation: rotation.current,
        svgOrigin: '0 0',
        duration: instant ? 0 : duration.base,
        ease: ease.out,
      });
      if (!instant)
        gsap.fromTo(
          '[data-pulse]',
          { opacity: 0.45 },
          { opacity: 0, duration: duration.slow, ease: ease.out },
        );
    },
    { scope, dependencies: [s.phase, s.iter] },
  );

  const m = panels.nodeMicrotasks;
  return (
    <div ref={scope} className="grid gap-px bg-line">
      <Panel
        num="05"
        title={panels.nodeMain.title}
        subtitle={panels.nodeMain.subtitle}
        active={s.phase === 'main'}
        hlTone="phase"
      />

      <Panel
        num="06"
        title={phaseRing.aria}
        meta={s.phase === 'main' || s.phase === null ? phaseRing.centerMain : phaseRing.iteration(s.iter)}
        active={phases.some((p) => p.id === hl)}
        hlTone={hlTone}
        className="@container"
      >
        <div className="flex flex-col items-center gap-4 @2xl:flex-row @2xl:items-start">
          <div className="hidden w-full max-w-80 @sm:block">
            <PhaseRing active={active} iter={s.iter} />
          </div>
          <ol aria-label={phaseRing.aria} className="grid w-full min-w-0 gap-px bg-line">
            {phases.map((p, i) => {
              const on = i === active;
              const items = 'internal' in p ? null : s.q[p.id as PhaseName];
              return (
                <li
                  key={p.id}
                  aria-current={on ? 'step' : undefined}
                  data-on={on}
                  style={toneVar('phase')}
                  className="relative bg-surface px-3 py-2 data-[on=true]:tint data-[on=true]:shadow-[inset_3px_0_0_var(--c)]"
                >
                  {on && (
                    <span
                      data-pulse
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-phase opacity-0"
                    />
                  )}
                  <div className="relative flex items-baseline justify-between gap-2">
                    <span className="flex items-baseline gap-2">
                      <span className="font-mono text-label text-muted">{num(i + 1)}</span>
                      <span
                        className={`text-small font-semibold ${'internal' in p ? 'text-muted' : 'text-ink'}`}
                      >
                        {p.name}
                      </span>
                    </span>
                    {items && <span className="font-mono text-label text-muted">{items.length}</span>}
                  </div>
                  <p className="relative mb-1 text-small text-muted">{p.desc}</p>
                  {items && items.length > 0 && (
                    <div className="relative">
                      <ChipList items={items} region={p.id} tone="macro" label={p.name} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </Panel>

      <Panel
        num="07"
        title={m.title}
        subtitle={m.subtitle}
        active={hl === 'nextTick' || hl === 'promise'}
        hlTone={hlTone}
        className="@container"
      >
        <div className="grid gap-4 @xl:grid-cols-2">
          <div>
            <h3 className="mb-2 font-mono text-label text-tick">{m.nextTick}</h3>
            <ChipList items={s.nextTick} region="nextTick" tone="tick" label={m.nextTick} />
          </div>
          <div>
            <h3 className="mb-2 font-mono text-label text-micro">{m.promise}</h3>
            <ChipList items={s.promise} region="promise" tone="micro" label={m.promise} />
          </div>
        </div>
      </Panel>
      <ThreadPool s={s} active={hl === 'pool'} hlTone={hlTone} />
    </div>
  );
}
