import { describe, expect, it } from 'vitest';
import { createSeedStudents } from '../src/data/seedCampusData';
import { runMarketClearing } from '../src/engine/clearingSolver';
import {
  recordClearingHistoryPoint,
  simulateCampusTick,
  type ClearingHistoryPoint,
} from '../src/engine/liveSimulator';

describe('Live Campus Simulator & Clearing History Sparkline', () => {
  it('generates deterministic NEW_LEARNER event on tick 1', () => {
    const students = createSeedStudents();
    const stepA = simulateCampusTick(students, 1);
    const stepB = simulateCampusTick(students, 1);

    expect(stepA).toEqual(stepB);
    expect(stepA.eventType).toBe('NEW_LEARNER');
    expect(stepA.nextStudents).toHaveLength(students.length + 1);
  });

  it('generates NEW_TUTOR event on tick 2 and integrates cleanly into clearing', () => {
    const students = createSeedStudents();
    const step = simulateCampusTick(students, 2);

    expect(step.eventType).toBe('NEW_TUTOR');
    expect(step.nextStudents).toHaveLength(students.length + 1);
    const res = runMarketClearing(step.nextStudents);
    expect(res.matchedCycles.length).toBeGreaterThanOrEqual(3);
  });

  it('moves an active student exam closer by 2 days on tick 3 (EXAM_CLOSER)', () => {
    const students = createSeedStudents();
    const step = simulateCampusTick(students, 3);

    expect(step.eventType).toBe('EXAM_CLOSER');
    expect(step.nextStudents).toHaveLength(students.length);
    const changed = step.nextStudents.some(
      (s, i) => s.daysUntilExam < students[i]!.daysUntilExam,
    );
    expect(changed).toBe(true);
  });

  it('awards 1.00 Starter Credit to a 0-credit FY student on tick 4 (FY_MICRO_TASK)', () => {
    const students = createSeedStudents();
    const step = simulateCampusTick(students, 4);

    expect(step.eventType).toBe('FY_MICRO_TASK');
    const riya = step.nextStudents.find((s) => s.id === 's7')!;
    expect(riya.walletCreditsScaled).toBe(100);
  });

  it('handles tick 4 fallback cleanly when all FY students already have >= 1.00 credit', () => {
    const funded = createSeedStudents().map((s) =>
      s.year === 'FY' ? { ...s, walletCreditsScaled: 200 } : s,
    );
    const step = simulateCampusTick(funded, 4);
    expect(step.eventType).toBe('FY_MICRO_TASK');
    expect(step.nextStudents).toHaveLength(funded.length + 1);
  });

  it('records bounded ClearingHistoryPoint list for the sparkline', () => {
    let history: ClearingHistoryPoint[] = [];
    for (let i = 0; i < 20; i += 1) {
      history = recordClearingHistoryPoint(
        history,
        {
          tick: i,
          matchedCount: 11 + (i % 3),
          totalWeight: 700 + i * 10,
          solverMs: 0.4,
          coachingSavedINR: 5000 + i * 500,
        },
        16,
      );
    }
    expect(history).toHaveLength(16);
    expect(history[0]?.tick).toBe(4);
    expect(history[15]?.tick).toBe(19);
  });

  it('clamps non-positive tick values safely to tick 1', () => {
    const students = createSeedStudents();
    const stepZero = simulateCampusTick(students, 0);
    const stepOne = simulateCampusTick(students, 1);
    expect(stepZero).toEqual(stepOne);
  });

  it('maintains unique student IDs across 8 consecutive simulation ticks', () => {
    let students = createSeedStudents();
    for (let t = 1; t <= 8; t += 1) {
      students = simulateCampusTick(students, t).nextStudents;
    }
    const ids = students.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
