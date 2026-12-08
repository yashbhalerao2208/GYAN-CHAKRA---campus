import { z } from 'zod';
import { DepartmentSchema, hasUnsafeXssSignature, sanitizeText } from '../schemas/validation';
import type { Department } from '../types/economy';

export type EscalationPriority = 'CRITICAL' | 'HIGH' | 'NORMAL';
export type EscalationStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED';

export interface CampusEscalationTicket {
  id: string;
  title: string;
  department: Department;
  priority: EscalationPriority;
  status: EscalationStatus;
  upvotes: number;
  anonymousTag: string;
  detail: string;
}

export const CreateEscalationSchema = z.object({
  title: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload detected in ticket title')
    .transform((v) => sanitizeText(v, 90))
    .refine((v) => v.length >= 5, 'Ticket title must be at least 5 characters'),
  department: DepartmentSchema,
  priority: z.enum(['CRITICAL', 'HIGH', 'NORMAL']),
  detail: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload detected in ticket detail')
    .transform((v) => sanitizeText(v, 220))
    .refine((v) => v.length >= 8, 'Ticket detail must be at least 8 characters'),
});

export function createInitialEscalationTickets(): CampusEscalationTicket[] {
  return [
    {
      id: 'esc-1',
      title: 'Extra Basic Electrical Remedial Lab Before Unit Test',
      department: 'E&TC',
      priority: 'CRITICAL',
      status: 'IN_REVIEW',
      upvotes: 19,
      anonymousTag: 'Anonymous-FY-Cohort',
      detail:
        '5+ FY/TY students need hands-on KVL/Thevenin doubt-clearing before Friday exam.',
    },
    {
      id: 'esc-2',
      title: 'Enable Screen-Reader NVDA Setup on Library Peer Pod #3',
      department: 'Computer',
      priority: 'HIGH',
      status: 'OPEN',
      upvotes: 12,
      anonymousTag: 'Anonymous-Accessibility',
      detail:
        'Requesting headset + high-contrast display profile for Quiet 1-on-1 peer sessions.',
    },
    {
      id: 'esc-3',
      title: 'Bilingual Marathi/Hindi Engineering Mechanics Formula Posters',
      department: 'Mechanical',
      priority: 'NORMAL',
      status: 'RESOLVED',
      upvotes: 9,
      anonymousTag: 'Anonymous-SY-Mech',
      detail:
        'Pinned bilingual FBD & friction checklist in Mechanical Drawing Hall.',
    },
  ];
}

export function submitEscalationTicket(
  existing: readonly CampusEscalationTicket[],
  rawInput: unknown,
):
  | { success: true; tickets: CampusEscalationTicket[] }
  | { success: false; error: string } {
  const parsed = CreateEscalationSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join('; '),
    };
  }

  const ticket: CampusEscalationTicket = {
    id: `esc-${existing.length + 1}`,
    ...parsed.data,
    status: 'OPEN',
    upvotes: 1,
    anonymousTag: `Anonymous-${parsed.data.department}`,
  };

  return {
    success: true,
    tickets: [ticket, ...existing],
  };
}

export function advanceEscalationStatus(
  existing: readonly CampusEscalationTicket[],
  ticketId: string,
): CampusEscalationTicket[] {
  return existing.map((t) => {
    if (t.id !== ticketId) return t;
    const nextStatus: EscalationStatus =
      t.status === 'OPEN'
        ? 'IN_REVIEW'
        : t.status === 'IN_REVIEW'
          ? 'RESOLVED'
          : 'RESOLVED';
    return { ...t, status: nextStatus };
  });
}

export function upvoteEscalationTicket(
  existing: readonly CampusEscalationTicket[],
  ticketId: string,
): CampusEscalationTicket[] {
  return existing.map((t) =>
    t.id === ticketId ? { ...t, upvotes: t.upvotes + 1 } : t,
  );
}
