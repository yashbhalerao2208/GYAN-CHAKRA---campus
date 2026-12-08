import { describe, expect, it } from 'vitest';
import { createSeedStudents } from '../src/data/seedCampusData';
import {
  addFlashcard,
  createInitialFlashcards,
  toggleFlashcardMastered,
} from '../src/engine/flashcards';
import { buildCampusStudyPlan } from '../src/engine/studyPlanner';
import { generateCrossDeptSquads } from '../src/engine/teamMatcher';

describe('Study Studio, Exam Planner & Hackathon Squad Matcher', () => {
  it('adds validated flashcards, rejects XSS, and toggles mastery state', () => {
    const cards = createInitialFlashcards();
    const ok = addFlashcard(cards, {
      subject: 'Operating Systems',
      front: 'What are the 4 Coffman conditions for deadlock?',
      back: 'Mutual exclusion, Hold and wait, No preemption, Circular wait.',
    });
    expect(ok.success).toBe(true);
    if (!ok.success) return;

    expect(ok.cards).toHaveLength(cards.length + 1);
    const added = ok.cards[0]!;
    expect(added.mastered).toBe(false);

    const toggled = toggleFlashcardMastered(ok.cards, added.id);
    expect(toggled[0]!.mastered).toBe(true);

    const bad = addFlashcard(cards, {
      subject: 'OS',
      front: '<script>alert(1)</script>Deadlock?',
      back: 'Mutual exclusion',
    });
    expect(bad.success).toBe(false);
  });

  it('builds prioritized exam study plan sorted by nearest exam days', () => {
    const students = createSeedStudents();
    const plan = buildCampusStudyPlan(students);
    expect(plan.length).toBeGreaterThanOrEqual(5);
    expect(plan[0]!.minDaysUntilExam).toBeLessThanOrEqual(plan[1]!.minDaysUntilExam);
    expect(plan[0]!.priority).toBe('URGENT');
  });

  it('generates balanced 3-student cross-department hackathon squads deterministically', () => {
    const students = createSeedStudents();
    const squadsA = generateCrossDeptSquads(students, 4);
    const squadsB = generateCrossDeptSquads(students, 4);

    expect(squadsA).toEqual(squadsB);
    expect(squadsA).toHaveLength(4);
    for (const sq of squadsA) {
      expect(sq.members).toHaveLength(3);
      expect(sq.synergyScore).toBeGreaterThanOrEqual(70);
    }
  });

  it('ensures no student is assigned to multiple hackathon squads', () => {
    const students = createSeedStudents();
    const squads = generateCrossDeptSquads(students, 4);
    const allIds = squads.flatMap((s) => s.members.map((m) => m.studentId));
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it('handles fewer than 3 active students gracefully in squad matcher', () => {
    const two = createSeedStudents().slice(0, 2);
    const squads = generateCrossDeptSquads(two, 2);
    expect(squads).toEqual([]);
  });
});
