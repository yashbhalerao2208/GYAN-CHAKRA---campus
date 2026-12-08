import { MicroTaskProofSchema } from '../schemas/validation';
import type { LedgerEntry, MicroTask, Student } from '../types/economy';
import { FULL_CREDIT_SCALED, mintStarterCredit } from './escrowLedger';

export function createInitialMicroTasks(): MicroTask[] {
  return [
    {
      id: 'mt-1',
      title: 'Add descriptive alt-text to 12 Engineering Graphics CAD diagrams',
      description:
        'Write concise orthographic & isometric text descriptions so screen-reader learners can follow CAD projections.',
      skillTag: 'Accessibility / CAD',
      creditRewardScaled: FULL_CREDIT_SCALED,
      completedByStudentId: null,
      verificationNote: null,
      completedAt: null,
    },
    {
      id: 'mt-2',
      title: 'Convert handwritten Discrete Math notes into dyslexia-friendly structured Markdown',
      description:
        'Format predicate logic and set theory proofs with clear headings, spaced bullets, and zero dense walls of text.',
      skillTag: 'Notes Curation',
      creditRewardScaled: FULL_CREDIT_SCALED,
      completedByStudentId: null,
      verificationNote: null,
      completedAt: null,
    },
    {
      id: 'mt-3',
      title: 'Verify & fix captions for Robotics Club workshop recording',
      description:
        'Review auto-generated subtitles for microcontroller & sensor terminology and correct timestamp drift.',
      skillTag: 'Caption QA',
      creditRewardScaled: FULL_CREDIT_SCALED,
      completedByStudentId: null,
      verificationNote: null,
      completedAt: null,
    },
    {
      id: 'mt-4',
      title: 'Run keyboard & contrast WCAG audit on a senior capstone project',
      description:
        'Test Tab order, focus indicators, and 4.5:1 contrast ratios across the final-year project demo UI.',
      skillTag: 'WCAG Audit',
      creditRewardScaled: FULL_CREDIT_SCALED,
      completedByStudentId: null,
      verificationNote: null,
      completedAt: null,
    },
    {
      id: 'mt-5',
      title: 'Draft bilingual English-Marathi/Hindi intuition glossary for Basic Electrical',
      description:
        'Explain KVL, KCL, Thevenin equivalent, and phasors with simple bilingual intuition for FY cohorts.',
      skillTag: 'Bilingual Bridge',
      creditRewardScaled: FULL_CREDIT_SCALED,
      completedByStudentId: null,
      verificationNote: null,
      completedAt: null,
    },
  ];
}

/**
 * Validates proof via Zod, prevents double-claiming, marks micro-task complete,
 * and mints 1.0 Starter Credit (100 scaled) from CAMPUS_INCLUSION_TREASURY into the student's wallet.
 */
export function completeMicroTaskAndMint(params: {
  tasks: readonly MicroTask[];
  students: readonly Student[];
  entries: readonly LedgerEntry[];
  rawInput: {
    taskId: string;
    studentId: string;
    verificationNote: string;
  };
  timestamp: string;
  txId: string;
}): {
  success: boolean;
  error?: string;
  tasks: MicroTask[];
  students: Student[];
  entries: LedgerEntry[];
} {
  const parsed = MicroTaskProofSchema.safeParse(params.rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join('; '),
      tasks: [...params.tasks],
      students: [...params.students],
      entries: [...params.entries],
    };
  }

  const { taskId, studentId, verificationNote } = parsed.data;
  const task = params.tasks.find((t) => t.id === taskId);
  if (!task) {
    return {
      success: false,
      error: `Inclusion micro-task "${taskId}" not found.`,
      tasks: [...params.tasks],
      students: [...params.students],
      entries: [...params.entries],
    };
  }

  if (task.completedByStudentId !== null) {
    return {
      success: false,
      error: `Task "${task.title}" has already been claimed and completed.`,
      tasks: [...params.tasks],
      students: [...params.students],
      entries: [...params.entries],
    };
  }

  const student = params.students.find((s) => s.id === studentId);
  if (!student) {
    return {
      success: false,
      error: `Student "${studentId}" not found.`,
      tasks: [...params.tasks],
      students: [...params.students],
      entries: [...params.entries],
    };
  }

  const { entries: nextEntries, students: nextStudents } = mintStarterCredit({
    entries: params.entries,
    students: params.students,
    studentId: student.id,
    txId: params.txId,
    timestamp: params.timestamp,
    reason: `Accessibility Bridge reward (${task.skillTag}): ${task.title}`,
    referenceId: task.id,
    amountScaled: task.creditRewardScaled,
  });

  const nextTasks = params.tasks.map((t) =>
    t.id === taskId
      ? {
          ...t,
          completedByStudentId: student.id,
          verificationNote,
          completedAt: params.timestamp,
        }
      : t,
  );

  return {
    success: true,
    tasks: nextTasks,
    students: nextStudents,
    entries: nextEntries,
  };
}
