import { motion } from 'framer-motion';
import { AlertOctagon, CalendarCheck, Flame, Radar, Shield, Wrench } from 'lucide-react';
import { useState } from 'react';
import type { SkillDesert } from '../types/economy';

interface SkillDesertRadarViewProps {
  deserts: readonly SkillDesert[];
  onScheduleWorkshop: (subject: string) => void;
  reducedMotion: boolean;
}

export function SkillDesertRadarView({
  deserts,
  onScheduleWorkshop,
  reducedMotion,
}: SkillDesertRadarViewProps) {
  const [selectedSubject, setSelectedSubject] = useState<string | null>(
    deserts[0]?.subject ?? null,
  );
  const [celebratingSubject, setCelebratingSubject] = useState<string | null>(null);

  const handleDeploy = (subject: string) => {
    setSelectedSubject(subject);
    setCelebratingSubject(subject);
    onScheduleWorkshop(subject);
    window.setTimeout(() => setCelebratingSubject(null), 1600);
  };

  return (
    <section aria-label="HOD Macro Campus Skill-Desert Radar" className="space-y-5">
      <div className="gc-card rounded-2xl border p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Radar className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              HOD & Technical Club Skill-Desert Deficit Radar
            </h2>
            <p className="gc-muted text-xs">
              Tactical polar scope surfacing mass subject bottlenecks BEFORE exam results drop. Aggregate counts only (zero individual names).
            </p>
          </div>
          <span className="gc-badge inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold">
            <Shield className="h-4 w-4" aria-hidden="true" />
            Aggregate-Only Privacy Mode
          </span>
        </div>
      </div>

      {/* Tactical Polar Radar Scope + Selected Blip Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="gc-card flex flex-col items-center justify-center rounded-2xl border p-5 lg:col-span-5">
          <h3 className="mb-2 text-sm font-bold">Tactical Polar Radar Scope</h3>
          <svg
            viewBox="0 0 360 360"
            className="w-full max-w-[340px] rounded-full border border-cyan-500/30 bg-slate-950"
            role="img"
            aria-label="Polar skill desert radar scope showing critical, high, and moderate subject blips"
          >
            <defs>
              <radialGradient id="radar-sweep-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
              </radialGradient>
            </defs>

            {/* Concentric Severity Rings */}
            <circle cx="180" cy="180" r="150" fill="none" stroke="#1e293b" strokeWidth="1.5" />
            <circle cx="180" cy="180" r="102" fill="none" stroke="#334155" strokeDasharray="4 4" strokeWidth="1.2" />
            <circle cx="180" cy="180" r="54" fill="rgba(244,63,94,0.08)" stroke="#f43f5e" strokeOpacity="0.45" strokeWidth="1.2" />

            {/* Crosshairs */}
            <line x1="180" y1="20" x2="180" y2="340" stroke="#1e293b" strokeWidth="1" />
            <line x1="20" y1="180" x2="340" y2="180" stroke="#1e293b" strokeWidth="1" />

            {/* Ring Labels */}
            <text x="180" y="134" textAnchor="middle" className="fill-rose-400 text-[8.5px] font-bold">
              CRITICAL
            </text>
            <text x="180" y="86" textAnchor="middle" className="fill-amber-400 text-[8.5px] font-bold">
              HIGH
            </text>
            <text x="180" y="38" textAnchor="middle" className="fill-sky-400 text-[8.5px] font-bold">
              MODERATE
            </text>

            {/* Rotating Radar Sweep Wedge */}
            {!reducedMotion && (
              <g className="gc-radar-sweep">
                <path
                  d="M 180 180 L 180 30 A 150 150 0 0 1 286 74 Z"
                  fill="url(#radar-sweep-grad)"
                />
              </g>
            )}

            {/* Subject Blips */}
            {deserts.map((desert, idx) => {
              const angle = (idx / Math.max(1, deserts.length)) * Math.PI * 2 - Math.PI / 3;
              const ringR = desert.resolvedByWorkshop
                ? 135
                : desert.severity === 'CRITICAL'
                  ? 38
                  : desert.severity === 'HIGH'
                    ? 84
                    : 128;
              const bx = Math.round(180 + ringR * Math.cos(angle));
              const by = Math.round(180 + ringR * Math.sin(angle));
              const blipR = Math.min(14, 6 + desert.unmatchedLearners * 1.4);
              const color = desert.resolvedByWorkshop
                ? '#10b981'
                : desert.severity === 'CRITICAL'
                  ? '#f43f5e'
                  : desert.severity === 'HIGH'
                    ? '#f59e0b'
                    : '#38bdf8';
              const isSelected = selectedSubject === desert.subject;
              const isCelebrating = celebratingSubject === desert.subject;

              return (
                <g
                  key={desert.subject}
                  transform={`translate(${bx}, ${by})`}
                  tabIndex={0}
                  role="button"
                  aria-label={`Select ${desert.subject} (${desert.severity}, DSI ${desert.dsi})`}
                  onClick={() => setSelectedSubject(desert.subject)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSubject(desert.subject);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {isCelebrating && !reducedMotion && (
                    <motion.circle
                      r={blipR}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="3"
                      initial={{ r: blipR, opacity: 1 }}
                      animate={{ r: blipR + 24, opacity: 0 }}
                      transition={{ duration: 0.9 }}
                    />
                  )}
                  {isSelected && (
                    <circle
                      r={blipR + 5}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle r={blipR} fill={color} fillOpacity="0.88" stroke="#f8fafc" strokeWidth="1.5" />
                  <text
                    y={blipR + 11}
                    textAnchor="middle"
                    className="fill-slate-200 text-[8.5px] font-bold"
                  >
                    {desert.subject.slice(0, 14)}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="gc-muted mt-3 text-center text-xs">
            Click any radar blip to highlight its Intervention Card
          </p>
        </div>

        {/* Intervention Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-7">
          {deserts.map((desert) => {
            const barPct = Math.min(100, Math.round((desert.dsi / 10) * 100));
            const isSelected = selectedSubject === desert.subject;
            const severityStyle = desert.resolvedByWorkshop
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
              : desert.severity === 'CRITICAL'
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-300'
                : desert.severity === 'HIGH'
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                  : 'border-sky-400/50 bg-sky-500/15 text-sky-300';

            return (
              <motion.article
                key={desert.subject}
                layout
                className={`gc-card flex flex-col justify-between rounded-2xl border p-4 transition ${
                  isSelected ? 'ring-2 ring-cyan-400' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold">{desert.subject}</h3>
                      <p className="gc-muted mt-0.5 text-xs">
                        Exam in <strong>{desert.minDaysUntilExam}d</strong> •{' '}
                        <strong>{desert.unmatchedLearners}</strong> waiting •{' '}
                        <strong>{desert.activeTutors}</strong> tutors
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${severityStyle}`}
                    >
                      {desert.resolvedByWorkshop ? (
                        <>
                          <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          ACTIVE
                        </>
                      ) : desert.severity === 'CRITICAL' ? (
                        <>
                          <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                          CRITICAL • {desert.dsi}
                        </>
                      ) : (
                        <>
                          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                          {desert.severity} • {desert.dsi}
                        </>
                      )}
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>Deficit Severity Index (DSI)</span>
                      <span className="font-mono">{desert.dsi} / 10+</span>
                    </div>
                    <div
                      className="mt-1 h-3 w-full overflow-hidden rounded-full border border-slate-700/40 bg-slate-800/60"
                      role="progressbar"
                      aria-valuenow={desert.dsi}
                      aria-valuemin={0}
                      aria-valuemax={10}
                      aria-label={`${desert.subject} deficit severity ${desert.dsi}`}
                    >
                      <div
                        className={`h-full transition-all ${
                          desert.resolvedByWorkshop
                            ? 'bg-emerald-500'
                            : desert.severity === 'CRITICAL'
                              ? 'bg-rose-500'
                              : desert.severity === 'HIGH'
                                ? 'bg-amber-500'
                                : 'bg-sky-500'
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>

                  <p className="gc-subpanel mt-3 rounded-xl border p-2.5 text-xs">
                    {desert.recommendation}
                  </p>
                </div>

                <div className="mt-3 pt-1">
                  <button
                    type="button"
                    disabled={desert.resolvedByWorkshop}
                    onClick={() => handleDeploy(desert.subject)}
                    className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      desert.resolvedByWorkshop
                        ? 'cursor-not-allowed border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white hover:opacity-95'
                    }`}
                  >
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                    {desert.resolvedByWorkshop
                      ? 'Bridge Workshop Deployed'
                      : `Deploy Bridge Workshop (+₹${desert.estimatedCohortValueINR.toLocaleString('en-IN')})`}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
