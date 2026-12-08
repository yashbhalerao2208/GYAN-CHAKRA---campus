import {
  Award,
  BookCheck,
  Building,
  CheckCircle2,
  Gift,
  Heart,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  DIAGNOSTIC_QUESTIONS,
  evaluateDiagnosticQuiz,
} from '../engine/examPractice';
import {
  computeMentorLeaderboard,
  createCampusPerks,
  type CampusPerk,
} from '../engine/mentorRewards';
import type { StudyPod } from '../engine/studyPods';
import type { Student } from '../types/economy';

interface CampusServicesHubViewProps {
  students: readonly Student[];
  pods: readonly StudyPod[];
  kudosMap: Readonly<Record<string, number>>;
  redeemedPerkIds: readonly string[];
  onBookPod: (input: {
    podId: string;
    slot: string;
    bookedByName: string;
    subject: string;
  }) => { success: boolean; error?: string };
  onReleasePod: (podId: string) => void;
  onGiveKudos: (fromId: string, toId: string) => void;
  onRedeemPerk: (studentId: string, perk: CampusPerk) => { success: boolean; error?: string };
  onRequestMentorForSubject: (subject: string) => void;
}

export function CampusServicesHubView({
  students,
  pods,
  kudosMap,
  redeemedPerkIds,
  onBookPod,
  onReleasePod,
  onGiveKudos,
  onRedeemPerk,
  onRequestMentorForSubject,
}: CampusServicesHubViewProps) {
  const perks = createCampusPerks();
  const leaderboard = computeMentorLeaderboard(students, kudosMap).slice(0, 8);

  const [selectedPodId, setSelectedPodId] = useState(pods[1]?.id ?? pods[0]?.id ?? 'pod-2');
  const [podSlot, setPodSlot] = useState('Thu 6PM');
  const [podStudent, setPodStudent] = useState('Riya More');
  const [podSubject, setPodSubject] = useState('Basic Electrical');
  const [podFeedback, setPodFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [perkStudentId, setPerkStudentId] = useState(students[0]?.id ?? 's1');
  const [perkFeedback, setPerkFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const quizSubjects = ['Basic Electrical', 'Engineering Mechanics', 'Data Structures'];
  const [quizSubject, setQuizSubject] = useState(quizSubjects[0]!);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const currentQuestions = DIAGNOSTIC_QUESTIONS.filter((q) => q.subject === quizSubject);
  const evaluation = evaluateDiagnosticQuiz(quizSubject, answers);

  const handlePodSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onBookPod({
      podId: selectedPodId,
      slot: podSlot,
      bookedByName: podStudent,
      subject: podSubject,
    });
    if (res.success) {
      setPodFeedback({ ok: true, msg: `Reserved ${selectedPodId} for ${podSlot}!` });
    } else {
      setPodFeedback({ ok: false, msg: res.error ?? 'Booking failed.' });
    }
  };

  const handleRedeem = (perk: CampusPerk) => {
    const res = onRedeemPerk(perkStudentId, perk);
    if (res.success) {
      setPerkFeedback({
        ok: true,
        msg: `Redeemed "${perk.title}" — settled via Double-Entry Hash-Chained Ledger!`,
      });
    } else {
      setPerkFeedback({ ok: false, msg: res.error ?? 'Redemption failed.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Campus Study Pods + Mentor Leaderboard & Perks Store */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Study Pod Reservations */}
        <section
          aria-label="Campus Study Pod Reservations"
          className="gc-card rounded-2xl border p-5 lg:col-span-6"
        >
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Building className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            Campus Study Pod & Lab Reservations ({pods.length})
          </h2>
          <p className="gc-muted mt-0.5 text-xs">
            Book accessible quiet pods & lab benches with conflict prevention
          </p>

          <div className="mt-4 space-y-2.5">
            {pods.map((pod) => {
              const isBooked = pod.bookedSlot !== null;
              return (
                <article key={pod.id} className="gc-subpanel rounded-xl border p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{pod.name}</h3>
                      <p className="gc-muted flex items-center gap-1 text-[11px]">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {pod.building} • Capacity {pod.capacity}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        isBooked
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {isBooked ? `Booked (${pod.bookedSlot})` : 'Available'}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {pod.accessibilityFeatures.map((feat) => (
                      <span
                        key={feat}
                        className="gc-badge rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>

                  {isBooked && (
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-700/30 pt-2">
                      <span>
                        Reserved by <strong>{pod.bookedByName}</strong> ({pod.subject})
                      </span>
                      <button
                        type="button"
                        onClick={() => onReleasePod(pod.id)}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 font-bold text-rose-300 hover:bg-rose-500/25"
                      >
                        Release
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <form
            onSubmit={handlePodSubmit}
            className="gc-subpanel mt-4 space-y-2 rounded-xl border p-3.5 text-xs"
          >
            <p className="font-bold">Reserve an Available Pod</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                aria-label="Select study pod"
                value={selectedPodId}
                onChange={(e) => setSelectedPodId(e.target.value)}
                className="rounded-lg border px-2.5 py-1.5"
              >
                {pods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={podSlot}
                onChange={(e) => setPodSlot(e.target.value)}
                placeholder="Time slot (e.g. Thu 6PM)"
                className="rounded-lg border px-2.5 py-1.5"
              />
              <input
                type="text"
                required
                value={podStudent}
                onChange={(e) => setPodStudent(e.target.value)}
                placeholder="Your name..."
                className="rounded-lg border px-2.5 py-1.5"
              />
              <input
                type="text"
                required
                value={podSubject}
                onChange={(e) => setPodSubject(e.target.value)}
                placeholder="Subject..."
                className="rounded-lg border px-2.5 py-1.5"
              />
            </div>
            {podFeedback && (
              <p
                role="status"
                className={`font-semibold ${
                  podFeedback.ok ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {podFeedback.msg}
              </p>
            )}
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 px-3 py-1.5 font-bold text-white"
            >
              Book Study Pod
            </button>
          </form>
        </section>

        {/* Mentor Leaderboard & Campus Perks Store */}
        <section
          aria-label="Mentor Karma Leaderboard and Campus Perks Store"
          className="gc-card space-y-5 rounded-2xl border p-5 lg:col-span-6"
        >
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Award className="h-5 w-5 text-amber-400" aria-hidden="true" />
              Peer Mentor Karma Leaderboard
            </h2>
            <p className="gc-muted mt-0.5 text-xs">
              Ranked by reliability, multi-modal accessibility support & peer kudos
            </p>

            <div className="mt-3 space-y-2">
              {leaderboard.slice(0, 5).map((entry, idx) => (
                <div
                  key={entry.studentId}
                  className="gc-subpanel flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold">
                      #{idx + 1} {entry.name}{' '}
                      <span className="gc-muted font-normal">
                        ({entry.year} • {entry.department})
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {entry.badges.slice(0, 3).map((b) => (
                        <span
                          key={b}
                          className="gc-badge rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-amber-300">
                      {entry.karmaScore} KP
                    </span>
                    <button
                      type="button"
                      onClick={() => onGiveKudos('s7', entry.studentId)}
                      title={`Give kudos to ${entry.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
                    >
                      <Heart className="h-3 w-3" aria-hidden="true" />
                      {entry.kudosCount}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-700/30 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold">
                <Gift className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Zero-Cost Campus Perks Store
              </h3>
              <select
                aria-label="Select student wallet for perk redemption"
                value={perkStudentId}
                onChange={(e) => setPerkStudentId(e.target.value)}
                className="rounded-lg border px-2.5 py-1 text-xs"
              >
                {students.slice(0, 10).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({(s.walletCreditsScaled / 100).toFixed(2)} cr)
                  </option>
                ))}
              </select>
            </div>

            {perkFeedback && (
              <p
                role="status"
                className={`mt-2 text-xs font-semibold ${
                  perkFeedback.ok ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {perkFeedback.msg}
              </p>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {perks.map((perk) => {
                const redeemed = redeemedPerkIds.includes(perk.id);
                return (
                  <div key={perk.id} className="gc-subpanel flex flex-col justify-between rounded-xl border p-3 text-xs">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-bold">{perk.title}</h4>
                        <span className="shrink-0 font-mono font-bold text-cyan-400">
                          {(perk.costScaled / 100).toFixed(2)} cr
                        </span>
                      </div>
                      <p className="gc-muted mt-1 text-[11px]">{perk.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={redeemed}
                      onClick={() => handleRedeem(perk)}
                      className={`mt-2.5 min-h-[36px] rounded-lg px-3 py-1.5 font-bold ${
                        redeemed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-emerald-600 text-white hover:bg-emerald-500'
                      }`}
                    >
                      {redeemed ? '✓ Redeemed in Ledger' : 'Redeem via Ledger'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: Exam Readiness & PYQ Diagnostic Arena */}
      <section
        aria-label="Exam Readiness and PYQ Diagnostic Arena"
        className="gc-card rounded-2xl border p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <BookCheck className="h-5 w-5 text-indigo-400" aria-hidden="true" />
              Exam Readiness & PYQ Diagnostic Arena
            </h2>
            <p className="gc-muted text-xs">
              Take a 3-question diagnostic check to pinpoint weak exam topics & auto-request a peer mentor
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quizSubjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setQuizSubject(sub);
                  setQuizSubmitted(false);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  quizSubject === sub
                    ? 'bg-indigo-600 text-white'
                    : 'gc-subpanel border'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {currentQuestions.map((q, idx) => (
            <div key={q.id} className="gc-subpanel rounded-xl border p-3.5 text-xs">
              <span className="gc-badge inline-block rounded px-2 py-0.5 text-[10px] font-bold">
                Q{idx + 1} • {q.topicTag}
              </span>
              <p className="mt-2 font-semibold">{q.prompt}</p>
              <div className="mt-2.5 space-y-1.5">
                {q.options.map((opt, optIdx) => {
                  const picked = answers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition ${
                        picked
                          ? 'border-cyan-400 bg-cyan-500/20 font-bold text-cyan-200'
                          : 'gc-card hover:border-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setQuizSubmitted(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2 text-xs font-bold text-white"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Evaluate Exam Readiness
          </button>

          {quizSubmitted && (
            <div className="gc-subpanel flex flex-wrap items-center gap-3 rounded-xl border px-4 py-2.5 text-xs">
              <span>
                Readiness:{' '}
                <strong
                  className={`font-mono text-sm ${
                    evaluation.readinessPct >= 80 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {evaluation.readinessPct}% ({evaluation.correctCount}/{evaluation.totalQuestions})
                </strong>
              </span>
              {evaluation.weakTopics.length > 0 && (
                <span>
                  Weak topics: <strong>{evaluation.weakTopics.join(', ')}</strong>
                </span>
              )}
              {evaluation.needsMentorMatch && (
                <button
                  type="button"
                  onClick={() => onRequestMentorForSubject(quizSubject)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-500"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Auto-Request Peer Mentor
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
