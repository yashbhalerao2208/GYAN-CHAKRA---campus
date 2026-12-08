import type { DesertSeverity, SkillDesert, Student } from '../types/economy';
import { clamp } from './clearingSolver';

function normalize(subject: string): string {
  return subject.trim().toLowerCase();
}

/**
 * Computes the Macro Campus Skill-Desert Deficit Radar across unmatched learners.
 * Formula:
 *   DSI(s) = round((unmatchedLearners / max(1, activeTutors)) * (1 + avgUrgency) * 10) / 10
 * Privacy: aggregate counts and recommendations only — zero individual student names.
 */
export function computeSkillDesertRadar(
  students: readonly Student[],
  unmatchedStudentIds: readonly string[],
  resolvedSubjects: ReadonlySet<string> = new Set(),
): SkillDesert[] {
  const unmatchedSet = new Set(unmatchedStudentIds);
  const activeStudents = students.filter((s) => !s.isGhosted);

  const demandGroups = new Map<
    string,
    {
      displaySubject: string;
      urgencies: number[];
      minDays: number;
    }
  >();

  for (const s of activeStudents) {
    if (!unmatchedSet.has(s.id) || !s.needSubject.trim()) continue;
    const key = normalize(s.needSubject);
    const urgencyVal = clamp(1 - s.daysUntilExam / 14, 0.15, 1.0);
    const existing = demandGroups.get(key);
    if (!existing) {
      demandGroups.set(key, {
        displaySubject: s.needSubject.trim(),
        urgencies: [urgencyVal],
        minDays: s.daysUntilExam,
      });
    } else {
      existing.urgencies.push(urgencyVal);
      existing.minDays = Math.min(existing.minDays, s.daysUntilExam);
    }
  }

  const deserts: SkillDesert[] = [];

  for (const [key, group] of demandGroups.entries()) {
    const activeTutors = activeStudents.filter((s) =>
      s.teachSubjects.some((t) => normalize(t) === key),
    ).length;

    const unmatchedLearners = group.urgencies.length;
    const avgUrgency =
      group.urgencies.reduce((sum, u) => sum + u, 0) / Math.max(1, unmatchedLearners);

    const isResolved = resolvedSubjects.has(key);
    const effectiveTutors = isResolved ? Math.max(activeTutors + 2, 3) : activeTutors;

    const dsi = isResolved
      ? 0.5
      : Math.round(
          (unmatchedLearners / Math.max(1, effectiveTutors)) * (1 + avgUrgency) * 10,
        ) / 10;

    let severity: DesertSeverity = 'MODERATE';
    if (!isResolved && dsi >= 5.0) severity = 'CRITICAL';
    else if (!isResolved && dsi >= 2.5) severity = 'HIGH';

    const recommendation = isResolved
      ? `Bridge Workshop scheduled for ${group.displaySubject} — cohort demand covered.`
      : severity === 'CRITICAL'
        ? `Trigger 1-hour Peer Bridge Clinic for ${group.displaySubject} — ${unmatchedLearners} learners face exams in ${group.minDays} days (${activeTutors} active tutor${activeTutors === 1 ? '' : 's'}).`
        : severity === 'HIGH'
          ? `Recruit 1–2 senior ${group.displaySubject} mentors (+5 GP bonus) before exam week.`
          : `Monitor ${group.displaySubject} queue; current deficit manageable.`;

    const estimatedCohortValueINR = isResolved ? 0 : unmatchedLearners * 500;

    deserts.push({
      subject: group.displaySubject,
      unmatchedLearners: isResolved ? 0 : unmatchedLearners,
      activeTutors: effectiveTutors,
      avgUrgency: Math.round(avgUrgency * 100) / 100,
      minDaysUntilExam: group.minDays,
      dsi,
      severity,
      estimatedCohortValueINR,
      recommendation,
      resolvedByWorkshop: isResolved,
    });
  }

  return deserts.sort((a, b) => {
    if (a.resolvedByWorkshop !== b.resolvedByWorkshop) {
      return a.resolvedByWorkshop ? 1 : -1;
    }
    return b.dsi - a.dsi;
  });
}
