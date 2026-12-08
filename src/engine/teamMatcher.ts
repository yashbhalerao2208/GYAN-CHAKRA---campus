import type { Student } from '../types/economy';

export interface HackathonSquad {
  id: string;
  squadName: string;
  track: string;
  members: Array<{
    studentId: string;
    name: string;
    department: string;
    year: string;
    role: string;
  }>;
  synergyScore: number;
}

const TRACK_NAMES = [
  'Campus FinTech & Accessibility',
  'Smart Embedded IoT & Energy',
  'AI Study Companion & NLP',
  'CAD & Robotics Automation',
];

function inferRole(student: Student): string {
  const subs = student.teachSubjects.join(' ').toLowerCase();
  if (subs.includes('python') || subs.includes('data structures') || subs.includes('dbms')) {
    return 'Algorithms & Backend';
  }
  if (subs.includes('electrical') || subs.includes('digital') || subs.includes('micro')) {
    return 'Hardware & Embedded';
  }
  if (subs.includes('cad') || subs.includes('mechanics')) {
    return 'CAD & Systems Design';
  }
  return 'Accessibility & Product';
}

/**
 * Deterministically builds balanced 3-student cross-department hackathon squads
 * from the active campus roster, maximizing department & skill diversity.
 */
export function generateCrossDeptSquads(
  students: readonly Student[],
  maxSquads = 4,
): HackathonSquad[] {
  const active = students
    .filter((s) => !s.isGhosted)
    .sort((a, b) => b.reliabilityScore - a.reliabilityScore || a.id.localeCompare(b.id));

  const used = new Set<string>();
  const squads: HackathonSquad[] = [];

  for (let i = 0; i < maxSquads; i += 1) {
    const picked: Student[] = [];
    const usedDepts = new Set<string>();

    for (const cand of active) {
      if (used.has(cand.id)) continue;
      if (picked.length < 3 && !usedDepts.has(cand.department)) {
        picked.push(cand);
        usedDepts.add(cand.department);
        used.add(cand.id);
      }
      if (picked.length === 3) break;
    }

    // Fill remaining slots if fewer than 3 unique depts remain
    if (picked.length < 3) {
      for (const cand of active) {
        if (used.has(cand.id)) continue;
        picked.push(cand);
        used.add(cand.id);
        if (picked.length === 3) break;
      }
    }

    if (picked.length < 3) break;

    const avgRel =
      picked.reduce((s, m) => s + m.reliabilityScore, 0) / picked.length;
    const deptDiversityBonus = new Set(picked.map((p) => p.department)).size * 10;
    const synergyScore = Math.min(100, Math.round(avgRel * 70 + deptDiversityBonus));

    squads.push({
      id: `sq-${i + 1}`,
      squadName: `Chakra Squad #${i + 1}`,
      track: TRACK_NAMES[i % TRACK_NAMES.length]!,
      members: picked.map((m) => ({
        studentId: m.id,
        name: m.name,
        department: m.department,
        year: m.year,
        role: inferRole(m),
      })),
      synergyScore,
    });
  }

  return squads;
}
