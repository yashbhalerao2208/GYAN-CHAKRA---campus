import type { AccessibilityMode, Department, Student, YearLevel } from '../types/economy';

export type LiveEventType =
  | 'NEW_LEARNER'
  | 'NEW_TUTOR'
  | 'EXAM_CLOSER'
  | 'FY_MICRO_TASK';

export interface ClearingHistoryPoint {
  tick: number;
  matchedCount: number;
  totalWeight: number;
  solverMs: number;
  coachingSavedINR: number;
}

export interface LiveSimulationStep {
  nextStudents: Student[];
  eventTitle: string;
  eventDetail: string;
  eventType: LiveEventType;
}

const LIVE_NAMES = [
  'Atharva Deshpande',
  'Shruti Kulkarni',
  'Vedant Joshi',
  'Mrunal Patwardhan',
  'Tejaswini Shinde',
  'Siddhesh Kadam',
  'Gauri Phadke',
  'Omkar Gokhale',
];

const LIVE_DEPTS: Department[] = [
  'Computer',
  'IT',
  'AI&DS',
  'E&TC',
  'Mechanical',
  'Civil',
];

const LIVE_SUBJECTS = [
  'Basic Electrical',
  'Engineering Mechanics',
  'Digital Logic',
  'Discrete Math',
  'DBMS',
  'Operating Systems',
  'Python',
  'Data Structures',
];

const LIVE_SLOTS = ['Mon 6PM', 'Tue 6PM', 'Sat 11AM', 'Thu 6PM', 'Wed 5PM'];
const LIVE_MODES: AccessibilityMode[] = [
  'Quiet 1-on-1',
  'Async Text',
  'Bilingual EN/MR/HI',
  'Screen-Reader Notes',
];

/**
 * Pure deterministic campus event generator driven by tick index.
 * Zero Date.now(), zero Math.random(), zero DOM/React dependencies.
 */
export function simulateCampusTick(
  students: readonly Student[],
  tick: number,
): LiveSimulationStep {
  const safeTick = Math.max(1, Math.floor(tick));
  const eventKindIdx = (safeTick - 1) % 4;
  const nextId = `sim-${safeTick}`;
  const name = LIVE_NAMES[(safeTick - 1) % LIVE_NAMES.length]!;
  const dept = LIVE_DEPTS[(safeTick - 1) % LIVE_DEPTS.length]!;
  const slot = LIVE_SLOTS[(safeTick - 1) % LIVE_SLOTS.length]!;
  const mode = LIVE_MODES[(safeTick - 1) % LIVE_MODES.length]!;

  // 0: Urgent new learner request arrives
  if (eventKindIdx === 0) {
    const needSubject = LIVE_SUBJECTS[(safeTick - 1) % 4]!;
    const teachSubject = LIVE_SUBJECTS[(safeTick + 3) % LIVE_SUBJECTS.length]!;
    const newStudent: Student = {
      id: nextId,
      name: `${name} (#${safeTick})`,
      year: 'SY' as YearLevel,
      department: dept,
      teachSubjects: [teachSubject],
      needSubject,
      daysUntilExam: 2,
      freeSlots: [slot],
      preferredMode: mode,
      supportedModes: [mode, 'Async Text'],
      reliabilityScore: 0.9,
      walletCreditsScaled: 200,
      languages: ['English', 'Marathi'],
    };

    return {
      nextStudents: [...students, newStudent],
      eventType: 'NEW_LEARNER',
      eventTitle: `Urgent Request: ${newStudent.name} needs ${needSubject}`,
      eventDetail: `Exam in 2 days (${dept}). Offers ${teachSubject} at ${slot} (${mode}).`,
    };
  }

  // 1: Senior registers as a mentor for an existing bottleneck subject
  if (eventKindIdx === 1) {
    const teachSubject = LIVE_SUBJECTS[(safeTick - 1) % 4]!;
    const needSubject = LIVE_SUBJECTS[(safeTick + 4) % LIVE_SUBJECTS.length]!;
    const mentor: Student = {
      id: nextId,
      name: `${name} (Mentor #${safeTick})`,
      year: 'Final Year',
      department: dept,
      teachSubjects: [teachSubject],
      needSubject,
      daysUntilExam: 8,
      freeSlots: [slot, 'Sat 11AM', 'Mon 6PM'],
      preferredMode: mode,
      supportedModes: ['Quiet 1-on-1', 'Async Text', 'Bilingual EN/MR/HI', 'Screen-Reader Notes'],
      reliabilityScore: 0.95,
      walletCreditsScaled: 200,
      languages: ['English', 'Marathi', 'Hindi'],
    };

    return {
      nextStudents: [...students, mentor],
      eventType: 'NEW_TUTOR',
      eventTitle: `New Mentor Joined: ${mentor.name} teaches ${teachSubject}`,
      eventDetail: `Final Year ${dept} mentor opened slots (${slot}, Sat 11AM) across all 4 accessibility modes.`,
    };
  }

  // 2: Existing unmatched student's exam moves closer by 2 days (clamped >= 1)
  if (eventKindIdx === 2) {
    const candidates = students.filter((s) => !s.isGhosted && s.daysUntilExam > 1);
    const target =
      candidates[(safeTick - 1) % Math.max(1, candidates.length)] ?? students[0];

    if (!target) {
      return {
        nextStudents: [...students],
        eventType: 'EXAM_CLOSER',
        eventTitle: 'Exam Countdown Tick',
        eventDetail: 'No active students to update.',
      };
    }

    const updatedDays = Math.max(1, target.daysUntilExam - 2);
    const nextStudents = students.map((s) =>
      s.id === target.id ? { ...s, daysUntilExam: updatedDays } : s,
    );

    return {
      nextStudents,
      eventType: 'EXAM_CLOSER',
      eventTitle: `Exam Countdown: ${target.name} (${target.needSubject})`,
      eventDetail: `Exam moved closer from ${target.daysUntilExam}d to ${updatedDays}d — urgency weight boosted.`,
    };
  }

  // 3: First-Year student with 0 credits completes an accessibility micro-task
  const zeroCreditFy = students.find(
    (s) => s.year === 'FY' && !s.isGhosted && s.walletCreditsScaled < 100,
  );
  if (zeroCreditFy) {
    const nextStudents = students.map((s) =>
      s.id === zeroCreditFy.id
        ? { ...s, walletCreditsScaled: s.walletCreditsScaled + 100 }
        : s,
    );
    return {
      nextStudents,
      eventType: 'FY_MICRO_TASK',
      eventTitle: `FY Bridge Completed: ${zeroCreditFy.name}`,
      eventDetail: `Earned 1.00 Starter Credit via accessibility micro-task; ready for Altruistic Chain matching.`,
    };
  }

  // Fallback if all FY students already have starter credits: onboard a new FY learner with starter credit
  const newFy: Student = {
    id: nextId,
    name: `${name} (FY #${safeTick})`,
    year: 'FY',
    department: dept,
    teachSubjects: [],
    needSubject: 'Discrete Math',
    daysUntilExam: 3,
    freeSlots: ['Sat 11AM', slot],
    preferredMode: mode,
    supportedModes: [mode, 'Async Text'],
    reliabilityScore: 0.91,
    walletCreditsScaled: 100,
    languages: ['English', 'Marathi'],
  };

  return {
    nextStudents: [...students, newFy],
    eventType: 'FY_MICRO_TASK',
    eventTitle: `FY Bridge Completed: ${newFy.name}`,
    eventDetail: `Completed inclusion micro-task (1.00 Starter Credit) and joined queue for Discrete Math.`,
  };
}

/**
 * Pure bounded history recorder for the Clearing Efficiency Sparkline.
 */
export function recordClearingHistoryPoint(
  history: readonly ClearingHistoryPoint[],
  point: ClearingHistoryPoint,
  maxPoints = 16,
): ClearingHistoryPoint[] {
  const next = [...history, point];
  return next.length > maxPoints ? next.slice(next.length - maxPoints) : next;
}
