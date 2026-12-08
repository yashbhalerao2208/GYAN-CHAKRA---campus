import { motion } from 'framer-motion';
import {
  Award,
  CalendarPlus,
  CheckCircle2,
  DoorOpen,
  Globe,
  Headphones,
  Landmark,
  UserX,
} from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { generateSessionICS } from '../engine/exportsAndMetrics';
import type { SessionMatchCardData } from '../types/economy';

interface SessionHandshakeCardProps {
  match: SessionMatchCardData;
  onSettleInLedger: (match: SessionMatchCardData) => void;
  onSimulateGhost?: (mentorId: string, cycleLabel: string) => void;
  onOpenSessionRoom: (match: SessionMatchCardData) => void;
}

export function SessionHandshakeCard({
  match,
  onSettleInLedger,
  onSimulateGhost,
  onOpenSessionRoom,
}: SessionHandshakeCardProps) {
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100,
      active: true,
    });
  };

  const handleDownloadIcs = () => {
    const icsContent = generateSessionICS(match);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gyaanchakra-${match.matchId}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      style={{
        backgroundImage: spot.active
          ? `radial-gradient(circle at ${spot.x}% ${spot.y}%, rgba(56,189,248,0.14), transparent 58%)`
          : undefined,
      }}
      className="gc-card flex flex-col justify-between rounded-2xl border p-4"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`gc-badge inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                match.isAltruistic
                  ? 'border-teal-300 bg-teal-50 text-teal-900'
                  : 'border-indigo-300 bg-indigo-50 text-indigo-900'
              }`}
            >
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              {match.isAltruistic ? `Altruistic Chain (${match.cycleLabel})` : `Cycle ${match.cycleLabel}`}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
              Weight {match.edge.weight}/100
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
              match.settledInLedger
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {match.settledInLedger ? 'Settled in Ledger' : 'Escrow Locked'}
          </span>
        </div>

        <h3 className="mt-2.5 text-base font-bold">{match.subject}</h3>
        <p className="mt-1 text-sm">
          <strong className="text-cyan-400">{match.mentorName}</strong> (Peer Mentor) →{' '}
          <strong>{match.learnerName}</strong> (Learner)
        </p>

        {/* Sensory & Bilingual Pact Badges */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
          <span className="gc-subpanel inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700">
            <Headphones className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
            {match.preferredMode}
          </span>
          <span className="gc-subpanel inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700">
            <Globe className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            {match.bilingualLanguages.join(' / ')}
          </span>
          <span className="gc-subpanel inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-medium text-slate-700">
            Slot: {match.slotLabel}
          </span>
        </div>

        {/* Edge-weight breakdown */}
        <div className="gc-subpanel mt-3 grid grid-cols-4 gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-2 text-center text-[11px]">
          <div>
            <span className="block text-slate-500">Urgency</span>
            <span className="font-mono font-bold text-slate-900">
              {Math.round(match.edge.breakdown.urgencyScore * 100)}%
            </span>
          </div>
          <div>
            <span className="block text-slate-500">Overlap</span>
            <span className="font-mono font-bold text-slate-900">
              {Math.round(match.edge.breakdown.overlapScore * 100)}%
            </span>
          </div>
          <div>
            <span className="block text-slate-500">Access</span>
            <span className="font-mono font-bold text-slate-900">
              {Math.round(match.edge.breakdown.accessibilityScore * 100)}%
            </span>
          </div>
          <div>
            <span className="block text-slate-500">Trust</span>
            <span className="font-mono font-bold text-slate-900">
              {Math.round(match.edge.breakdown.reliabilityScore * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-700/25 pt-3">
        <button
          type="button"
          onClick={() => onOpenSessionRoom(match)}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-3 py-2 text-xs font-bold text-white hover:opacity-95"
        >
          <DoorOpen className="h-4 w-4" aria-hidden="true" />
          Launch Session Room
        </button>

        <button
          type="button"
          onClick={() => onSettleInLedger(match)}
          disabled={match.settledInLedger}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
            match.settledInLedger
              ? 'cursor-not-allowed bg-emerald-500/20 text-emerald-300'
              : 'bg-emerald-600 text-white hover:bg-emerald-500'
          }`}
        >
          <Landmark className="h-4 w-4" aria-hidden="true" />
          {match.settledInLedger ? 'Settled' : 'Settle'}
        </button>

        <button
          type="button"
          onClick={handleDownloadIcs}
          className="gc-subpanel inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold hover:opacity-90"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          .ics
        </button>

        {!match.isAltruistic && !match.settledInLedger && onSimulateGhost && (
          <button
            type="button"
            onClick={() => onSimulateGhost(match.mentorId, match.cycleLabel)}
            title={`Simulate ${match.mentorName} dropping out`}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/25"
          >
            <UserX className="h-4 w-4" aria-hidden="true" />
            Ghost
          </button>
        )}
      </div>
    </motion.article>
  );
}
