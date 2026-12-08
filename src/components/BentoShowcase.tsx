import { motion } from 'framer-motion';
import { ArrowUpRight, Network, Radar, ShieldCheck } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import type { ActiveViewId } from '../types/economy';

interface BentoShowcaseProps {
  fyInclusionPct: number;
  criticalDesertsCount: number;
  matchedCyclesCount: number;
  reducedMotion: boolean;
  onSelectView: (view: ActiveViewId) => void;
}

function SpotlightCard({
  children,
  onClick,
  reducedMotion,
  className = '',
}: {
  children: React.ReactNode;
  onClick: () => void;
  reducedMotion: boolean;
  className?: string;
}) {
  const [spot, setSpot] = useState({ x: 50, y: 50, rx: 0, ry: 0, active: false });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setSpot({
      x: px * 100,
      y: py * 100,
      rx: reducedMotion ? 0 : (0.5 - py) * 7,
      ry: reducedMotion ? 0 : (px - 0.5) * 7,
      active: true,
    });
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, rx: 0, ry: 0, active: false }))}
      animate={{
        rotateX: spot.rx,
        rotateY: spot.ry,
      }}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className={`gc-card group relative overflow-hidden rounded-2xl border p-5 text-left ${className}`}
      style={{
        transformPerspective: 900,
        backgroundImage: spot.active
          ? `radial-gradient(circle at ${spot.x}% ${spot.y}%, rgba(56,189,248,0.18), transparent 58%)`
          : undefined,
      }}
    >
      {/* Sharp HUD Corner Brackets snapping in on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l-2 border-t-2 border-sky-400 opacity-0 transition-all duration-150 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r-2 border-t-2 border-sky-400 opacity-0 transition-all duration-150 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b-2 border-l-2 border-indigo-400 opacity-0 transition-all duration-150 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b-2 border-r-2 border-indigo-400 opacity-0 transition-all duration-150 group-hover:opacity-100"
      />
      {children}
    </motion.button>
  );
}

export function BentoShowcase({
  fyInclusionPct,
  criticalDesertsCount,
  matchedCyclesCount,
  reducedMotion,
  onSelectView,
}: BentoShowcaseProps) {
  return (
    <section
      aria-label="Core clearinghouse architecture"
      className="grid grid-cols-1 gap-4 md:grid-cols-3"
    >
      {/* Bento 01: Multi-Hop Clearing Mini Motion Graphic */}
      <SpotlightCard reducedMotion={reducedMotion} onClick={() => onSelectView('clearinghouse')}>
        <div className="flex items-center justify-between">
          <span className="gc-badge inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold">
            01 • GRAPH ENGINE
          </span>
          <ArrowUpRight className="h-4 w-4 text-sky-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <Network className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Multi-Hop Clearing
            </h3>
            <p className="gc-muted mt-1 text-xs leading-relaxed">
              Vertex-disjoint 2–4 way rings ({matchedCyclesCount} active) + Altruistic Chains.
            </p>
          </div>

          <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
            <polygon
              points="32,10 54,48 10,48"
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              className={reducedMotion ? '' : 'gc-flow-chord'}
            />
            <circle cx="32" cy="10" r="4" fill="#38bdf8" />
            <circle cx="54" cy="48" r="4" fill="#2dd4bf" />
            <circle cx="10" cy="48" r="4" fill="#818cf8" />
            {!reducedMotion && (
              <circle r="2.8" fill="#ffffff">
                <animateMotion
                  dur="2.8s"
                  repeatCount="indefinite"
                  path="M 32 10 L 54 48 L 10 48 Z"
                />
              </circle>
            )}
          </svg>
        </div>
      </SpotlightCard>

      {/* Bento 02: Hash-Chained Escrow Mini Motion Graphic */}
      <SpotlightCard reducedMotion={reducedMotion} onClick={() => onSelectView('bridge_ledger')}>
        <div className="flex items-center justify-between">
          <span className="gc-badge inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold">
            02 • LEDGER & BRIDGE
          </span>
          <ArrowUpRight className="h-4 w-4 text-emerald-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Hash-Chained Escrow
            </h3>
            <p className="gc-muted mt-1 text-xs leading-relaxed">
              Zero-sum cyrb53 ledger, 4-rule fraud guard & {fyInclusionPct}% FY inclusion.
            </p>
          </div>

          <svg viewBox="0 0 68 48" className="h-12 w-16 shrink-0" aria-hidden="true">
            {[0, 1, 2].map((b) => (
              <motion.rect
                key={b}
                x={4 + b * 22}
                y={14}
                width="16"
                height="20"
                rx="4"
                fill="none"
                stroke="#34d399"
                strokeWidth="2"
                animate={
                  reducedMotion
                    ? { opacity: 0.8 }
                    : { opacity: [0.35, 1, 0.35], y: [14, 11, 14] }
                }
                transition={{
                  duration: 1.8,
                  delay: b * 0.35,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </svg>
        </div>
      </SpotlightCard>

      {/* Bento 03: HOD Skill-Desert Radar Mini Motion Graphic */}
      <SpotlightCard reducedMotion={reducedMotion} onClick={() => onSelectView('skill_radar')}>
        <div className="flex items-center justify-between">
          <span className="gc-badge inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold">
            03 • EARLY WARNING
          </span>
          <ArrowUpRight className="h-4 w-4 text-rose-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <Radar className="h-4 w-4 text-rose-400" aria-hidden="true" />
              HOD Skill-Desert Radar
            </h3>
            <p className="gc-muted mt-1 text-xs leading-relaxed">
              Polar deficit scope surfacing {criticalDesertsCount} critical pre-exam bottleneck(s).
            </p>
          </div>

          <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0" aria-hidden="true">
            <circle cx="32" cy="32" r="24" fill="none" stroke="#334155" strokeWidth="1.2" />
            <circle cx="32" cy="32" r="14" fill="none" stroke="#f43f5e" strokeOpacity="0.45" strokeWidth="1.2" />
            <motion.line
              x1="32"
              y1="32"
              x2="32"
              y2="8"
              stroke="#38bdf8"
              strokeWidth="2"
              animate={reducedMotion ? undefined : { rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '32px 32px' }}
            />
            <circle cx="24" cy="24" r="3.5" fill="#f43f5e" />
          </svg>
        </div>
      </SpotlightCard>
    </section>
  );
}
