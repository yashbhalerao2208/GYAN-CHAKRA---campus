import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarPlus,
  CheckCircle2,
  CheckSquare,
  Globe,
  Landmark,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { generateSessionICS } from '../engine/exportsAndMetrics';
import type { SessionMatchCardData } from '../types/economy';

interface PeerSessionRoomModalProps {
  match: SessionMatchCardData | null;
  onClose: () => void;
  onSettleInLedger: (match: SessionMatchCardData) => void;
}

const BILINGUAL_GLOSSARY: Record<
  string,
  Array<{ en: string; mrHi: string }>
> = {
  'Basic Electrical': [
    { en: 'Kirchhoff Voltage Law (KVL)', mrHi: 'बंद लूपमधील सर्व व्होल्टेजची बेरीज शून्य (कुल वोल्टेज = 0)' },
    { en: 'Thevenin Equivalent', mrHi: 'संपूर्ण सर्किटचा एकच व्होल्टेज स्रोत व रेझिस्टर समतुल्य' },
    { en: 'Phasor Diagram', mrHi: 'AC तरंगांचा कोन व परिमाण दर्शवणारी आकृती' },
  ],
  Python: [
    { en: 'List Comprehension', mrHi: 'एका ओळीत नवीन यादी तयार करण्याची सोपी पद्धत' },
    { en: 'Dictionary (Hash Map)', mrHi: 'Key-Value जोडीमध्ये डेटा साठवणूक (तेज खोज)' },
    { en: 'Recursion Base Case', mrHi: 'फंक्शन स्वतःला थांबवण्याची अंतिम अट' },
  ],
  'Data Structures': [
    { en: 'Binary Search Tree', mrHi: 'डावीकडे लहान व उजवीकडे मोठे घटक असलेले झाड' },
    { en: 'Stack (LIFO)', mrHi: 'शेवटी आलेला घटक सर्वप्रथम बाहेर (Last In First Out)' },
    { en: 'Time Complexity O(log n)', mrHi: 'प्रत्येक पायरीवर शोध निम्मा होत जाणे' },
  ],
  'Engineering Mechanics': [
    { en: 'Free Body Diagram (FBD)', mrHi: 'वस्तूवरील सर्व बाह्य बलांची स्वतंत्र आकृती' },
    { en: 'Moment of Force (Torque)', mrHi: 'बलामुळे वस्तू फिरण्याची प्रवृत्ती (बल × अंतर)' },
    { en: 'Static Equilibrium', mrHi: 'सर्व बल व मोमेंट्सची बेरीज शून्य (स्थिर अवस्था)' },
  ],
  'Discrete Math': [
    { en: 'Pigeonhole Principle', mrHi: 'कमी कप्प्यांमध्ये जास्त वस्तू ठेवल्यास किमान एकात दोन येतात' },
    { en: 'Bijective Function', mrHi: 'एक-ते-एक आणि पूर्ण मॅपिंग (One-to-One & Onto)' },
    { en: 'Graph Isomorphism', mrHi: 'दोन आलेखांची रचना हुबेहूब सारखी असणे' },
  ],
};

const DEFAULT_TERMS = [
  { en: 'Core Concept Intuition', mrHi: 'संकल्पनेचा मूळ गाभा सोप्या भाषेत समजावून सांगणे' },
  { en: 'Solved Exam Example', mrHi: 'मागील परीक्षेतील प्रश्न पायरी-पायरीने सोडवणे' },
  { en: 'Quick Recap Flashcard', mrHi: 'महत्त्वाच्या सूत्रांची उजळणी यादी (Quick Revision)' },
];

export function PeerSessionRoomModal({
  match,
  onClose,
  onSettleInLedger,
}: PeerSessionRoomModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [agendaChecked, setAgendaChecked] = useState<boolean[]>([
    true,
    false,
    false,
    false,
  ]);
  const [activeTab, setActiveTab] = useState<'agenda' | 'glossary'>('agenda');
  const [helperConfirmed, setHelperConfirmed] = useState(false);
  const [learnerConfirmed, setLearnerConfirmed] = useState(false);

  useEffect(() => {
    setSecondsLeft(25 * 60);
    setTimerRunning(false);
    setHelperConfirmed(false);
    setLearnerConfirmed(false);
  }, [match?.matchId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match, onClose]);

  if (!match) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const glossary = BILINGUAL_GLOSSARY[match.subject] ?? DEFAULT_TERMS;

  const agendaItems = [
    `Verify ${match.preferredMode} sensory & accessibility setup`,
    `Walk through core concepts of ${match.subject} (12 mins)`,
    `Solve 2 university-style practice problems together (10 mins)`,
    `Dual sign-off & settle credit in Hash-Chained Ledger`,
  ];

  const handleDownloadIcs = () => {
    const ics = generateSessionICS(match);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gyaanchakra-${match.matchId}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const canSettle = (helperConfirmed && learnerConfirmed) || match.settledInLedger;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-room-title"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="gc-card max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl"
        >
        <div className="flex items-start justify-between gap-3 border-b border-slate-700/30 pb-3">
          <div>
            <span className="gc-badge inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold">
              Peer Session Room • {match.cycleLabel}
            </span>
            <h2 id="session-room-title" className="mt-1.5 text-lg font-extrabold">
              {match.subject}: {match.mentorName} → {match.learnerName}
            </h2>
            <p className="gc-muted text-xs">
              Pact: {match.preferredMode} • Languages: {match.bilingualLanguages.join(' / ')} • Slot: {match.slotLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Peer Session Room"
            className="rounded-lg p-2 hover:bg-slate-800/40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 25-Min Pomodoro Study Timer */}
        <div className="gc-subpanel mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <Timer className="h-6 w-6 text-cyan-400" aria-hidden="true" />
            <div>
              <p className="gc-muted text-[11px] font-semibold uppercase">
                25-Min Pomodoro Study Timer
              </p>
              <p className="font-mono text-2xl font-extrabold text-cyan-400">
                {mins}:{secs}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timerRunning ? 'Pause' : 'Start Timer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(25 * 60);
              }}
              className="gc-card inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Tabs: Agenda vs Bilingual Key Terms */}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('agenda')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              activeTab === 'agenda'
                ? 'bg-indigo-600 text-white'
                : 'gc-subpanel border'
            }`}
          >
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
            Session Agenda
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('glossary')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              activeTab === 'glossary'
                ? 'bg-teal-600 text-white'
                : 'gc-subpanel border'
            }`}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            Bilingual Key Terms (EN + MR/HI)
          </button>
        </div>

        {activeTab === 'agenda' ? (
          <ul className="mt-3 space-y-2 text-xs">
            {agendaItems.map((item, idx) => (
              <li key={idx}>
                <label className="gc-subpanel flex cursor-pointer items-center gap-2.5 rounded-xl border p-3">
                  <input
                    type="checkbox"
                    checked={Boolean(agendaChecked[idx])}
                    onChange={() =>
                      setAgendaChecked((prev) =>
                        prev.map((v, i) => (i === idx ? !v : v)),
                      )
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                  <span className={agendaChecked[idx] ? 'line-through opacity-75' : 'font-medium'}>
                    {item}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 space-y-2">
            {glossary.map((term, idx) => (
              <div key={idx} className="gc-subpanel rounded-xl border p-3 text-xs">
                <p className="font-bold text-cyan-400">{term.en}</p>
                <p className="mt-0.5">{term.mrHi}</p>
              </div>
            ))}
          </div>
        )}

        {/* Dual Sign-Off Confirmation & Ledger Settlement */}
        <div className="gc-subpanel mt-5 rounded-xl border p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-400">
            Dual-Party Handshake Sign-Off
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setHelperConfirmed((v) => !v)}
              aria-pressed={helperConfirmed}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                helperConfirmed
                  ? 'border-emerald-400 bg-emerald-600 text-white'
                  : 'gc-card hover:opacity-90'
              }`}
            >
              {helperConfirmed
                ? `✓ Helper Confirmed (${match.mentorName})`
                : `1. Helper Confirms (${match.mentorName})`}
            </button>
            <button
              type="button"
              onClick={() => setLearnerConfirmed((v) => !v)}
              aria-pressed={learnerConfirmed}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                learnerConfirmed
                  ? 'border-emerald-400 bg-emerald-600 text-white'
                  : 'gc-card hover:opacity-90'
              }`}
            >
              {learnerConfirmed
                ? `✓ Learner Confirmed (${match.learnerName})`
                : `2. Learner Confirms (${match.learnerName})`}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!canSettle || match.settledInLedger}
              onClick={() => onSettleInLedger(match)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {match.settledInLedger ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Settled in Hash-Chained Ledger
                </>
              ) : (
                <>
                  <Landmark className="h-4 w-4" aria-hidden="true" />
                  Settle in Hash-Chained Ledger
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!canSettle}
              onClick={handleDownloadIcs}
              className="gc-card inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Download .ics
            </button>
          </div>
        </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
