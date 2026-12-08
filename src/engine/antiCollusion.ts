import type {
  CollusionResult,
  CollusionRuleCode,
  SessionRecord,
  Student,
} from '../types/economy';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
export const ONE_DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_PAIRWISE_7D_SESSIONS = 2;
export const MAX_DAILY_HOURS = 4.0;
export const SYBIL_MUTUAL_THRESHOLD = 3;

/**
 * Deterministic 4-rule Anti-Collusion & Credit-Farming Guard evaluated before matching or settling:
 * 1. SELF_TRADE_BLOCKED: giverId === receiverId.
 * 2. PAIRWISE_PING_PONG_LIMIT: pair (u, v) completed >= 2 reciprocal sessions in past 7 days.
 * 3. DAILY_VELOCITY_CAP: either student logged >= 4.0 credit-hours in past 24 hours.
 * 4. CLOSED_SYBIL_CLUSTER: 2-node pair has >= 3 mutual sessions and 0 sessions with any other student.
 */
export function evaluateAntiCollusion(params: {
  giver: Student;
  receiver: Student;
  history: readonly SessionRecord[];
  nowMs: number;
  proposedDurationHours?: number;
}): CollusionResult {
  const { giver, receiver, history, nowMs, proposedDurationHours = 1.0 } = params;
  const violatedRules: CollusionRuleCode[] = [];
  const reasons: string[] = [];
  let riskScore = 0;

  // Rule 1: Self-trade blocked
  if (giver.id === receiver.id) {
    violatedRules.push('SELF_TRADE_BLOCKED');
    reasons.push(`Self-trade blocked: ${giver.name} cannot trade credits with themselves.`);
    riskScore += 100;
  }

  const completedHistory = history.filter((s) => s.status === 'COMPLETED');

  // Rule 2: Pairwise 7-day ping-pong limit (>= 2 sessions between u and v in past 7 days)
  const recentPairSessions = completedHistory.filter(
    (s) =>
      nowMs - s.timestampMs <= SEVEN_DAYS_MS &&
      ((s.giverId === giver.id && s.receiverId === receiver.id) ||
        (s.giverId === receiver.id && s.receiverId === giver.id)),
  );

  if (recentPairSessions.length >= MAX_PAIRWISE_7D_SESSIONS) {
    violatedRules.push('PAIRWISE_PING_PONG_LIMIT');
    reasons.push(
      `Pairwise ping-pong limit exceeded: ${giver.name} & ${receiver.name} already completed ${recentPairSessions.length} sessions within 7 days.`,
    );
    riskScore += 45;
  }

  // Rule 3: Daily velocity cap (>= 4.0 credit-hours in past 24 hours for either student)
  const recent24hFor = (studentId: string) =>
    completedHistory
      .filter(
        (s) =>
          nowMs - s.timestampMs <= ONE_DAY_MS &&
          (s.giverId === studentId || s.receiverId === studentId),
      )
      .reduce((sum, s) => sum + s.durationHours, 0);

  const giver24h = recent24hFor(giver.id);
  const receiver24h = recent24hFor(receiver.id);

  if (giver24h >= MAX_DAILY_HOURS || receiver24h >= MAX_DAILY_HOURS) {
    violatedRules.push('DAILY_VELOCITY_CAP');
    reasons.push(
      `Daily 4.0h velocity cap reached (${giver.name}: ${giver24h.toFixed(1)}h, ${receiver.name}: ${receiver24h.toFixed(1)}h in 24h; proposed +${proposedDurationHours.toFixed(1)}h).`,
    );
    riskScore += 35;
  }

  // Rule 4: Closed 2-node Sybil cluster (>= 3 mutual sessions, 0 external partners for both)
  if (giver.id !== receiver.id) {
    const allMutualSessions = completedHistory.filter(
      (s) =>
        (s.giverId === giver.id && s.receiverId === receiver.id) ||
        (s.giverId === receiver.id && s.receiverId === giver.id),
    );

    const hasExternalPartner = (studentId: string, partnerId: string) =>
      completedHistory.some(
        (s) =>
          (s.giverId === studentId && s.receiverId !== partnerId) ||
          (s.receiverId === studentId && s.giverId !== partnerId),
      );

    const giverExternal = hasExternalPartner(giver.id, receiver.id);
    const receiverExternal = hasExternalPartner(receiver.id, giver.id);

    if (
      allMutualSessions.length >= SYBIL_MUTUAL_THRESHOLD &&
      !giverExternal &&
      !receiverExternal
    ) {
      violatedRules.push('CLOSED_SYBIL_CLUSTER');
      reasons.push(
        `Closed Sybil cluster detected: ${giver.name} & ${receiver.name} have ${allMutualSessions.length} mutual sessions and 0 external campus interactions.`,
      );
      riskScore += 50;
    }
  }

  return {
    allowed: violatedRules.length === 0,
    violatedRules,
    explanation:
      reasons.length > 0
        ? reasons.join(' ')
        : 'Passed all 4 anti-collusion & credit-farming security checks.',
    riskScore: Math.min(100, riskScore),
  };
}
