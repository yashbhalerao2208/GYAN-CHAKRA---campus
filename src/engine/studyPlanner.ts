import type { Student } from '../types/economy';

export interface StudyPlanItem {
  rank: number;
  subject: string;
  studentCount: number;
  minDaysUntilExam: number;
  recommendedSlot: string;
  priority: 'URGENT' | 'HIGH' | 'PLANNED';
  actionSummary: string;
}

/**
 * Generates a prioritized campus exam study schedule ordered by nearest exam date
 * and learner demand across the active cohort.
 */
export function buildCampusStudyPlan(students: readonly Student[]): StudyPlanItem[] {
  const bySubject = new Map<
    string,
    { subject: string; count: number; minDays: number; slots: string[] }
  >();

  for (const s of students) {
    if (s.isGhosted || !s.needSubject.trim()) continue;
    const key = s.needSubject.trim().toLowerCase();
    const existing = bySubject.get(key);
    if (!existing) {
      bySubject.set(key, {
        subject: s.needSubject.trim(),
        count: 1,
        minDays: s.daysUntilExam,
        slots: [...s.freeSlots],
      });
    } else {
      existing.count += 1;
      existing.minDays = Math.min(existing.minDays, s.daysUntilExam);
      if (s.freeSlots[0]) existing.slots.push(s.freeSlots[0]);
    }
  }

  return Array.from(bySubject.values())
    .sort((a, b) => {
      if (a.minDays !== b.minDays) return a.minDays - b.minDays;
      return b.count - a.count;
    })
    .map((item, idx) => {
      const priority: StudyPlanItem['priority'] =
        item.minDays <= 2 ? 'URGENT' : item.minDays <= 4 ? 'HIGH' : 'PLANNED';
      return {
        rank: idx + 1,
        subject: item.subject,
        studentCount: item.count,
        minDaysUntilExam: item.minDays,
        recommendedSlot: item.slots[0] ?? 'Sat 11AM',
        priority,
        actionSummary: `${item.count} learner(s) • Exam in ${item.minDays}d • Pair with Flashcards + Pod Session`,
      };
    });
}
