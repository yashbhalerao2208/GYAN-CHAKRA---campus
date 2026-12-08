import { X, UserPlus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  AccessibilityModeSchema,
  AddRequestSchema,
  DepartmentSchema,
  YearLevelSchema,
  type AddRequestInput,
} from '../schemas/validation';
import type { AccessibilityMode, Department, YearLevel } from '../types/economy';

interface AddRequestModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: AddRequestInput) => void;
}

export function AddRequestModal({ open, onClose, onSubmit }: AddRequestModalProps) {
  const [name, setName] = useState('');
  const [year, setYear] = useState<YearLevel>('SY');
  const [department, setDepartment] = useState<Department>('Computer');
  const [teachSubject, setTeachSubject] = useState('');
  const [needSubject, setNeedSubject] = useState('');
  const [daysUntilExam, setDaysUntilExam] = useState(3);
  const [freeSlot, setFreeSlot] = useState('Thu 6PM');
  const [preferredMode, setPreferredMode] = useState<AccessibilityMode>('Quiet 1-on-1');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = AddRequestSchema.safeParse({
      name,
      year,
      department,
      teachSubject,
      needSubject,
      daysUntilExam: Number(daysUntilExam),
      freeSlot,
      preferredMode,
    });

    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(' • '));
      return;
    }

    setError(null);
    onSubmit(parsed.data);
    setName('');
    setTeachSubject('');
    setNeedSubject('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-request-title"
    >
      <div className="gc-card w-full max-w-lg rounded-2xl border p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/30 pb-3">
          <h2 id="add-request-title" className="flex items-center gap-2 text-lg font-bold">
            <UserPlus className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            Add Campus Skill-Barter Request
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-800/40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-sm">
          <div>
            <label className="block font-semibold">
              Student Name
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Siddharth Bhosale"
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold">
              Year
              <select
                value={year}
                onChange={(e) => setYear(e.target.value as YearLevel)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              >
                {YearLevelSchema.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block font-semibold">
              Department
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              >
                {DepartmentSchema.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block font-semibold">
              Can Teach (optional for FY)
              <input
                type="text"
                value={teachSubject}
                onChange={(e) => setTeachSubject(e.target.value)}
                placeholder="e.g., Basic Electrical"
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </label>

            <label className="block font-semibold">
              Needs Help With
              <input
                type="text"
                required
                value={needSubject}
                onChange={(e) => setNeedSubject(e.target.value)}
                placeholder="e.g., Data Structures"
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block font-semibold">
              Exam in (days)
              <input
                type="number"
                min={1}
                max={30}
                value={daysUntilExam}
                onChange={(e) => setDaysUntilExam(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </label>

            <label className="block font-semibold">
              Free Slot
              <input
                type="text"
                required
                value={freeSlot}
                onChange={(e) => setFreeSlot(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </label>

            <label className="block font-semibold">
              Access Mode
              <select
                value={preferredMode}
                onChange={(e) => setPreferredMode(e.target.value as AccessibilityMode)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              >
                {AccessibilityModeSchema.options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900"
            >
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-indigo-700 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-800"
            >
              Validate & Add to Clearinghouse
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
