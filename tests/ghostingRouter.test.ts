import { describe, expect, it } from 'vitest';
import {
  createSeedLedger,
  createSeedSessionHistory,
  createSeedStudents,
  SEED_NOW_MS,
  SEED_TIMESTAMP,
} from '../src/data/seedCampusData';
import { runMarketClearing } from '../src/engine/clearingSolver';
import { lockCycleEscrow, verifyLedgerIntegrity } from '../src/engine/escrowLedger';
import { resolveGhostingDropout } from '../src/engine/ghostingRouter';

describe('Domino-Ghosting Fallback Re-Router', () => {
  it('patches broken 3-way ring with valid substitute tutor (Tanvi -> Diya)', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const history = createSeedSessionHistory();
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-lock',
    });

    const recovery = resolveGhostingDropout({
      cycle: cycle3,
      ghostId: 's3', // Kabir
      students: locked.students,
      entries: locked.entries,
      sessionHistory: history,
      nowMs: SEED_NOW_MS,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-ghost',
    });

    expect(recovery.status).toBe('PATCHED_WITH_SUBSTITUTE');
    expect(recovery.substituteId).toBe('s6'); // Tanvi
    expect(recovery.repairedEdge?.fromId).toBe('s6');
    expect(recovery.repairedEdge?.toId).toBe('s2'); // Diya
    expect(verifyLedgerIntegrity(recovery.newEntries).balanced).toBe(true);
    expect(verifyLedgerIntegrity(recovery.newEntries).hashChainValid).toBe(true);
  });

  it('degrades cleanly to Escrow-Backed Chain when no substitute exists', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-lock',
    });

    const recovery = resolveGhostingDropout({
      cycle: cycle3,
      ghostId: 's3',
      students: locked.students,
      entries: locked.entries,
      sessionHistory: [],
      nowMs: SEED_NOW_MS,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-deg',
      excludeStudentIds: ['s6'], // Stress mode: no substitute Tanvi
    });

    expect(recovery.status).toBe('DEGRADED_TO_ESCROW_CHAIN');
    expect(recovery.substituteId).toBeNull();
    expect(recovery.repairedEdge).toBeNull();
  });

  it('slashes ghost reliability score by 0.25 clamped at 0.1 floor', () => {
    const students = createSeedStudents().map((s) =>
      s.id === 's3' ? { ...s, reliabilityScore: 0.2 } : s,
    );
    const entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-lock',
    });

    const recovery = resolveGhostingDropout({
      cycle: cycle3,
      ghostId: 's3',
      students: locked.students,
      entries: locked.entries,
      sessionHistory: [],
      nowMs: SEED_NOW_MS,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-floor',
    });

    const ghost = recovery.updatedStudents.find((s) => s.id === 's3')!;
    expect(ghost.reliabilityScore).toBe(0.1);
    expect(ghost.isGhosted).toBe(true);
  });

  it('boosts victim exam urgency when degraded to escrow chain', () => {
    const students = createSeedStudents().map((s) =>
      s.id === 's2' ? { ...s, daysUntilExam: 8 } : s,
    );
    const entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-lock',
    });

    const recovery = resolveGhostingDropout({
      cycle: cycle3,
      ghostId: 's3',
      students: locked.students,
      entries: locked.entries,
      sessionHistory: [],
      nowMs: SEED_NOW_MS,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-urg',
      excludeStudentIds: ['s6'],
    });

    const victim = recovery.updatedStudents.find((s) => s.id === 's2')!;
    expect(victim.daysUntilExam).toBe(3); // 8 - 5 = 3 days (urgency boosted >= +0.35)
  });

  it('refuses to pick a substitute that fails anti-collusion rules', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-lock',
    });

    // Inject 2 recent sessions between Tanvi (s6) and Diya (s2) so Tanvi fails anti-collusion
    const blockedHistory = [
      {
        id: 'col-1',
        giverId: 's6',
        receiverId: 's2',
        subject: 'CAD',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 1000,
        status: 'COMPLETED' as const,
      },
      {
        id: 'col-2',
        giverId: 's2',
        receiverId: 's6',
        subject: 'Mechanics',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 500,
        status: 'COMPLETED' as const,
      },
    ];

    const recovery = resolveGhostingDropout({
      cycle: cycle3,
      ghostId: 's3',
      students: locked.students,
      entries: locked.entries,
      sessionHistory: blockedHistory,
      nowMs: SEED_NOW_MS,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-col',
    });

    expect(recovery.status).toBe('DEGRADED_TO_ESCROW_CHAIN');
    expect(recovery.substituteId).toBeNull();
  });

  it('preserves upstream helper earned credit via compensation', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-lock',
    });

    const aaravInitial = students.find((s) => s.id === 's1')!.walletCreditsScaled;

    const recovery = resolveGhostingDropout({
      cycle: cycle3,
      ghostId: 's3',
      students: locked.students,
      entries: locked.entries,
      sessionHistory: [],
      nowMs: SEED_NOW_MS,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-comp',
    });

    const aaravAfter = recovery.updatedStudents.find((s) => s.id === 's1')!.walletCreditsScaled;
    // Initial 200 - 50 stake + 50 refunded stake + 100 compensation = 300
    expect(aaravAfter).toBe(aaravInitial + 100);
  });
});
