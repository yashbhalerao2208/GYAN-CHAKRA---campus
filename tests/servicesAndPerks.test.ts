import { describe, expect, it } from 'vitest';
import { createSeedLedger, createSeedStudents, SEED_TIMESTAMP } from '../src/data/seedCampusData';
import { verifyLedgerIntegrity } from '../src/engine/escrowLedger';
import { evaluateDiagnosticQuiz } from '../src/engine/examPractice';
import {
  computeMentorLeaderboard,
  createCampusPerks,
  givePeerKudos,
  redeemCampusPerk,
} from '../src/engine/mentorRewards';
import {
  bookStudyPod,
  createInitialStudyPods,
  releaseStudyPod,
} from '../src/engine/studyPods';

describe('Campus Services Hub: Study Pods, Mentor Rewards & Exam Practice', () => {
  it('books an available study pod, prevents double-booking, and releases cleanly', () => {
    const pods = createInitialStudyPods();
    const booked = bookStudyPod({
      pods,
      podId: 'pod-2',
      slot: 'Thu 6PM',
      bookedByName: 'Riya More',
      subject: 'Basic Electrical',
    });
    expect(booked.success).toBe(true);
    if (!booked.success) return;

    const conflict = bookStudyPod({
      pods: booked.pods,
      podId: 'pod-2',
      slot: 'Thu 7PM',
      bookedByName: 'Om Gaikwad',
      subject: 'Discrete Math',
    });
    expect(conflict.success).toBe(false);

    const released = releaseStudyPod(booked.pods, 'pod-2');
    expect(released.find((p) => p.id === 'pod-2')?.bookedSlot).toBeNull();
  });

  it('computes mentor leaderboard sorted by karmaScore descending', () => {
    const students = createSeedStudents();
    const board = computeMentorLeaderboard(students, { s14: 5, s1: 3 });
    expect(board.length).toBeGreaterThan(5);
    expect(board[0]!.karmaScore).toBeGreaterThanOrEqual(board[1]!.karmaScore);
  });

  it('blocks self-kudos and increments valid peer kudos', () => {
    const selfRes = givePeerKudos({
      fromStudentId: 's1',
      toStudentId: 's1',
      kudosMap: {},
    });
    expect(selfRes.success).toBe(false);

    const okRes = givePeerKudos({
      fromStudentId: 's7',
      toStudentId: 's1',
      kudosMap: { s1: 2 },
    });
    expect(okRes.success).toBe(true);
    if (okRes.success) {
      expect(okRes.kudosMap.s1).toBe(3);
    }
  });

  it('redeems a campus perk via double-entry ledger while preserving hash-chain integrity', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const perks = createCampusPerks();

    const res = redeemCampusPerk({
      students,
      entries,
      studentId: 's1',
      perk: perks[0]!,
      timestamp: SEED_TIMESTAMP,
      txId: 'tx-perk-1',
    });
    expect(res.success).toBe(true);
    if (!res.success) return;

    const aaravAfter = res.students.find((s) => s.id === 's1')!;
    expect(aaravAfter.walletCreditsScaled).toBe(150);
    const integrity = verifyLedgerIntegrity(res.entries);
    expect(integrity.balanced).toBe(true);
    expect(integrity.hashChainValid).toBe(true);
  });

  it('rejects perk redemption when student has insufficient credits', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const perks = createCampusPerks();

    const res = redeemCampusPerk({
      students,
      entries,
      studentId: 's7', // Riya has 0 credits
      perk: perks[1]!,
      timestamp: SEED_TIMESTAMP,
      txId: 'tx-perk-fail',
    });
    expect(res.success).toBe(false);
  });

  it('evaluates diagnostic quiz readiness and identifies weak topics for mentor matching', () => {
    const perfect = evaluateDiagnosticQuiz('Basic Electrical', {
      'q-be-1': 1,
      'q-be-2': 0,
      'q-be-3': 2,
    });
    expect(perfect.readinessPct).toBe(100);
    expect(perfect.weakTopics).toEqual([]);
    expect(perfect.needsMentorMatch).toBe(false);

    const weak = evaluateDiagnosticQuiz('Basic Electrical', {
      'q-be-1': 0,
      'q-be-2': 0,
      'q-be-3': 1,
    });
    expect(weak.readinessPct).toBe(33);
    expect(weak.weakTopics).toContain('KVL & Mesh Analysis');
    expect(weak.weakTopics).toContain('AC Phasors');
    expect(weak.needsMentorMatch).toBe(true);
  });
});
