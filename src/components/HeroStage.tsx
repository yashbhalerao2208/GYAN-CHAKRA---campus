import { motion } from 'framer-motion';
import { ArrowDownRight, Flame, Sparkles } from 'lucide-react';
import { useState } from 'react';

interface HeroStageProps {
  matchedCount: number;
  totalStudents: number;
  feesSavedInr: number;
  reducedMotion: boolean;
  onJumpToClearing: () => void;
  onTriggerExamCrunch: () => void;
}

const SHARP_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HeroStage({
  matchedCount,
  totalStudents,
  feesSavedInr,
  reducedMotion,
  onJumpToClearing,
  onTriggerExamCrunch,
}: HeroStageProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const tickAngles = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <section
      aria-label="GyaanChakra hero overview"
      onMouseMove={(e) => {
        if (reducedMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 14;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 14;
        setTilt({ x: nx, y: ny });
      }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="gc-card relative overflow-hidden rounded-3xl border p-6 sm:p-8"
    >
      {/* Crisp HUD Corner Reticles */}
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l-2 border-t-2 border-sky-400/50" />
      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 h-3 w-3 border-r-2 border-t-2 border-sky-400/50" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b-2 border-l-2 border-indigo-400/50" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b-2 border-r-2 border-indigo-400/50" />

      {/* Precision architectural coordinate grid */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
      >
        <defs>
          <pattern id="hero-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-grid)" />
      </svg>

      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Sharp Masked Editorial Choreography */}
        <div className="space-y-4 lg:col-span-7">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.38, ease: SHARP_EASE }}
          >
            <span className="gc-badge inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-bold tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              SELF-BALANCING CAMPUS CLEARINGHOUSE • NMIET
            </span>
          </motion.div>

          <h2 className="text-2xl font-bold leading-[1.12] tracking-tight sm:text-4xl">
            <span className="block overflow-hidden">
              <motion.span
                className="block"
                initial={reducedMotion ? false : { clipPath: 'inset(100% 0% 0% 0%)', y: 18 }}
                animate={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0 }}
                transition={{ duration: 0.48, delay: 0.05, ease: SHARP_EASE }}
              >
                Turn Peer Knowledge Into a
              </motion.span>
            </span>
            <span className="block overflow-hidden">
              <motion.span
                className="block bg-gradient-to-r from-sky-400 via-indigo-400 to-teal-300 bg-clip-text text-transparent"
                initial={reducedMotion ? false : { clipPath: 'inset(100% 0% 0% 0%)', y: 20 }}
                animate={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0 }}
                transition={{ duration: 0.52, delay: 0.14, ease: SHARP_EASE }}
              >
                Self-Balancing Campus Economy.
              </motion.span>
            </span>
          </h2>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.22, ease: SHARP_EASE }}
            className="gc-muted max-w-xl text-sm leading-relaxed sm:text-base"
          >
            Multi-hop skill clearing solves double-coincidence failure, Accessibility Bridge micro-tasks unlock First-Year cohorts, and a hash-chained double-entry ledger protects every study hour.
          </motion.p>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.28, ease: SHARP_EASE }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <motion.button
              whileHover={{ scale: 1.025 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 520, damping: 28 }}
              type="button"
              onClick={onJumpToClearing}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20"
            >
              Launch Live Clearing
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.025 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 520, damping: 28 }}
              type="button"
              onClick={onTriggerExamCrunch}
              className="gc-subpanel inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold hover:border-sky-400/60"
            >
              <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Run Exam Crunch Demo
            </motion.button>

            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {matchedCount}/{totalStudents} matched • ₹{feesSavedInr.toLocaleString('en-IN')} saved
            </span>
          </motion.div>
        </div>

        {/* Right: Multi-Axis Kinetic Vector Chakra Emblem */}
        <div className="flex justify-center lg:col-span-5">
          <motion.div
            animate={
              reducedMotion
                ? { x: 0, y: 0 }
                : { x: tilt.x, y: tilt.y }
            }
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="relative flex h-60 w-60 items-center justify-center sm:h-72 sm:w-72"
          >
            <svg
              viewBox="0 0 260 260"
              className="h-full w-full"
              role="img"
              aria-label="Animated GyaanChakra vector clearing diagram"
            >
              <defs>
                <radialGradient id="chakra-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
                  <stop offset="60%" stopColor="#6366f1" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
              </defs>

              <circle cx="130" cy="130" r="118" fill="url(#chakra-glow)" />

              {/* Outer Calibrated Compass Ring */}
              <g
                className={reducedMotion ? '' : 'gc-slow-spin'}
                style={{ transformOrigin: '130px 130px' }}
              >
                <circle
                  cx="130"
                  cy="130"
                  r="104"
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity="0.3"
                  strokeDasharray="4 6"
                  strokeWidth="1.2"
                />
                {tickAngles.map((deg) => (
                  <line
                    key={deg}
                    x1="130"
                    y1="21"
                    x2="130"
                    y2="29"
                    stroke="#38bdf8"
                    strokeOpacity="0.6"
                    strokeWidth="1.4"
                    transform={`rotate(${deg} 130 130)`}
                  />
                ))}
              </g>

              {/* Animated Vector Arc Draw */}
              <motion.circle
                cx="130"
                cy="130"
                r="78"
                fill="none"
                stroke="#818cf8"
                strokeOpacity="0.6"
                strokeWidth="1.8"
                initial={reducedMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: SHARP_EASE }}
              />

              {/* 3-Way Knowledge Exchange Vector Loop */}
              <motion.polygon
                points="130,44 205,174 55,174"
                fill="none"
                stroke="#2dd4bf"
                strokeOpacity="0.8"
                strokeWidth="2"
                strokeDasharray="7 4"
                className={reducedMotion ? '' : 'gc-flow-chord'}
                initial={reducedMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.75, delay: 0.15, ease: SHARP_EASE }}
              />

              {/* Fast Light Packets along Exchange Vectors */}
              {!reducedMotion && (
                <>
                  <circle r="4" fill="#ffffff">
                    <animateMotion
                      dur="3.4s"
                      repeatCount="indefinite"
                      path="M 130 44 L 205 174 L 55 174 Z"
                    />
                  </circle>
                  <circle r="3" fill="#38bdf8">
                    <animateMotion
                      dur="3.4s"
                      begin="1.7s"
                      repeatCount="indefinite"
                      path="M 130 44 L 205 174 L 55 174 Z"
                    />
                  </circle>
                </>
              )}

              {/* Pulsing Node Beacons */}
              {!reducedMotion && (
                <>
                  <circle cx="130" cy="44" r="8" fill="none" stroke="#38bdf8" strokeWidth="1.4" className="gc-shockwave" />
                  <circle cx="205" cy="174" r="8" fill="none" stroke="#2dd4bf" strokeWidth="1.4" className="gc-shockwave" />
                  <circle cx="55" cy="174" r="8" fill="none" stroke="#a78bfa" strokeWidth="1.4" className="gc-shockwave" />
                </>
              )}

              {/* Orbital Nodes + Crisp Vector Callout Pills */}
              <circle cx="130" cy="44" r="8.5" fill="#0b1120" stroke="#38bdf8" strokeWidth="2.5" />
              <circle cx="205" cy="174" r="8.5" fill="#0b1120" stroke="#2dd4bf" strokeWidth="2.5" />
              <circle cx="55" cy="174" r="8.5" fill="#0b1120" stroke="#a78bfa" strokeWidth="2.5" />

              <rect x="98" y="13" width="64" height="16" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
              <text x="130" y="24" textAnchor="middle" className="fill-sky-300 font-mono text-[8.5px] font-bold">
                C1 • 3-HOP
              </text>

              <rect x="174" y="187" width="62" height="16" rx="4" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1" />
              <text x="205" y="198" textAnchor="middle" className="fill-teal-300 font-mono text-[8.5px] font-bold">
                C2 • 2-HOP
              </text>

              <rect x="24" y="187" width="62" height="16" rx="4" fill="#0f172a" stroke="#a78bfa" strokeWidth="1" />
              <text x="55" y="198" textAnchor="middle" className="fill-indigo-300 font-mono text-[8.5px] font-bold">
                FY • CHAIN
              </text>

              {/* Central Core Badge */}
              <circle cx="130" cy="130" r="29" fill="#0b1120" stroke="#38bdf8" strokeWidth="2" />
              <text x="130" y="126" textAnchor="middle" className="fill-sky-300 font-mono text-[9.5px] font-bold">
                ZERO-COST
              </text>
              <text x="130" y="140" textAnchor="middle" className="fill-white text-[10px] font-bold">
                CLEARING
              </text>

              {/* Animated Equalizer Telemetry Bars */}
              {[0, 1, 2, 3, 4].map((bar) => (
                <motion.rect
                  key={bar}
                  x={104 + bar * 12}
                  y={216}
                  width="6"
                  rx="2"
                  fill="#38bdf8"
                  fillOpacity="0.8"
                  animate={
                    reducedMotion
                      ? { height: 10, y: 216 }
                      : { height: [5, 18 - (bar % 2) * 5, 7], y: [222, 209 + (bar % 2) * 5, 220] }
                  }
                  transition={{
                    duration: 1.05 + bar * 0.12,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </svg>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
