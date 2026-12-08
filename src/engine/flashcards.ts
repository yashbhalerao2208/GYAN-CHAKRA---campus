import { z } from 'zod';
import { hasUnsafeXssSignature, sanitizeText } from '../schemas/validation';

export interface Flashcard {
  id: string;
  subject: string;
  front: string;
  back: string;
  mastered: boolean;
}

export const AddFlashcardSchema = z.object({
  subject: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload in subject')
    .transform((v) => sanitizeText(v, 50))
    .refine((v) => v.length >= 2, 'Subject must be at least 2 characters'),
  front: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload in question')
    .transform((v) => sanitizeText(v, 140))
    .refine((v) => v.length >= 5, 'Question must be at least 5 characters'),
  back: z
    .string()
    .refine((v) => !hasUnsafeXssSignature(v), 'Unsafe XSS payload in answer')
    .transform((v) => sanitizeText(v, 220))
    .refine((v) => v.length >= 4, 'Answer must be at least 4 characters'),
});

export function createInitialFlashcards(): Flashcard[] {
  return [
    {
      id: 'fc-1',
      subject: 'Basic Electrical',
      front: 'State Kirchhoff’s Current Law (KCL)',
      back: 'At any node in an electrical circuit, Σ I_in = Σ I_out (conservation of charge).',
      mastered: false,
    },
    {
      id: 'fc-2',
      subject: 'Basic Electrical',
      front: 'Formula for Resonant Frequency f_0 in a Series RLC Circuit',
      back: 'f_0 = 1 / (2π√(LC)), where inductive reactance X_L equals capacitive reactance X_C.',
      mastered: false,
    },
    {
      id: 'fc-3',
      subject: 'Engineering Mechanics',
      front: 'Condition for Static Equilibrium of a 2D Rigid Body',
      back: 'ΣFx = 0, ΣFy = 0, and ΣM_z = 0 about any point in the plane.',
      mastered: false,
    },
    {
      id: 'fc-4',
      subject: 'Data Structures',
      front: 'Time Complexity of Merge Sort (Best / Avg / Worst)',
      back: 'O(n log n) across all three cases; requires O(n) auxiliary space.',
      mastered: true,
    },
    {
      id: 'fc-5',
      subject: 'Discrete Math',
      front: 'Euler’s Formula for Connected Planar Graphs',
      back: 'V - E + F = 2 (Vertices - Edges + Faces = 2).',
      mastered: false,
    },
  ];
}

export function addFlashcard(
  existing: readonly Flashcard[],
  rawInput: unknown,
): { success: true; cards: Flashcard[] } | { success: false; error: string } {
  const parsed = AddFlashcardSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join('; '),
    };
  }
  const card: Flashcard = {
    id: `fc-${existing.length + 1}`,
    ...parsed.data,
    mastered: false,
  };
  return { success: true, cards: [card, ...existing] };
}

export function toggleFlashcardMastered(
  cards: readonly Flashcard[],
  cardId: string,
): Flashcard[] {
  return cards.map((c) => (c.id === cardId ? { ...c, mastered: !c.mastered } : c));
}
