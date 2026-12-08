import { motion } from 'framer-motion';
import {
  CalendarClock,
  CheckCircle2,
  Layers,
  Plus,
  RotateCw,
  Users2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Flashcard } from '../engine/flashcards';
import { buildCampusStudyPlan } from '../engine/studyPlanner';
import { generateCrossDeptSquads } from '../engine/teamMatcher';
import type { Student } from '../types/economy';

interface StudyAndTeamsViewProps {
  students: readonly Student[];
  flashcards: readonly Flashcard[];
  onToggleMastered: (cardId: string) => void;
  onAddFlashcard: (raw: unknown) => { success: boolean; error?: string };
}

export function StudyAndTeamsView({
  students,
  flashcards,
  onToggleMastered,
  onAddFlashcard,
}: StudyAndTeamsViewProps) {
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [subject, setSubject] = useState('Basic Electrical');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const squads = generateCrossDeptSquads(students, 4);
  const studyPlan = buildCampusStudyPlan(students);
  const masteredCount = flashcards.filter((f) => f.mastered).length;

  const handleCreateCard = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddFlashcard({ subject, front, back });
    if (!res.success) {
      setFormError(res.error ?? 'Invalid flashcard');
      return;
    }
    setFormError(null);
    setFront('');
    setBack('');
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Interactive Flashcard Studio + Exam Countdown Planner */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Flashcard Studio */}
        <section
          aria-label="Peer Flashcard Quick-Revision Studio"
          className="gc-card rounded-2xl border p-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Layers className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                Peer Flashcard & Quick-Revision Studio
              </h2>
              <p className="gc-muted text-xs">
                Click any card to flip between prompt and answer • Track mastered topics
              </p>
            </div>
            <span className="gc-badge rounded-full border px-3 py-1 font-mono text-xs font-bold">
              Mastered: {masteredCount} / {flashcards.length}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {flashcards.map((card) => {
              const isFlipped = Boolean(flippedIds[card.id]);
              return (
                <motion.div
                  key={card.id}
                  layout
                  className={`gc-subpanel flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                    card.mastered ? 'border-emerald-500/40' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setFlippedIds((prev) => ({ ...prev, [card.id]: !isFlipped }))
                    }
                    className="text-left focus:outline-none"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="gc-badge rounded px-2 py-0.5 text-[10px] font-bold">
                        {card.subject}
                      </span>
                      <span className="gc-muted inline-flex items-center gap-1 text-[10px]">
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        {isFlipped ? 'Answer' : 'Prompt'}
                      </span>
                    </div>
                    <p className="mt-2.5 min-h-[48px] text-sm font-semibold leading-snug">
                      {isFlipped ? card.back : card.front}
                    </p>
                  </button>

                  <div className="mt-3 flex justify-end border-t border-slate-700/25 pt-2">
                    <button
                      type="button"
                      onClick={() => onToggleMastered(card.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        card.mastered
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'border border-slate-600 hover:border-cyan-400'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {card.mastered ? 'Mastered' : 'Mark Mastered'}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateCard}
            className="gc-subpanel mt-4 space-y-2 rounded-xl border p-3.5 text-xs"
          >
            <p className="flex items-center gap-1 font-bold">
              <Plus className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Add Custom Peer Flashcard
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject..."
                className="rounded-lg border px-2.5 py-1.5"
              />
              <input
                type="text"
                required
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Question / Formula prompt..."
                className="rounded-lg border px-2.5 py-1.5 sm:col-span-2"
              />
            </div>
            <input
              type="text"
              required
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Concise answer / explanation..."
              className="w-full rounded-lg border px-2.5 py-1.5"
            />
            {formError && (
              <p role="alert" className="font-semibold text-rose-400">
                {formError}
              </p>
            )}
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 px-3 py-1.5 font-bold text-white"
            >
              Add Flashcard to Deck
            </button>
          </form>
        </section>

        {/* Prioritized Exam Countdown Study Planner */}
        <section
          aria-label="Campus Exam Countdown Study Planner"
          className="gc-card rounded-2xl border p-5 lg:col-span-5"
        >
          <h2 className="flex items-center gap-2 text-base font-bold">
            <CalendarClock className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Prioritized Exam Countdown Planner
          </h2>
          <p className="gc-muted mt-0.5 text-xs">
            Dynamically ordered by nearest exam date & active campus demand
          </p>

          <div className="mt-4 max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
            {studyPlan.map((item) => (
              <div key={item.subject} className="gc-subpanel rounded-xl border p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">
                    #{item.rank} {item.subject}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.priority === 'URGENT'
                        ? 'bg-rose-500/20 text-rose-300'
                        : item.priority === 'HIGH'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {item.priority} • {item.minDaysUntilExam}d left
                  </span>
                </div>
                <p className="gc-muted mt-1">{item.actionSummary}</p>
                <p className="mt-1 font-mono text-[11px] text-cyan-400">
                  Suggested Slot: {item.recommendedSlot}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: Cross-Department Hackathon & Project Team-Up Matcher */}
      <section
        aria-label="Cross-Department Hackathon Squad Matcher"
        className="gc-card rounded-2xl border p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Users2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              Cross-Department Hackathon & Project Squad Matcher
            </h2>
            <p className="gc-muted text-xs">
              Auto-assembles balanced 3-student squads combining Algorithms, Hardware, CAD & Accessibility talent
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {squads.map((sq) => (
            <article key={sq.id} className="gc-subpanel rounded-xl border p-4 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-700/30 pb-2">
                <div>
                  <h3 className="text-sm font-bold">{sq.squadName}</h3>
                  <p className="text-[11px] text-cyan-400">{sq.track}</p>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono font-bold text-emerald-300">
                  Synergy {sq.synergyScore}%
                </span>
              </div>

              <ul className="mt-2.5 space-y-1.5">
                {sq.members.map((m) => (
                  <li
                    key={m.studentId}
                    className="flex items-center justify-between rounded-lg bg-slate-900/50 px-2.5 py-1.5"
                  >
                    <span>
                      <strong>{m.name}</strong>{' '}
                      <span className="gc-muted">
                        ({m.year} • {m.department})
                      </span>
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-indigo-300">
                      {m.role}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
