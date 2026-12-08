import { motion, useSpring } from 'framer-motion';
import {
  BadgeIndianRupee,
  Building2,
  Gauge,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { EquityMetrics } from '../types/economy';

interface ImpactBannerProps {
  metrics: EquityMetrics;
  totalStudents: number;
  clearingWeight: number;
  solverMs: number;
  ledgerHealthy: boolean;
}

function RollingNumber({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const spring = useSpring(value, { stiffness: 110, damping: 20 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
    const unsub = spring.on('change', (latest) => {
      setDisplay(latest);
    });
    return () => unsub();
  }, [value, spring]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-IN');

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

function RadialProgressRing({
  pct,
  strokeColor,
  label,
}: {
  pct: number;
  strokeColor: string;
  label: string;
}) {
  const r = 16;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circ - (clamped / 100) * circ;

  return (
    <svg
      width="42"
      height="42"
      viewBox="0 0 42 42"
      className="shrink-0"
      role="img"
      aria-label={`${label}: ${clamped}%`}
    >
      <circle
        cx="21"
        cy="21"
        r={r}
        fill="none"
        stroke="rgba(148,163,184,0.22)"
        strokeWidth="4"
      />
      <motion.circle
        cx="21"
        cy="21"
        r={r}
        fill="none"
        stroke={strokeColor}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        transform="rotate(-90 21 21)"
      />
      <text
        x="21"
        y="24.5"
        textAnchor="middle"
        className="fill-current text-[9.5px] font-bold"
      >
        {clamped}%
      </text>
    </svg>
  );
}

export function ImpactBanner({
  metrics,
  totalStudents,
  clearingWeight,
  solverMs,
  ledgerHealthy,
}: ImpactBannerProps) {
  const [projectedCampusSize, setProjectedCampusSize] = useState(1500);

  const matchRate = Math.max(0.25, metrics.matchedParticipationRatePct / 100);
  const annualSessionsPerMatched = 12;
  const projectedMatchedStudents = Math.round(projectedCampusSize * matchRate);
  const projectedMentoringHours = projectedMatchedStudents * annualSessionsPerMatched;
  const projectedAnnualInr = projectedMentoringHours * 500;
  const projectedLakhs = (projectedAnnualInr / 100_000).toFixed(1);
  const projectedFySupported = Math.round(
    projectedCampusSize * 0.25 * Math.max(0.3, metrics.fyInclusionRatePct / 100),
  );

  return (
    <section aria-label="Campus impact telemetry and scale projector" className="space-y-3.5">
      {/* 6 Animated KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <div className="gc-card flex items-center justify-between gap-2 rounded-2xl border p-3.5">
          <div>
            <p className="gc-muted flex items-center gap-1 text-[11px] font-semibold">
              <Users className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Matched
            </p>
            <p className="mt-1 text-xl font-bold">
              <RollingNumber value={metrics.matchedStudentsCount} />
              <span className="gc-muted text-xs font-medium"> / {totalStudents}</span>
            </p>
          </div>
          <RadialProgressRing
            pct={metrics.matchedParticipationRatePct}
            strokeColor="#38bdf8"
            label="Matched participation"
          />
        </div>

        <div className="gc-card flex items-center justify-between gap-2 rounded-2xl border p-3.5">
          <div>
            <p className="gc-muted flex items-center gap-1.5 text-[11px] font-semibold">
              <BadgeIndianRupee className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Fees Saved (Est.)
            </p>
            <p className="mt-1.5 text-xl font-bold text-emerald-400">
              <RollingNumber value={metrics.estimatedCoachingSavedInr} prefix="₹" />
            </p>
          </div>
          <svg viewBox="0 0 36 28" className="h-7 w-9 shrink-0" aria-hidden="true">
            {[10, 16, 13, 24].map((h, i) => (
              <motion.rect
                key={i}
                x={2 + i * 9}
                y={28 - h}
                width="5"
                rx="2"
                fill="#34d399"
                fillOpacity="0.75"
                initial={{ height: 4, y: 24 }}
                animate={{ height: h, y: 28 - h }}
                transition={{ duration: 0.6, delay: i * 0.08 }}
              />
            ))}
          </svg>
        </div>

        <div className="gc-card flex items-center justify-between gap-2 rounded-2xl border p-3.5">
          <div>
            <p className="gc-muted flex items-center gap-1 text-[11px] font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              FY Inclusion
            </p>
            <p className="mt-1 text-xl font-bold text-teal-400">
              <RollingNumber value={metrics.fyInclusionRatePct} suffix="%" />
            </p>
          </div>
          <RadialProgressRing
            pct={metrics.fyInclusionRatePct}
            strokeColor="#2dd4bf"
            label="First-Year inclusion"
          />
        </div>

        <div className="gc-card flex items-center justify-between gap-2 rounded-2xl border p-3.5">
          <div>
            <p className="gc-muted flex items-center gap-1.5 text-[11px] font-semibold">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              Clearing Weight
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold text-indigo-400">
              <RollingNumber value={clearingWeight} />
            </p>
          </div>
          <svg viewBox="0 0 36 24" className="h-6 w-9 shrink-0" aria-hidden="true">
            <motion.path
              d="M 2 20 L 11 13 L 20 16 L 34 4"
              fill="none"
              stroke="#818cf8"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8 }}
            />
          </svg>
        </div>

        <div className="gc-card flex items-center justify-between gap-2 rounded-2xl border p-3.5">
          <div>
            <p className="gc-muted flex items-center gap-1.5 text-[11px] font-semibold">
              <Gauge className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Solver Speed
            </p>
            <p className="mt-1.5 font-mono text-xl font-bold">
              <RollingNumber value={solverMs} decimals={2} suffix=" ms" />
            </p>
          </div>
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
            <motion.circle
              cx="12"
              cy="12"
              r="8"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeDasharray="16 8"
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '12px 12px' }}
            />
          </svg>
        </div>

        <div className="gc-card rounded-2xl border p-3.5">
          <p className="gc-muted flex items-center gap-1.5 text-[11px] font-semibold">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Hash-Chain Ledger
          </p>
          <p
            className={`mt-1.5 text-base font-bold ${
              ledgerHealthy ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {ledgerHealthy ? 'VERIFIED 100%' : 'TAMPER ALERT'}
          </p>
        </div>
      </div>

      {/* Campus Impact Scale Projector */}
      <div className="gc-card rounded-2xl border p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Campus Impact Scale Projector (NMIET Simulation)
              </h2>
              <div className="flex gap-1.5">
                {[24, 500, 1500, 3000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setProjectedCampusSize(preset)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                      projectedCampusSize === preset
                        ? 'bg-sky-500 text-slate-950'
                        : 'gc-subpanel border hover:border-sky-400/50'
                    }`}
                  >
                    {preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-2 block text-xs">
              <span className="gc-muted">
                Campus Enrollment Scale:{' '}
                <strong className="font-mono text-sky-400">
                  {projectedCampusSize.toLocaleString('en-IN')} students
                </strong>{' '}
                (at live {metrics.matchedParticipationRatePct}% match rate)
              </span>
              <input
                type="range"
                min={24}
                max={3000}
                step={24}
                value={projectedCampusSize}
                onChange={(e) => setProjectedCampusSize(Number(e.target.value))}
                className="mt-1.5 h-2 w-full cursor-pointer accent-sky-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:w-[460px]">
            <div className="gc-subpanel rounded-xl border p-2.5 text-center">
              <span className="gc-muted block text-[10px] font-semibold">
                Annual Saved
              </span>
              <span className="mt-0.5 block font-mono text-base font-bold text-emerald-400">
                ₹{projectedLakhs}L
              </span>
            </div>
            <div className="gc-subpanel rounded-xl border p-2.5 text-center">
              <span className="gc-muted block text-[10px] font-semibold">
                Mentoring Hrs/Yr
              </span>
              <span className="mt-0.5 block font-mono text-base font-bold text-sky-400">
                {projectedMentoringHours.toLocaleString('en-IN')}h
              </span>
            </div>
            <div className="gc-subpanel rounded-xl border p-2.5 text-center">
              <span className="gc-muted block text-[10px] font-semibold">
                FY Unlocked
              </span>
              <span className="mt-0.5 block font-mono text-base font-bold text-teal-400">
                {projectedFySupported.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
