import { z } from 'zod';
import type { PolicyWeights } from '../types/economy';

const XSS_SIGNATURE_PATTERNS = [
  /<\s*script/i,
  /<\/\s*script\s*>/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /on\w+\s*=/i,
  /<\s*iframe/i,
  /<\s*object/i,
  /<\s*embed/i,
  /<\s*svg[^>]*on\w+/i,
];

/**
 * Checks raw input string against common XSS & script injection signatures.
 */
export function hasUnsafeXssSignature(raw: string): boolean {
  return XSS_SIGNATURE_PATTERNS.some((pattern) => pattern.test(raw));
}

/**
 * Strips HTML tags, dangerous URI schemes, inline event handlers, and ASCII control chars,
 * normalizing whitespace. Pure TypeScript with zero DOM dependency.
 */
export function sanitizeText(raw: string, maxLength = 120): string {
  const stripped = raw
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/(javascript|vbscript|data)\s*:/gi, '')
    .replace(/on\w+\s*=\s*(['"])?[^'"\s>]*\1?/gi, '');

  let noControl = '';
  for (let i = 0; i < stripped.length; i += 1) {
    const code = stripped.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      noControl += stripped[i];
    }
  }

  return noControl.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

const cleanSafeString = (minLen: number, maxLen: number, label: string) =>
  z
    .string()
    .refine((val) => !hasUnsafeXssSignature(val), {
      message: `${label} contains unsafe HTML or script payload`,
    })
    .transform((val) => sanitizeText(val, maxLen))
    .refine((val) => val.length >= minLen, {
      message: `${label} must be at least ${minLen} characters`,
    });

export const YearLevelSchema = z.enum(['FY', 'SY', 'TY', 'Final Year']);
export const DepartmentSchema = z.enum([
  'Computer',
  'AI&DS',
  'E&TC',
  'Mechanical',
  'Civil',
  'IT',
]);
export const AccessibilityModeSchema = z.enum([
  'Quiet 1-on-1',
  'Async Text',
  'Screen-Reader Notes',
  'Bilingual EN/MR/HI',
]);

export const AddRequestSchema = z
  .object({
    name: cleanSafeString(2, 60, 'Student name'),
    year: YearLevelSchema,
    department: DepartmentSchema,
    teachSubject: cleanSafeString(0, 60, 'Teach subject'),
    needSubject: cleanSafeString(2, 60, 'Needed subject'),
    daysUntilExam: z.number().int().min(1).max(30),
    freeSlot: cleanSafeString(2, 40, 'Time slot'),
    preferredMode: AccessibilityModeSchema,
  })
  .refine(
    (data) =>
      data.teachSubject.length === 0 ||
      data.teachSubject.toLowerCase() !== data.needSubject.toLowerCase(),
    {
      message: 'Teach subject and needed subject cannot be identical',
      path: ['needSubject'],
    },
  );

export const MicroTaskProofSchema = z.object({
  taskId: cleanSafeString(2, 40, 'Task ID'),
  studentId: cleanSafeString(2, 40, 'Student ID'),
  verificationNote: cleanSafeString(6, 200, 'Verification proof note'),
});

export const PolicyWeightsSchema = z.object({
  urgency: z.number().min(0).max(100),
  slotOverlap: z.number().min(0).max(100),
  accessibility: z.number().min(0).max(100),
  reliability: z.number().min(0).max(100),
});

export const DEFAULT_POLICY_WEIGHTS: PolicyWeights = {
  urgency: 40,
  slotOverlap: 30,
  accessibility: 20,
  reliability: 10,
};

/**
 * Normalizes arbitrary non-negative policy weights so they sum to 100.
 */
export function normalizePolicyWeights(weights: PolicyWeights): PolicyWeights {
  const parsed = PolicyWeightsSchema.safeParse(weights);
  if (!parsed.success) {
    return { ...DEFAULT_POLICY_WEIGHTS };
  }
  const { urgency, slotOverlap, accessibility, reliability } = parsed.data;
  const total = urgency + slotOverlap + accessibility + reliability;
  if (total <= 0) {
    return { ...DEFAULT_POLICY_WEIGHTS };
  }
  const u = Math.round((urgency / total) * 100);
  const o = Math.round((slotOverlap / total) * 100);
  const a = Math.round((accessibility / total) * 100);
  const r = Math.max(0, 100 - (u + o + a));
  return { urgency: u, slotOverlap: o, accessibility: a, reliability: r };
}

export type AddRequestInput = z.infer<typeof AddRequestSchema>;
export type MicroTaskProofInput = z.infer<typeof MicroTaskProofSchema>;
