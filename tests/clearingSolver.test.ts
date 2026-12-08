import { describe, expect, it } from 'vitest';
import { createSeedStudents } from '../src/data/seedCampusData';
import {
  buildCompatibilityGraph,
  canonicalizeCycle,
  computeCompatibilityEdge,
  enumerateCandidateCycles,
  priceFor,
  runMarketClearing,
  selectVertexDisjointCycles,
} from '../src/engine/clearingSolver';
import type { Student } from '../src/types/economy';

describe('Weighted Market-Clearing Solver', () => {
  it('detects exact 4-way, 3-way, and 2-way barter cycles plus 1 Altruistic Chain on 24-student seed data', () => {
    const students = createSeedStudents();
    const result = runMarketClearing(students);
    const lengths = result.matchedCycles.map((c) => c.nodeIds.length).sort();
    expect(lengths).toEqual([2, 3, 4]);
    expect(result.altruisticChains).toHaveLength(1);
    expect(result.altruisticChains[0]?.learnerId).toBe('s19');
  });

  it('canonicalizes rotated cycles to smallest student ID and deduplicates', () => {
    const students = createSeedStudents();
    const edges = buildCompatibilityGraph(students);
    const candidates = enumerateCandidateCycles(students, edges, 4);
    const keys = candidates.map((c) => c.nodeIds.join('->'));
    expect(new Set(keys).size).toBe(keys.length);

    const rot = canonicalizeCycle(['s3', 's2', 's1'], [edges[0]!, edges[1]!, edges[2]!]);
    expect(rot.nodeIds[0]).toBe('s1');
  });

  it('enforces vertex-disjoint cycle packing with zero double-booking', () => {
    const students = createSeedStudents();
    const result = runMarketClearing(students);
    const seen = new Set<string>();
    for (const cycle of result.matchedCycles) {
      for (const id of cycle.nodeIds) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
      }
    }
  });

  it('shifts optimal match selection when PolicyWeights change between accessibility and urgency', () => {
    const baseStudents: Student[] = [
      {
        id: 'learner',
        name: 'Learner',
        year: 'SY',
        department: 'Computer',
        teachSubjects: ['Math'],
        needSubject: 'DSA',
        daysUntilExam: 2,
        freeSlots: ['Mon 5PM'],
        preferredMode: 'Screen-Reader Notes',
        supportedModes: ['Screen-Reader Notes'],
        reliabilityScore: 0.9,
        walletCreditsScaled: 100,
        languages: ['English'],
      },
      {
        id: 'tutorAcc',
        name: 'Accessible Tutor',
        year: 'TY',
        department: 'Computer',
        teachSubjects: ['DSA'],
        needSubject: 'Math',
        daysUntilExam: 13,
        freeSlots: ['Mon 5PM'],
        preferredMode: 'Screen-Reader Notes',
        supportedModes: ['Screen-Reader Notes'],
        reliabilityScore: 0.6,
        walletCreditsScaled: 100,
        languages: ['English'],
      },
      {
        id: 'tutorUrg',
        name: 'Urgent Tutor',
        year: 'TY',
        department: 'Computer',
        teachSubjects: ['DSA'],
        needSubject: 'Math',
        daysUntilExam: 1,
        freeSlots: ['Mon 5PM'],
        preferredMode: 'Quiet 1-on-1',
        supportedModes: ['Quiet 1-on-1'],
        reliabilityScore: 0.99,
        walletCreditsScaled: 100,
        languages: ['English'],
      },
    ];

    const accessHeavy = runMarketClearing(baseStudents, {
      urgency: 5,
      slotOverlap: 10,
      accessibility: 80,
      reliability: 5,
    });
    expect(accessHeavy.matchedCycles[0]?.nodeIds).toContain('tutorAcc');

    const urgencyHeavy = runMarketClearing(baseStudents, {
      urgency: 85,
      slotOverlap: 5,
      accessibility: 5,
      reliability: 5,
    });
    expect(urgencyHeavy.matchedCycles[0]?.nodeIds).toContain('tutorUrg');
  });

  it('rejects zero time-slot overlap unless both support Async Text', () => {
    const students = createSeedStudents();
    const s1 = { ...students[0]!, freeSlots: ['Mon 5PM'], supportedModes: ['Quiet 1-on-1' as const], preferredMode: 'Quiet 1-on-1' as const };
    const s3 = { ...students[2]!, freeSlots: ['Fri 9PM'], supportedModes: ['Quiet 1-on-1' as const], preferredMode: 'Quiet 1-on-1' as const };
    expect(computeCompatibilityEdge(s1, s3)).toBeNull();

    const s1Async = { ...s1, supportedModes: ['Async Text' as const] };
    const s3Async = { ...s3, supportedModes: ['Async Text' as const] };
    const edge = computeCompatibilityEdge(s1Async, s3Async);
    expect(edge).not.toBeNull();
    expect(edge?.isAsyncFallback).toBe(true);
    expect(edge?.breakdown.overlapScore).toBe(0.75);
  });

  it('handles empty and disconnected student graphs safely', () => {
    const emptyRes = runMarketClearing([]);
    expect(emptyRes.matchedCycles).toEqual([]);
    expect(emptyRes.altruisticChains).toEqual([]);
    expect(emptyRes.totalClearingWeight).toBe(0);

    const disconnected = createSeedStudents().slice(9, 12);
    const discRes = runMarketClearing(disconnected);
    expect(discRes.matchedCycles).toEqual([]);
    expect(discRes.unmatchedStudentIds).toHaveLength(3);
  });

  it('matches 0-teach starter-credit student via Altruistic Credit Chain', () => {
    const students = createSeedStudents().map((s) =>
      s.id === 's7' ? { ...s, walletCreditsScaled: 100 } : s,
    );
    const res = runMarketClearing(students);
    const riyaChain = res.altruisticChains.find((c) => c.learnerId === 's7');
    expect(riyaChain).toBeDefined();
    expect(riyaChain?.subject).toBe('Discrete Math');
  });

  it('returns deterministic edge weights and non-negative execution time', () => {
    const students = createSeedStudents();
    const resA = runMarketClearing(students);
    const resB = runMarketClearing(students);
    expect(resA.totalClearingWeight).toBe(resB.totalClearingWeight);
    expect(resA.matchedCycles.map((c) => c.nodeIds)).toEqual(
      resB.matchedCycles.map((c) => c.nodeIds),
    );
    expect(resA.solverExecutionMs).toBeGreaterThanOrEqual(0);
  });

  it('bounds dynamic skill prices between 0.5x and 2.0x base GP', () => {
    const students = createSeedStudents();
    expect(priceFor('Basic Electrical', students)).toBe(20); // high demand (5) / low supply (1) -> 2.0x = 20 GP
    expect(priceFor('Embedded Rust', students)).toBe(10); // 1 demand / 0 supply -> clamped
    expect(priceFor('Surveying', students)).toBe(5); // 0 demand / 2 supply -> 0.5x = 5 GP
  });

  it('handles greedy packing fallback cleanly when candidate cycles exceed 30', () => {
    const mockCycles = Array.from({ length: 35 }, (_, i) => ({
      id: `C-${i}`,
      nodeIds: [`n${i * 2}`, `n${i * 2 + 1}`],
      edges: [],
      totalWeight: 100 - i,
      status: 'PROPOSED' as const,
    }));
    const packed = selectVertexDisjointCycles(mockCycles);
    expect(packed).toHaveLength(35);
    expect(packed[0]?.totalWeight).toBe(100);
  });
});
