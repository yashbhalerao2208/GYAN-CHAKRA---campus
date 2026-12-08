import { describe, expect, it } from 'vitest';
import {
  createSeedSessionHistory,
  createSeedStudents,
  SEED_NOW_MS,
} from '../src/data/seedCampusData';
import {
  evaluateAntiCollusion,
  ONE_DAY_MS,
  SEVEN_DAYS_MS,
} from '../src/engine/antiCollusion';
import type { SessionRecord } from '../src/types/economy';

describe('4-Rule Anti-Collusion & Credit-Farming Guard', () => {
  it('blocks self-trade (giverId === receiverId)', () => {
    const students = createSeedStudents();
    const res = evaluateAntiCollusion({
      giver: students[0]!,
      receiver: students[0]!,
      history: [],
      nowMs: SEED_NOW_MS,
    });
    expect(res.allowed).toBe(false);
    expect(res.violatedRules).toContain('SELF_TRADE_BLOCKED');
  });

  it('blocks 3rd reciprocal session between same pair within 7 days', () => {
    const students = createSeedStudents();
    const history = createSeedSessionHistory(); // Vikram (s10) & Rohan (s11) have 2 sessions in past 3 days
    const res = evaluateAntiCollusion({
      giver: students[9]!,
      receiver: students[10]!,
      history,
      nowMs: SEED_NOW_MS,
    });
    expect(res.allowed).toBe(false);
    expect(res.violatedRules).toContain('PAIRWISE_PING_PONG_LIMIT');
  });

  it('permits legitimate session once the 7-day window expires (with external history)', () => {
    const students = createSeedStudents();
    const oldHistory: SessionRecord[] = [
      {
        id: 'old-1',
        giverId: 's1',
        receiverId: 's2',
        subject: 'Python',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - SEVEN_DAYS_MS - ONE_DAY_MS,
        status: 'COMPLETED',
      },
      {
        id: 'old-2',
        giverId: 's2',
        receiverId: 's1',
        subject: 'Mechanics',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - SEVEN_DAYS_MS - 2 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
      {
        id: 'ext-1',
        giverId: 's1',
        receiverId: 's3',
        subject: 'Python',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 3 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
    ];

    const res = evaluateAntiCollusion({
      giver: students[0]!,
      receiver: students[1]!,
      history: oldHistory,
      nowMs: SEED_NOW_MS,
    });
    expect(res.allowed).toBe(true);
    expect(res.violatedRules).toEqual([]);
  });

  it('blocks sessions when either student reaches the 4.0h 24-hour velocity cap', () => {
    const students = createSeedStudents();
    const heavy24h: SessionRecord[] = [
      {
        id: 'v1',
        giverId: 's1',
        receiverId: 's2',
        subject: 'Python',
        durationHours: 2.0,
        timestampMs: SEED_NOW_MS - 3600_000,
        status: 'COMPLETED',
      },
      {
        id: 'v2',
        giverId: 's1',
        receiverId: 's4',
        subject: 'Python',
        durationHours: 2.0,
        timestampMs: SEED_NOW_MS - 1800_000,
        status: 'COMPLETED',
      },
    ];

    const res = evaluateAntiCollusion({
      giver: students[0]!, // s1 already has 4.0h in past 24h
      receiver: students[4]!,
      history: heavy24h,
      nowMs: SEED_NOW_MS,
    });
    expect(res.allowed).toBe(false);
    expect(res.violatedRules).toContain('DAILY_VELOCITY_CAP');
  });

  it('flags closed 2-node Sybil cluster with >= 3 mutual sessions and 0 external interactions', () => {
    const students = createSeedStudents();
    const sybilHistory: SessionRecord[] = [
      {
        id: 'sy1',
        giverId: 's10',
        receiverId: 's11',
        subject: 'Digital Logic',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 10 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
      {
        id: 'sy2',
        giverId: 's11',
        receiverId: 's10',
        subject: 'Microprocessors',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 9 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
      {
        id: 'sy3',
        giverId: 's10',
        receiverId: 's11',
        subject: 'Digital Logic',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 8 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
    ];

    const res = evaluateAntiCollusion({
      giver: students[9]!,
      receiver: students[10]!,
      history: sybilHistory,
      nowMs: SEED_NOW_MS,
    });
    expect(res.allowed).toBe(false);
    expect(res.violatedRules).toContain('CLOSED_SYBIL_CLUSTER');
  });

  it('passes genuine repeated campus tutoring when students have external partner mix (false-positive check)', () => {
    const students = createSeedStudents();
    const healthyMix: SessionRecord[] = [
      {
        id: 'h1',
        giverId: 's1',
        receiverId: 's3',
        subject: 'Python',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 12 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
      {
        id: 'h2',
        giverId: 's1',
        receiverId: 's7',
        subject: 'Python',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 5 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
      {
        id: 'h3',
        giverId: 's2',
        receiverId: 's1',
        subject: 'Mechanics',
        durationHours: 1,
        timestampMs: SEED_NOW_MS - 3 * ONE_DAY_MS,
        status: 'COMPLETED',
      },
    ];

    const res = evaluateAntiCollusion({
      giver: students[0]!,
      receiver: students[2]!,
      history: healthyMix,
      nowMs: SEED_NOW_MS,
    });
    expect(res.allowed).toBe(true);
    expect(res.violatedRules).toEqual([]);
  });
});
