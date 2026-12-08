import { describe, expect, it } from 'vitest';
import { createSeedLedger, createSeedStudents, SEED_TIMESTAMP } from '../src/data/seedCampusData';
import { runMarketClearing } from '../src/engine/clearingSolver';
import { appendLedgerTx, verifyLedgerIntegrity } from '../src/engine/escrowLedger';
import {
  COACHING_VALUE_PER_HOUR_INR,
  computeEquityMetrics,
  exportLedgerToCSV,
  generateSessionICS,
  sanitizeCsvCell,
} from '../src/engine/exportsAndMetrics';
import { AddRequestSchema, sanitizeText } from '../src/schemas/validation';
import type { SessionMatchCardData } from '../src/types/economy';

describe('Exports, Security Sanitization, Zod Validation & Seed Integrity', () => {
  it('sanitizes HTML tags, script blocks, and dangerous URI schemes via sanitizeText', () => {
    expect(sanitizeText('<script>alert(1)</script><b>Sneha</b>')).toBe('Sneha');
    expect(sanitizeText('javascript:alert(1) Engineering Math')).toBe(
      'alert(1) Engineering Math',
    );
    expect(sanitizeText('Hello\x00\x1f   World')).toBe('Hello World');
  });

  it('rejects XSS payloads, identical teach/need subjects, empty names, and out-of-range exam days', () => {
    const xssAttempt = AddRequestSchema.safeParse({
      name: '<img src=x onerror=alert(1)>',
      year: 'SY',
      department: 'Computer',
      teachSubject: 'Python',
      needSubject: 'DSA',
      daysUntilExam: 3,
      freeSlot: 'Mon 5PM',
      preferredMode: 'Quiet 1-on-1',
    });
    expect(xssAttempt.success).toBe(false);

    const sameSubject = AddRequestSchema.safeParse({
      name: 'Karan Mehta',
      year: 'SY',
      department: 'Computer',
      teachSubject: 'Python',
      needSubject: 'python',
      daysUntilExam: 3,
      freeSlot: 'Mon 5PM',
      preferredMode: 'Quiet 1-on-1',
    });
    expect(sameSubject.success).toBe(false);

    const badDays = AddRequestSchema.safeParse({
      name: 'Karan Mehta',
      year: 'SY',
      department: 'Computer',
      teachSubject: 'Python',
      needSubject: 'DSA',
      daysUntilExam: 99,
      freeSlot: 'Mon 5PM',
      preferredMode: 'Quiet 1-on-1',
    });
    expect(badDays.success).toBe(false);
  });

  it('generates valid RFC-5545 .ics calendar string with CRLF line endings', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const edge = clearing.matchedCycles[0]!.edges[0]!;
    const card: SessionMatchCardData = {
      matchId: 'match-1',
      cycleLabel: 'C1',
      mentorId: edge.fromId,
      mentorName: 'Aarav Kulkarni',
      learnerId: edge.toId,
      learnerName: 'Kabir Joshi',
      subject: edge.subject,
      edge,
      preferredMode: 'Quiet 1-on-1',
      bilingualLanguages: ['English', 'Marathi'],
      slotLabel: 'Wed 5PM',
      isAltruistic: false,
      settledInLedger: false,
      confirmedByPeer: false,
    };

    const ics = generateSessionICS(card, SEED_TIMESTAMP);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('UID:match-1@gyaanchakra.nmiet.edu\r\n');
    expect(ics).toContain('END:VEVENT\r\n');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('neutralizes CSV formula injection payloads (=, +, -, @)', () => {
    expect(sanitizeCsvCell('=SUM(A1:A10)')).toBe('"\'=SUM(A1:A10)"');
    expect(sanitizeCsvCell('+cmd|"/C calc"!A0')).toBe('"\'+cmd|""/C calc""!A0"');
    expect(sanitizeCsvCell('@evil()')).toBe('"\'@evil()"');

    let entries = createSeedLedger(createSeedStudents());
    entries = appendLedgerTx(entries, {
      txId: 'tx-csv',
      timestamp: SEED_TIMESTAMP,
      debitAccount: 'CAMPUS_INCLUSION_TREASURY',
      creditAccount: 'USER:s1',
      amountScaled: 100,
      reason: '=HYPERLINK("http://evil")',
      referenceId: 'csv-test',
    });

    const csv = exportLedgerToCSV(entries);
    expect(csv).toContain('"\'=HYPERLINK(""http://evil"")"');
  });

  it('computes ₹ coaching fees saved and > 0% FY inclusion rate on 24-student seed', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const metrics = computeEquityMetrics(students, clearing, []);
    const matchedEdgesCount =
      clearing.matchedCycles.reduce((s, c) => s + c.edges.length, 0) +
      clearing.altruisticChains.length;

    expect(metrics.estimatedCoachingSavedInr).toBe(
      matchedEdgesCount * COACHING_VALUE_PER_HOUR_INR,
    );
    expect(metrics.matchedStudentsCount).toBe(11);
    expect(metrics.fyInclusionRatePct).toBeGreaterThan(0);
  });

  it('validates 24-student seed campus dataset, clearing, and ledger integrity out of the box', () => {
    const students = createSeedStudents();
    expect(students).toHaveLength(24);
    const entries = createSeedLedger(students);
    const integrity = verifyLedgerIntegrity(entries);
    expect(integrity.balanced).toBe(true);
    expect(integrity.hashChainValid).toBe(true);
  });
});
