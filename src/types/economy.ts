export type YearLevel = 'FY' | 'SY' | 'TY' | 'Final Year';

export type Department = 'Computer' | 'AI&DS' | 'E&TC' | 'Mechanical' | 'Civil' | 'IT';

export type AccessibilityMode =
  | 'Quiet 1-on-1'
  | 'Async Text'
  | 'Screen-Reader Notes'
  | 'Bilingual EN/MR/HI';

export interface Student {
  id: string;
  name: string;
  year: YearLevel;
  department: Department;
  teachSubjects: string[];
  needSubject: string;
  daysUntilExam: number;
  freeSlots: string[];
  preferredMode: AccessibilityMode;
  supportedModes: AccessibilityMode[];
  /** Reliability score in [0.1, 1.0]. */
  reliabilityScore: number;
  /** Integer-scaled credit balance (100 = 1.00 hour-credit = 10 GP). */
  walletCreditsScaled: number;
  friendGroupId?: string;
  languages: string[];
  isGhosted?: boolean;
}

export interface PolicyWeights {
  urgency: number;
  slotOverlap: number;
  accessibility: number;
  reliability: number;
}

export interface EdgeWeightBreakdown {
  urgencyScore: number;
  overlapScore: number;
  accessibilityScore: number;
  reliabilityScore: number;
}

export interface CompatibilityEdge {
  fromId: string;
  toId: string;
  subject: string;
  weight: number;
  breakdown: EdgeWeightBreakdown;
  sharedSlots: string[];
  isAsyncFallback: boolean;
}

export type CycleStatus =
  | 'PROPOSED'
  | 'CONFIRMED'
  | 'ESCROWED'
  | 'SETTLED'
  | 'PATCHED'
  | 'DEGRADED';

export interface ClearingCycle {
  id: string;
  nodeIds: string[];
  edges: CompatibilityEdge[];
  totalWeight: number;
  status: CycleStatus;
}

export interface AltruisticChain {
  id: string;
  tutorId: string;
  learnerId: string;
  subject: string;
  edge: CompatibilityEdge;
  status: 'ESCROWED' | 'SETTLED';
}

export interface ClearingResult {
  edges: CompatibilityEdge[];
  candidateCycles: ClearingCycle[];
  matchedCycles: ClearingCycle[];
  altruisticChains: AltruisticChain[];
  unmatchedStudentIds: string[];
  totalClearingWeight: number;
  solverExecutionMs: number;
  dynamicPrices: Record<string, number>;
}

export interface LedgerEntry {
  txId: string;
  timestamp: string;
  debitAccount: string;
  creditAccount: string;
  /** Strictly positive integer scaled by 100 (e.g., 100 = 1.00 credit, 50 = 0.50 stake). */
  amountScaled: number;
  reason: string;
  prevHash: string;
  hash: string;
  referenceId: string;
}

export interface LedgerIntegrityStatus {
  balanced: boolean;
  hashChainValid: boolean;
  brokenTxId: string | null;
  totalDebitsScaled: number;
  totalCreditsScaled: number;
  transactionCount: number;
}

export interface MicroTask {
  id: string;
  title: string;
  description: string;
  skillTag: string;
  creditRewardScaled: number;
  completedByStudentId: string | null;
  verificationNote: string | null;
  completedAt: string | null;
}

export interface SessionRecord {
  id: string;
  giverId: string;
  receiverId: string;
  subject: string;
  durationHours: number;
  timestampMs: number;
  status: 'COMPLETED' | 'QUARANTINED';
}

export type CollusionRuleCode =
  | 'SELF_TRADE_BLOCKED'
  | 'PAIRWISE_PING_PONG_LIMIT'
  | 'DAILY_VELOCITY_CAP'
  | 'CLOSED_SYBIL_CLUSTER';

export interface CollusionResult {
  allowed: boolean;
  violatedRules: CollusionRuleCode[];
  explanation: string;
  riskScore: number;
}

export interface GhostRecoveryResult {
  status: 'PATCHED_WITH_SUBSTITUTE' | 'DEGRADED_TO_ESCROW_CHAIN';
  ghostId: string;
  substituteId: string | null;
  repairedEdge: CompatibilityEdge | null;
  affectedVictimId: string;
  upstreamHelperId: string;
  updatedStudents: Student[];
  newEntries: LedgerEntry[];
  explanation: string;
}

export type DesertSeverity = 'CRITICAL' | 'HIGH' | 'MODERATE';

export interface SkillDesert {
  subject: string;
  unmatchedLearners: number;
  activeTutors: number;
  avgUrgency: number;
  minDaysUntilExam: number;
  dsi: number;
  severity: DesertSeverity;
  estimatedCohortValueINR: number;
  recommendation: string;
  resolvedByWorkshop: boolean;
}

export interface EquityMetrics {
  matchedStudentsCount: number;
  estimatedCoachingSavedInr: number;
  fyInclusionRatePct: number;
  matchedParticipationRatePct: number;
  avgMatchAccessibilityPct: number;
}

export interface SessionMatchCardData {
  matchId: string;
  cycleLabel: string;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  subject: string;
  edge: CompatibilityEdge;
  preferredMode: AccessibilityMode;
  bilingualLanguages: string[];
  slotLabel: string;
  isAltruistic: boolean;
  settledInLedger: boolean;
  confirmedByPeer: boolean;
}

export type JudgeScenarioId =
  | 'BASELINE'
  | 'EXAM_CRUNCH'
  | 'NODE_GHOSTING'
  | 'CREDIT_FARMING'
  | 'FY_COLD_START';

export type ActiveViewId =
  | 'clearinghouse'
  | 'bridge_ledger'
  | 'skill_radar'
  | 'directory_analytics'
  | 'helpdesk_vault'
  | 'services_hub'
  | 'study_teams';
