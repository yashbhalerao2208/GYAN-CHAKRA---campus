import { DEFAULT_POLICY_WEIGHTS } from '../schemas/validation';
import type {
  ClearingCycle,
  GhostRecoveryResult,
  LedgerEntry,
  PolicyWeights,
  SessionRecord,
  Student,
} from '../types/economy';
import { evaluateAntiCollusion } from './antiCollusion';
import { computeCompatibilityEdge } from './clearingSolver';
import { penalizeGhostAndCompensate } from './escrowLedger';

export const MIN_SUBSTITUTE_RELIABILITY = 0.6;
export const GHOST_RELIABILITY_PENALTY = 0.25;
export const MIN_RELIABILITY_FLOOR = 0.1;

/**
 * Domino-Ghosting Fallback Re-Router:
 * When ghostId drops out of an active cycle:
 * 1. Slashes ghostId's reliabilityScore by 0.25 (clamped >= 0.1) & executes ledger penalty.
 * 2. Searches remaining pool for a substitute B' (reliability >= 0.6, passes antiCollusion).
 * 3. If found -> PATCHED_WITH_SUBSTITUTE with repaired edge (B' -> victim).
 * 4. If none found -> DEGRADED_TO_ESCROW_CHAIN, preserving upstream helper's credit & boosting victim urgency (+0.35, clamped <= 1.0).
 */
export function resolveGhostingDropout(params: {
  cycle: ClearingCycle;
  ghostId: string;
  students: readonly Student[];
  entries: readonly LedgerEntry[];
  sessionHistory: readonly SessionRecord[];
  nowMs: number;
  timestamp: string;
  txPrefix: string;
  weights?: PolicyWeights;
  excludeStudentIds?: readonly string[];
}): GhostRecoveryResult {
  const {
    cycle,
    ghostId,
    students,
    entries,
    sessionHistory,
    nowMs,
    timestamp,
    txPrefix,
    weights = DEFAULT_POLICY_WEIGHTS,
    excludeStudentIds = [],
  } = params;

  const outgoingEdge = cycle.edges.find((e) => e.fromId === ghostId);
  const incomingEdge = cycle.edges.find((e) => e.toId === ghostId);

  const affectedVictimId = outgoingEdge?.toId ?? cycle.nodeIds.find((id) => id !== ghostId) ?? ghostId;
  const upstreamHelperId =
    incomingEdge?.fromId ?? cycle.nodeIds.find((id) => id !== ghostId && id !== affectedVictimId) ?? ghostId;

  // Step 1: Slash ghost reliability clamped >= 0.1 & mark ghosted
  let updatedStudents = students.map((s) =>
    s.id === ghostId
      ? {
          ...s,
          isGhosted: true,
          reliabilityScore: Math.max(
            MIN_RELIABILITY_FLOOR,
            Math.round((s.reliabilityScore - GHOST_RELIABILITY_PENALTY) * 100) / 100,
          ),
        }
      : { ...s },
  );

  // Execute double-entry penalty & upstream helper compensation + non-ghost stake refund
  const penaltyResult = penalizeGhostAndCompensate({
    entries,
    students: updatedStudents,
    ghostId,
    upstreamHelperId,
    victimId: affectedVictimId,
    cycleId: cycle.id,
    timestamp,
    txPrefix,
  });
  updatedStudents = penaltyResult.students;

  const victim = updatedStudents.find((s) => s.id === affectedVictimId);
  const ghost = updatedStudents.find((s) => s.id === ghostId);
  const upstream = updatedStudents.find((s) => s.id === upstreamHelperId);

  const excludedSet = new Set<string>([ghostId, affectedVictimId, ...excludeStudentIds]);

  // Step 2: Search for valid substitute tutor B' with reliability >= 0.6 & passing anti-collusion
  let substitute: Student | null = null;
  let repairedEdge = null;

  if (victim) {
    const candidates = updatedStudents
      .filter(
        (cand) =>
          !cand.isGhosted &&
          !excludedSet.has(cand.id) &&
          cand.reliabilityScore >= MIN_SUBSTITUTE_RELIABILITY,
      )
      .sort((a, b) => {
        if (b.reliabilityScore !== a.reliabilityScore) {
          return b.reliabilityScore - a.reliabilityScore;
        }
        return a.id.localeCompare(b.id);
      });

    for (const cand of candidates) {
      const edge = computeCompatibilityEdge(cand, victim, weights);
      if (!edge) continue;

      const collusion = evaluateAntiCollusion({
        giver: cand,
        receiver: victim,
        history: sessionHistory,
        nowMs,
      });
      if (!collusion.allowed) continue;

      substitute = cand;
      repairedEdge = edge;
      break;
    }
  }

  if (substitute && repairedEdge && victim) {
    return {
      status: 'PATCHED_WITH_SUBSTITUTE',
      ghostId,
      substituteId: substitute.id,
      repairedEdge,
      affectedVictimId,
      upstreamHelperId,
      updatedStudents,
      newEntries: penaltyResult.entries,
      explanation: `Chain repaired: ${ghost?.name ?? ghostId} ghosted (reliability slashed, 0.50 stake forfeited, ${upstream?.name ?? upstreamHelperId} compensated 1.00 credit). Substitute ${substitute.name} now teaches ${repairedEdge.subject} to ${victim.name}.`,
    };
  }

  // Step 4: No substitute -> DEGRADED_TO_ESCROW_CHAIN & boost victim exam urgency by +0.35 (clamped <= 1.0)
  if (victim) {
    // U(v) = clamp(1 - daysUntilExam / 14, 0.15, 1.0). Reducing daysUntilExam by 5 adds >= 0.357, clamped at 0 days (U = 1.0).
    updatedStudents = updatedStudents.map((s) =>
      s.id === victim.id
        ? { ...s, daysUntilExam: Math.max(0, s.daysUntilExam - 5) }
        : s,
    );
  }

  return {
    status: 'DEGRADED_TO_ESCROW_CHAIN',
    ghostId,
    substituteId: null,
    repairedEdge: null,
    affectedVictimId,
    upstreamHelperId,
    updatedStudents,
    newEntries: penaltyResult.entries,
    explanation: `Degraded to Escrow-Backed Chain: No substitute available for ${victim?.needSubject ?? 'subject'}. ${upstream?.name ?? upstreamHelperId}'s earned credit is preserved (+1.00 compensation) and ${victim?.name ?? affectedVictimId}'s exam urgency was boosted for priority next-round matching.`,
  };
}
