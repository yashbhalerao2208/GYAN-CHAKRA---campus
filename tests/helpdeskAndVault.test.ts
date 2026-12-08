import { describe, expect, it } from 'vitest';
import { createSeedStudents } from '../src/data/seedCampusData';
import {
  advanceEscalationStatus,
  createInitialEscalationTickets,
  submitEscalationTicket,
  upvoteEscalationTicket,
} from '../src/engine/academicEscalation';
import { queryCampusHelpdesk } from '../src/engine/campusHelpdesk';
import { runMarketClearing } from '../src/engine/clearingSolver';
import { computeEquityMetrics } from '../src/engine/exportsAndMetrics';
import {
  addStudyResource,
  createInitialStudyResources,
  upvoteStudyResource,
} from '../src/engine/resourceVault';
import { computeSkillDesertRadar } from '../src/engine/skillDesertRadar';

describe('Campus Helpdesk, Resource Vault & Academic Escalation', () => {
  it('matches First-Year cold start queries with high confidence', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const metrics = computeEquityMetrics(students, clearing, []);
    const deserts = computeSkillDesertRadar(students, clearing.unmatchedStudentIds);

    const res = queryCampusHelpdesk({
      query: 'How do first year students earn starter credits?',
      clearing,
      metrics,
      deserts,
    });

    expect(res.ruleId).toBe('rule-fy');
    expect(res.confidencePct).toBeGreaterThanOrEqual(70);
    expect(res.answer).toContain('CAMPUS_INCLUSION_TREASURY');
  });

  it('matches Skill Desert / exam bottleneck queries dynamically', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const metrics = computeEquityMetrics(students, clearing, []);
    const deserts = computeSkillDesertRadar(students, clearing.unmatchedStudentIds);

    const res = queryCampusHelpdesk({
      query: 'Which exam subjects have critical desert bottlenecks?',
      clearing,
      metrics,
      deserts,
    });

    expect(res.ruleId).toBe('rule-deserts');
    expect(res.answer).toContain('Basic Electrical');
  });

  it('handles empty or unknown queries safely without throwing', () => {
    const students = createSeedStudents();
    const clearing = runMarketClearing(students);
    const metrics = computeEquityMetrics(students, clearing, []);
    const deserts = computeSkillDesertRadar(students, clearing.unmatchedStudentIds);

    const empty = queryCampusHelpdesk({
      query: '   ',
      clearing,
      metrics,
      deserts,
    });
    expect(empty.ruleId).toBe('fallback-empty');

    const unknown = queryCampusHelpdesk({
      query: 'quantum teleportation cafetaria',
      clearing,
      metrics,
      deserts,
    });
    expect(unknown.ruleId).toBe('fallback-unmatched');
  });

  it('adds validated study resources and rejects XSS payloads', () => {
    const initial = createInitialStudyResources();
    const valid = addStudyResource(initial, {
      title: 'DBMS Normalization 3NF & BCNF Cheat Sheet',
      subject: 'DBMS',
      contributorName: 'Ananya Deshpande',
      accessMode: 'Screen-Reader Notes',
      summary: 'Clean bulleted decomposition steps with primary key examples.',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.resources).toHaveLength(initial.length + 1);
    }

    const xss = addStudyResource(initial, {
      title: '<script>alert(1)</script>Bad',
      subject: 'DBMS',
      contributorName: 'Attacker',
      accessMode: 'Async Text',
      summary: 'Valid summary text here.',
    });
    expect(xss.success).toBe(false);
  });

  it('upvotes a study resource cleanly', () => {
    const initial = createInitialStudyResources();
    const next = upvoteStudyResource(initial, 'res-1');
    expect(next[0]!.upvotes).toBe(initial[0]!.upvotes + 1);
  });

  it('submits anonymous escalation tickets, rejects XSS, and advances status', () => {
    const initial = createInitialEscalationTickets();
    const valid = submitEscalationTicket(initial, {
      title: 'Add quiet pod acoustic divider in Library',
      department: 'Computer',
      priority: 'HIGH',
      detail: 'Helps Quiet 1-on-1 learners focus during peak evening slots.',
    });
    expect(valid.success).toBe(true);
    if (!valid.success) return;

    const created = valid.tickets[0]!;
    expect(created.status).toBe('OPEN');
    expect(created.anonymousTag).toBe('Anonymous-Computer');

    const inReview = advanceEscalationStatus(valid.tickets, created.id);
    expect(inReview[0]!.status).toBe('IN_REVIEW');

    const resolved = advanceEscalationStatus(inReview, created.id);
    expect(resolved[0]!.status).toBe('RESOLVED');

    const upvoted = upvoteEscalationTicket(resolved, created.id);
    expect(upvoted[0]!.upvotes).toBe(2);

    const xss = submitEscalationTicket(initial, {
      title: '<img src=x onerror=alert(1)>',
      department: 'IT',
      priority: 'NORMAL',
      detail: 'Valid detail text here.',
    });
    expect(xss.success).toBe(false);
  });
});
