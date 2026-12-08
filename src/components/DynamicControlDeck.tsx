import { motion } from 'framer-motion';
import { Activity, Filter, Pause, Play, Sparkles, Zap } from 'lucide-react';
import type { PolicyWeights } from '../types/economy';

interface DynamicControlDeckProps {
  isPulseRunning: boolean;
  onTogglePulse: () => void;
  onStepTick: () => void;
  activeSubjectFilter: string;
  onSelectSubjectFilter: (subject: string) => void;
  onApplyPreset: (presetName: string, weights: PolicyWeights) => void;
  liveTickCount: number;
}

const SUBJECT_CHIPS = [
  'ALL',
  'Python',
  'Basic Electrical',
  'Engineering Mechanics',
  'Data Structures',
  'Discrete Math',
  'Engineering Graphics (CAD)',
  'DBMS',
];

const POLICY_PRESETS: Array<{
  id: string;
  label: string;
  weights: PolicyWeights;
}> = [
  {
    id: 'balanced',
    label: 'Balanced (40/30/20/10)',
    weights: { urgency: 40, slotOverlap: 30, accessibility: 20, reliability: 10 },
  },
  {
    id: 'exam',
    label: 'Exam Sprint (75% Urgency)',
    weights: { urgency: 75, slotOverlap: 10, accessibility: 10, reliability: 5 },
  },
  {
    id: 'inclusion',
    label: 'Accessibility-First (65% Access)',
    weights: { urgency: 15, slotOverlap: 10, accessibility: 65, reliability: 10 },
  },
];

export function DynamicControlDeck({
  isPulseRunning,
  onTogglePulse,
  onStepTick,
  activeSubjectFilter,
  onSelectSubjectFilter,
  onApplyPreset,
  liveTickCount,
}: DynamicControlDeckProps) {
  return (
    <section
      aria-label="Dynamic campus command deck"
      className="gc-card rounded-2xl border p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-bold ${
              isPulseRunning
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-600/60 bg-slate-800/60 text-slate-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isPulseRunning ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'
              }`}
            />
            {isPulseRunning ? `LIVE STREAM • TICK #${liveTickCount}` : `STREAM PAUSED • TICK #${liveTickCount}`}
          </span>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onTogglePulse}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              isPulseRunning
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-indigo-600 text-white hover:bg-indigo-500'
            }`}
          >
            {isPulseRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPulseRunning ? 'Pause Auto-Stream' : 'Resume Auto-Stream'}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={onStepTick}
            className="gc-subpanel inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:border-sky-400/60"
          >
            <Activity className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            Inject Live Campus Event
          </motion.button>
        </div>

        {/* 1-Click Policy Engine Mode Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="gc-muted mr-1 inline-flex items-center gap-1 text-[11px] font-semibold">
            <Zap className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Solver Mode:
          </span>
          {POLICY_PRESETS.map((preset) => (
            <motion.button
              key={preset.id}
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => onApplyPreset(preset.label, preset.weights)}
              className="gc-subpanel rounded-lg border px-2.5 py-1 text-[11px] font-semibold hover:border-sky-400/60"
            >
              {preset.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Live Subject Spotlight Filter Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-700/30 pt-3">
        <span className="gc-muted mr-1 inline-flex items-center gap-1 text-[11px] font-semibold">
          <Filter className="h-3 w-3 text-sky-400" aria-hidden="true" />
          Filter Matches & Cards:
        </span>
        {SUBJECT_CHIPS.map((sub) => {
          const active = activeSubjectFilter === sub;
          return (
            <button
              key={sub}
              type="button"
              onClick={() => onSelectSubjectFilter(sub)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'bg-sky-500 text-slate-950'
                  : 'gc-subpanel border hover:border-sky-400/50'
              }`}
            >
              {active && <Sparkles className="h-3 w-3" aria-hidden="true" />}
              {sub === 'ALL' ? 'All Subjects' : sub}
            </button>
          );
        })}
      </div>
    </section>
  );
}
