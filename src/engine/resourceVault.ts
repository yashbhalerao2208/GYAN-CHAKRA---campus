import { z } from 'zod';
import { AccessibilityModeSchema, hasUnsafeXssSignature, sanitizeText } from '../schemas/validation';
import type { AccessibilityMode } from '../types/economy';

export interface StudyResource {
  id: string;
  title: string;
  subject: string;
  contributorName: string;
  accessMode: AccessibilityMode;
  summary: string;
  upvotes: number;
}

export const AddResourceSchema = z.object({
  title: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload detected in title')
    .transform((v) => sanitizeText(v, 80))
    .refine((v) => v.length >= 4, 'Title must be at least 4 characters'),
  subject: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload detected in subject')
    .transform((v) => sanitizeText(v, 50))
    .refine((v) => v.length >= 2, 'Subject must be at least 2 characters'),
  contributorName: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload detected in name')
    .transform((v) => sanitizeText(v, 50))
    .refine((v) => v.length >= 2, 'Contributor name must be at least 2 characters'),
  accessMode: AccessibilityModeSchema,
  summary: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload detected in summary')
    .transform((v) => sanitizeText(v, 220))
    .refine((v) => v.length >= 10, 'Summary must be at least 10 characters'),
});

export function createInitialStudyResources(): StudyResource[] {
  return [
    {
      id: 'res-1',
      title: 'KVL, KCL & Thevenin 1-Page Exam Checklist',
      subject: 'Basic Electrical',
      contributorName: 'Sneha Chavan (Final Year)',
      accessMode: 'Bilingual EN/MR/HI',
      summary:
        'Step-by-step loop sign convention + bilingual Marathi/Hindi intuition tips for Unit Test 1.',
      upvotes: 18,
    },
    {
      id: 'res-2',
      title: 'Free-Body Diagram (FBD) & Truss Shortcut Guide',
      subject: 'Engineering Mechanics',
      contributorName: 'Diya Deshmukh (SY Mech)',
      accessMode: 'Screen-Reader Notes',
      summary:
        'Structured Markdown breakdown of equilibrium equations and friction direction rules.',
      upvotes: 14,
    },
    {
      id: 'res-3',
      title: 'Orthographic Projection Alt-Text & CAD Layer Rules',
      subject: 'Engineering Graphics (CAD)',
      contributorName: 'Riya More (FY Comp)',
      accessMode: 'Screen-Reader Notes',
      summary:
        'Accessible first-angle vs third-angle projection guide curated via Accessibility Bridge.',
      upvotes: 11,
    },
    {
      id: 'res-4',
      title: 'Python & DSA Sliding Window + HashMap Patterns',
      subject: 'Data Structures',
      contributorName: 'Aarav Kulkarni (TY Comp)',
      accessMode: 'Async Text',
      summary:
        '12 high-frequency campus coding patterns with time/space complexity flashcards.',
      upvotes: 16,
    },
  ];
}

export function addStudyResource(
  existing: readonly StudyResource[],
  rawInput: unknown,
): { success: true; resources: StudyResource[] } | { success: false; error: string } {
  const parsed = AddResourceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join('; '),
    };
  }

  const next: StudyResource = {
    id: `res-${existing.length + 1}`,
    ...parsed.data,
    upvotes: 1,
  };

  return {
    success: true,
    resources: [next, ...existing],
  };
}

export function upvoteStudyResource(
  existing: readonly StudyResource[],
  resourceId: string,
): StudyResource[] {
  return existing.map((r) =>
    r.id === resourceId ? { ...r, upvotes: r.upvotes + 1 } : r,
  );
}
