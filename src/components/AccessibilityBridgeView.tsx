import { CheckCircle2, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CollusionResult,
  LedgerEntry,
  LedgerIntegrityStatus,
  MicroTask,
  Student,
} from '../types/economy';
import { EscrowLedgerPanel } from './EscrowLedgerPanel';

interface AccessibilityBridgeViewProps {
  students: readonly Student[];
  tasks: readonly MicroTask[];
  entries: readonly LedgerEntry[];
  integrity: LedgerIntegrityStatus;
  isTampered: boolean;
  collusionTestResult: CollusionResult | null;
  onCompleteMicroTask: (input: {
    taskId: string;
    studentId: string;
    verificationNote: string;
  }) => { success: boolean; error?: string };
  onSimulateTamper: () => void;
  onRestoreLedger: () => void;
  onTestAntiCollusion: () => void;
}

export function AccessibilityBridgeView({
  students,
  tasks,
  entries,
  integrity,
  isTampered,
  collusionTestResult,
  onCompleteMicroTask,
  onSimulateTamper,
  onRestoreLedger,
  onTestAntiCollusion,
}: AccessibilityBridgeViewProps) {
  const fyStudents = students.filter((s) => s.year === 'FY');
  const [selectedStudentId, setSelectedStudentId] = useState(
    fyStudents[0]?.id ?? students[0]?.id ?? 's7',
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleClaim = (e: FormEvent, taskId: string) => {
    e.preventDefault();
    const note =
      notes[taskId] ?? 'Verified accessibility artifact submitted and peer-checked.';
    const res = onCompleteMicroTask({
      taskId,
      studentId: selectedStudentId,
      verificationNote: note,
    });
    if (res.success) {
      setFeedback({
        ok: true,
        msg: '1.00 Starter Credit minted from Campus Inclusion Treasury — Altruistic Tutoring Chain unlocked!',
      });
    } else {
      setFeedback({ ok: false, msg: res.error ?? 'Could not complete micro-task.' });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Panel: FY Inclusion Micro-Tasks */}
      <section
        aria-label="First-Year Accessibility Bridge micro-tasks"
        className="gc-card rounded-2xl border p-5 lg:col-span-5"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-bold">
            Accessibility Bridge (FY Cold-Start Unlocker)
          </h2>
        </div>
        <p className="gc-muted mt-1 text-xs">
          First-Year students with zero senior subjects complete campus inclusion micro-tasks to mint 1.00 Starter Credit and unlock Altruistic Tutoring Chains.
        </p>

        <div className="mt-4">
          <label className="block text-xs font-bold">
            Select First-Year Student
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
            >
              {fyStudents.map((fy) => (
                <option key={fy.id} value={fy.id}>
                  {fy.name} ({fy.department}) — Credits:{' '}
                  {(fy.walletCreditsScaled / 100).toFixed(2)} — Needs: {fy.needSubject}
                </option>
              ))}
            </select>
          </label>
        </div>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-3 rounded-xl border p-3 text-xs font-semibold ${
              feedback.ok
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-rose-300 bg-rose-50 text-rose-950'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        <div className="mt-4 space-y-3">
          {tasks.map((task) => {
            const done = task.completedByStudentId !== null;
            const finisher = done
              ? students.find((s) => s.id === task.completedByStudentId)?.name ??
                task.completedByStudentId
              : null;

            return (
              <form
                key={task.id}
                onSubmit={(e) => handleClaim(e, task.id)}
                className={`gc-subpanel rounded-xl border p-3.5 ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-900">
                    {task.skillTag} • +1.00 Credit
                  </span>
                  {done && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Done by {finisher}
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-sm font-bold text-slate-900">{task.title}</h3>
                <p className="mt-1 text-xs text-slate-700">{task.description}</p>

                {!done ? (
                  <div className="mt-3 flex flex-col gap-2">
                    <input
                      type="text"
                      aria-label={`Verification proof for ${task.title}`}
                      value={notes[task.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      placeholder="Enter verification note (min 6 chars)..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800"
                    >
                      Submit Proof & Mint 1.00 Starter Credit
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-slate-700">
                    Proof: "{task.verificationNote}"
                  </p>
                )}
              </form>
            );
          })}
        </div>
      </section>

      {/* Right Panel: Escrow Ledger & Security */}
      <div className="lg:col-span-7">
        <EscrowLedgerPanel
          entries={entries}
          integrity={integrity}
          isTampered={isTampered}
          collusionTestResult={collusionTestResult}
          onSimulateTamper={onSimulateTamper}
          onRestoreLedger={onRestoreLedger}
          onTestAntiCollusion={onTestAntiCollusion}
        />
      </div>
    </div>
  );
}
