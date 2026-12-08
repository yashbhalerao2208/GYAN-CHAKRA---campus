import type { LedgerEntry, Student } from '../types/economy';
import { appendLedgerTx, PLATFORM_RESERVE_ACCOUNT, userAccount } from './escrowLedger';

export interface CampusPerk {
  id: string;
  title: string;
  provider: string;
  costScaled: number; // 100 = 1.00 credit (10 GP)
  description: string;
}

export interface MentorRankEntry {
  studentId: string;
  name: string;
  department: string;
  year: string;
  karmaScore: number;
  badges: string[];
  kudosCount: number;
}

export function createCampusPerks(): CampusPerk[] {
  return [
    {
      id: 'perk-print',
      title: '50-Page Lab Record Printout Pass',
      provider: 'NMIET Reprographics Desk',
      costScaled: 50,
      description: 'Redeem 0.50 credit (5 GP) for zero-cost practical journal & assignment printing.',
    },
    {
      id: 'perk-pod',
      title: 'Priority Exam-Week Library Pod Pass',
      provider: 'Central Library Committee',
      costScaled: 100,
      description: 'Reserve any Quiet 1-on-1 or Screen-Reader Pod during unit-test week.',
    },
    {
      id: 'perk-mock',
      title: 'Alumni 1-on-1 Mock Technical Interview',
      provider: 'Training & Placement Cell',
      costScaled: 150,
      description: '30-minute DSA & project architecture mock review with placed BE/Alumni mentors.',
    },
    {
      id: 'perk-cert',
      title: 'Official HOD Peer-Mentor Certificate',
      provider: 'Department Academic Cell',
      costScaled: 100,
      description: 'Verified campus leadership endorsement for resume & NBA/NAAC portfolio.',
    },
  ];
}

export function computeMentorLeaderboard(
  students: readonly Student[],
  kudosMap: Readonly<Record<string, number>> = {},
): MentorRankEntry[] {
  return students
    .filter((s) => !s.isGhosted && s.teachSubjects.length > 0)
    .map((s) => {
      const kudos = kudosMap[s.id] ?? 0;
      const karmaScore = Math.round(
        s.reliabilityScore * 100 +
          s.teachSubjects.length * 12 +
          s.supportedModes.length * 8 +
          kudos * 5,
      );
      const badges: string[] = [];
      if (s.reliabilityScore >= 0.94) badges.push('94%+ Trust');
      if (s.supportedModes.includes('Bilingual EN/MR/HI')) badges.push('Bilingual Bridge');
      if (s.supportedModes.includes('Screen-Reader Notes')) badges.push('Accessibility Ally');
      if (s.teachSubjects.length >= 2) badges.push('Multi-Subject Mentor');

      return {
        studentId: s.id,
        name: s.name,
        department: s.department,
        year: s.year,
        karmaScore,
        badges,
        kudosCount: kudos,
      };
    })
    .sort((a, b) => b.karmaScore - a.karmaScore);
}

export function givePeerKudos(params: {
  fromStudentId: string;
  toStudentId: string;
  kudosMap: Readonly<Record<string, number>>;
}): { success: true; kudosMap: Record<string, number> } | { success: false; error: string } {
  if (params.fromStudentId === params.toStudentId) {
    return { success: false, error: 'Self-kudos blocked by anti-collusion policy.' };
  }
  return {
    success: true,
    kudosMap: {
      ...params.kudosMap,
      [params.toStudentId]: (params.kudosMap[params.toStudentId] ?? 0) + 1,
    },
  };
}

export function redeemCampusPerk(params: {
  students: readonly Student[];
  entries: readonly LedgerEntry[];
  studentId: string;
  perk: CampusPerk;
  timestamp: string;
  txId: string;
}):
  | { success: true; students: Student[]; entries: LedgerEntry[] }
  | { success: false; error: string } {
  const student = params.students.find((s) => s.id === params.studentId);
  if (!student) {
    return { success: false, error: `Student "${params.studentId}" not found.` };
  }
  if (student.walletCreditsScaled < params.perk.costScaled) {
    return {
      success: false,
      error: `Insufficient credits: ${student.name} has ${(student.walletCreditsScaled / 100).toFixed(2)} cr, needs ${(params.perk.costScaled / 100).toFixed(2)} cr.`,
    };
  }

  const nextEntries = appendLedgerTx(params.entries, {
    txId: params.txId,
    timestamp: params.timestamp,
    debitAccount: userAccount(student.id),
    creditAccount: PLATFORM_RESERVE_ACCOUNT,
    amountScaled: params.perk.costScaled,
    reason: `Campus Perk Redeemed: ${params.perk.title} (${params.perk.provider})`,
    referenceId: params.perk.id,
  });

  const nextStudents = params.students.map((s) =>
    s.id === student.id
      ? { ...s, walletCreditsScaled: s.walletCreditsScaled - params.perk.costScaled }
      : s,
  );

  return { success: true, students: nextStudents, entries: nextEntries };
}
