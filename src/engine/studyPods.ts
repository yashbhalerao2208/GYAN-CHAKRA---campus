import { sanitizeText } from '../schemas/validation';

export interface StudyPod {
  id: string;
  name: string;
  building: string;
  capacity: number;
  accessibilityFeatures: string[];
  bookedSlot: string | null;
  bookedByName: string | null;
  subject: string | null;
}

export function createInitialStudyPods(): StudyPod[] {
  return [
    {
      id: 'pod-1',
      name: 'Library Quiet Pod A',
      building: 'Central Library • Floor 2',
      capacity: 2,
      accessibilityFeatures: ['Acoustic Booth', 'Quiet 1-on-1', 'Adjustable Desk'],
      bookedSlot: 'Mon 5PM',
      bookedByName: 'Aarav Kulkarni & Kabir Joshi',
      subject: 'Python',
    },
    {
      id: 'pod-2',
      name: 'Accessibility Tech Pod #3',
      building: 'Central Library • Floor 1',
      capacity: 3,
      accessibilityFeatures: ['Screen-Reader Workstation', 'Wheelchair Accessible', 'High-Contrast Display'],
      bookedSlot: null,
      bookedByName: null,
      subject: null,
    },
    {
      id: 'pod-3',
      name: 'E&TC Circuits Bench 204',
      building: 'Academic Block B • Room 204',
      capacity: 6,
      accessibilityFeatures: ['Oscilloscope & Multimeter', 'Bilingual Formula Chart'],
      bookedSlot: null,
      bookedByName: null,
      subject: null,
    },
    {
      id: 'pod-4',
      name: 'Turing Seminar Sprint Room',
      building: 'CS/IT Wing • Floor 3',
      capacity: 12,
      accessibilityFeatures: ['Projector + Captions', 'Wheelchair Accessible', 'Whiteboard'],
      bookedSlot: null,
      bookedByName: null,
      subject: null,
    },
  ];
}

export function bookStudyPod(params: {
  pods: readonly StudyPod[];
  podId: string;
  slot: string;
  bookedByName: string;
  subject: string;
}): { success: true; pods: StudyPod[] } | { success: false; error: string } {
  const cleanSlot = sanitizeText(params.slot, 30);
  const cleanName = sanitizeText(params.bookedByName, 60);
  const cleanSubject = sanitizeText(params.subject, 60);

  if (cleanSlot.length < 3 || cleanName.length < 2 || cleanSubject.length < 2) {
    return { success: false, error: 'Pod booking requires valid slot, student name, and subject.' };
  }

  const target = params.pods.find((p) => p.id === params.podId);
  if (!target) {
    return { success: false, error: `Study pod "${params.podId}" not found.` };
  }

  if (target.bookedSlot !== null) {
    return {
      success: false,
      error: `${target.name} is already reserved for ${target.bookedSlot} (${target.subject}). Release it first.`,
    };
  }

  return {
    success: true,
    pods: params.pods.map((p) =>
      p.id === params.podId
        ? { ...p, bookedSlot: cleanSlot, bookedByName: cleanName, subject: cleanSubject }
        : p,
    ),
  };
}

export function releaseStudyPod(pods: readonly StudyPod[], podId: string): StudyPod[] {
  return pods.map((p) =>
    p.id === podId
      ? { ...p, bookedSlot: null, bookedByName: null, subject: null }
      : p,
  );
}
