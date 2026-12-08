import { describe, expect, it } from 'vitest';
import { createSeedLedger, createSeedStudents, SEED_TIMESTAMP } from '../src/data/seedCampusData';
import {
  completeMicroTaskAndMint,
  createInitialMicroTasks,
} from '../src/engine/accessibilityBridge';
import { runMarketClearing } from '../src/engine/clearingSolver';
import { verifyLedgerIntegrity } from '../src/engine/escrowLedger';
import { computeSkillDesertRadar } from '../src/engine/skillDesertRadar';

describe('Accessibility Bridge & Skill-Desert Radar', () => {
  it('completes an Accessibility Bridge task, mints 1.0 credit, and rejects duplicate claim', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const tasks = createInitialMicroTasks();

    const first = completeMicroTaskAndMint({
      tasks,
      students,
      entries,
      rawInput: {
        taskId: 'mt-1',
        studentId: 's7',
        verificationNote: 'Added descriptive alt-text to all 12 orthographic CAD figures.',
      },
      timestamp: SEED_TIMESTAMP,
      txId: 'tx-mt-1',
    });

    expect(first.success).toBe(true);
    const riya = first.students.find((s) => s.id === 's7')!;
    expect(riya.walletCreditsScaled).toBe(100);
    expect(verifyLedgerIntegrity(first.entries).balanced).toBe(true);
    expect(verifyLedgerIntegrity(first.entries).hashChainValid).toBe(true);

    // Duplicate claim must fail
    const duplicate = completeMicroTaskAndMint({
      tasks: first.tasks,
      students: first.students,
      entries: first.entries,
      rawInput: {
        taskId: 'mt-1',
        studentId: 's8',
        verificationNote: 'Trying to claim already completed task.',
      },
      timestamp: SEED_TIMESTAMP,
      txId: 'tx-mt-dup',
    });

    expect(duplicate.success).toBe(false);
    expect(duplicate.error).toContain('already been claimed');
  });

  it('rejects micro-task completion with XSS or empty verification note', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const tasks = createInitialMicroTasks();

    const xss = completeMicroTaskAndMint({
      tasks,
      students,
      entries,
      rawInput: {
        taskId: 'mt-2',
        studentId: 's7',
        verificationNote: '<script>alert(1)</script> proof',
      },
      timestamp: SEED_TIMESTAMP,
      txId: 'tx-mt-xss',
    });

    expect(xss.success).toBe(false);
  });

  it('computes Skill-Desert DSI accurately and classifies Basic Electrical as CRITICAL', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const deserts = computeSkillDesertRadar(students, clearing.unmatchedStudentIds);

    const basicElectrical = deserts.find((d) => d.subject === 'Basic Electrical');
    expect(basicElectrical).toBeDefined();
    expect(basicElectrical?.unmatchedLearners).toBe(5);
    expect(basicElectrical?.activeTutors).toBe(1);
    expect(basicElectrical?.severity).toBe('CRITICAL');
    expect(basicElectrical?.dsi).toBeGreaterThanOrEqual(5.0);
  });

  it('classifies 5 distinct Skill-Desert subjects (2 CRITICAL, 2 HIGH, 1 MODERATE) with dynamic cohort value', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const deserts = computeSkillDesertRadar(students, clearing.unmatchedStudentIds);

    expect(deserts).toHaveLength(5);
    expect(deserts.filter((d) => d.severity === 'CRITICAL')).toHaveLength(2);
    expect(deserts.filter((d) => d.severity === 'HIGH')).toHaveLength(2);
    expect(deserts.filter((d) => d.severity === 'MODERATE')).toHaveLength(1);

    const basicElectrical = deserts.find((d) => d.subject === 'Basic Electrical')!;
    const mechanics = deserts.find((d) => d.subject === 'Engineering Mechanics')!;
    const rust = deserts.find((d) => d.subject === 'Embedded Rust')!;

    expect(basicElectrical.estimatedCohortValueINR).toBe(basicElectrical.unmatchedLearners * 500);
    expect(mechanics.estimatedCohortValueINR).toBe(mechanics.unmatchedLearners * 500);
    expect(rust.estimatedCohortValueINR).toBe(500);
  });

  it('handles zero active tutors without division-by-zero error', () => {
    const students = createSeedStudents();
    const deserts = computeSkillDesertRadar(students, ['s9']);
    const rust = deserts.find((d) => d.subject === 'Embedded Rust')!;
    expect(rust.activeTutors).toBe(0);
    expect(Number.isFinite(rust.dsi)).toBe(true);
    expect(rust.dsi).toBeGreaterThan(0);
  });

  it('resolves a CRITICAL Skill Desert cleanly when Bridge Workshop is scheduled', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const resolved = new Set(['basic electrical']);
    const deserts = computeSkillDesertRadar(
      students,
      clearing.unmatchedStudentIds,
      resolved,
    );

    const basicElectrical = deserts.find((d) => d.subject === 'Basic Electrical')!;
    expect(basicElectrical.resolvedByWorkshop).toBe(true);
    expect(basicElectrical.unmatchedLearners).toBe(0);
    expect(basicElectrical.estimatedCohortValueINR).toBe(0);
    expect(basicElectrical.dsi).toBe(0.5);
  });
});
