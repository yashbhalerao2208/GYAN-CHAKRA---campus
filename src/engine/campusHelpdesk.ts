import { sanitizeText } from '../schemas/validation';
import type { ClearingResult, EquityMetrics, SkillDesert } from '../types/economy';

export interface HelpdeskRule {
  id: string;
  intent: string;
  keywords: string[];
  sampleQuestion: string;
  buildAnswer: (ctx: {
    clearing: ClearingResult;
    metrics: EquityMetrics;
    deserts: readonly SkillDesert[];
  }) => string;
}

export interface HelpdeskResponse {
  ruleId: string;
  intent: string;
  confidencePct: number;
  answer: string;
  matchedTerms: string[];
}

const STOP_WORDS = new Set([
  'the',
  'is',
  'a',
  'an',
  'how',
  'what',
  'why',
  'do',
  'i',
  'to',
  'in',
  'on',
  'for',
  'of',
  'and',
  'can',
  'does',
  'my',
  'we',
]);

function tokenize(text: string): string[] {
  return sanitizeText(text, 240)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export const CAMPUS_HELPDESK_RULES: HelpdeskRule[] = [
  {
    id: 'rule-clearing',
    intent: 'Multi-Hop Skill Clearing',
    keywords: [
      'cycle',
      'clearing',
      'match',
      'barter',
      'double',
      'coincidence',
      'algorithm',
      'weights',
      'how',
    ],
    sampleQuestion: 'How does GyaanChakra match students without 1-on-1 swaps?',
    buildAnswer: ({ clearing, metrics }) =>
      `GyaanChakra uses a weighted market-clearing solver (kidney-exchange style) to find 2-way, 3-way, and 4-way barter cycles. Currently ${clearing.matchedCycles.length} cycles and ${clearing.altruisticChains.length} Altruistic Chain are active, matching ${metrics.matchedStudentsCount} students (${metrics.matchedParticipationRatePct}%) in ${clearing.solverExecutionMs} ms.`,
  },
  {
    id: 'rule-fy',
    intent: 'First-Year Cold Start & Bridge',
    keywords: [
      'first',
      'year',
      'fy',
      'cold',
      'start',
      'credit',
      'starter',
      'micro',
      'task',
      'bridge',
      'altruistic',
    ],
    sampleQuestion: 'How can First-Year students learn if they have no senior subjects to teach?',
    buildAnswer: ({ metrics }) =>
      `First-Year students complete verified Accessibility Bridge micro-tasks (CAD alt-text, dyslexia-friendly notes, WCAG audits, bilingual glossaries) to mint 1.00 Starter Credit from CAMPUS_INCLUSION_TREASURY and unlock Altruistic Tutoring Chains. Current FY Inclusion Rate is ${metrics.fyInclusionRatePct}%.`,
  },
  {
    id: 'rule-ghosting',
    intent: 'Ghosting Recovery & Stake Penalty',
    keywords: [
      'ghost',
      'ghosting',
      'drop',
      'dropout',
      'cancel',
      'absent',
      'substitute',
      'patch',
      'refund',
    ],
    sampleQuestion: 'What happens if a peer ghosts after I already taught them?',
    buildAnswer: () =>
      `Every cycle participant locks a 0.50 reliability stake in ESCROW_HOLD. If a student ghosts, their reliability drops by 0.25, their 0.50 stake is forfeited to PLATFORM_RESERVE, the upstream helper receives 1.00 credit compensation, and the Domino-Ghosting Re-Router patches the chain with a vetted substitute (or boosts victim exam urgency).`,
  },
  {
    id: 'rule-fraud',
    intent: 'Anti-Collusion & Hash-Chained Ledger',
    keywords: [
      'fraud',
      'fake',
      'farm',
      'farming',
      'collusion',
      'sybil',
      'tamper',
      'hash',
      'ledger',
      'security',
    ],
    sampleQuestion: 'How are fake credits and friend-ring farming prevented?',
    buildAnswer: () =>
      `Our 4-rule Anti-Collusion Guard blocks self-trades, >2 reciprocal sessions within 7 days, >=4.0h daily velocity, and closed 2-node Sybil clusters. Every transaction is integer-scaled and linked in a cyrb53 hash-chained double-entry ledger (Debits === Credits).`,
  },
  {
    id: 'rule-deserts',
    intent: 'Skill-Desert Radar & Exam Bottlenecks',
    keywords: [
      'desert',
      'exam',
      'urgent',
      'hod',
      'radar',
      'electrical',
      'mechanics',
      'workshop',
      'bottleneck',
      'price',
      'gp',
    ],
    sampleQuestion: 'Which campus subjects currently have critical exam bottlenecks?',
    buildAnswer: ({ deserts }) => {
      const critical = deserts.filter((d) => d.severity === 'CRITICAL' && !d.resolvedByWorkshop);
      if (critical.length === 0) {
        return 'All monitored subjects currently have resolved or manageable peer tutor coverage.';
      }
      const list = critical
        .map((d) => `${d.subject} (DSI ${d.dsi}, ${d.unmatchedLearners} waiting)`)
        .join('; ');
      return `Critical Skill Deserts detected on the HOD Radar: ${list}. Clubs can trigger a 1-click Bridge Workshop to cover cohort demand.`;
    },
  },
];

/**
 * Deterministic Hybrid Rule-Based + Token-Similarity Campus Helpdesk Matcher.
 * Zero external API calls, zero randomness, XSS-sanitized input.
 */
export function queryCampusHelpdesk(params: {
  query: string;
  clearing: ClearingResult;
  metrics: EquityMetrics;
  deserts: readonly SkillDesert[];
}): HelpdeskResponse {
  const cleanQuery = sanitizeText(params.query, 240);
  const tokens = tokenize(cleanQuery);

  if (tokens.length === 0) {
    return {
      ruleId: 'fallback-empty',
      intent: 'Campus Helpdesk Guide',
      confidencePct: 40,
      answer:
        'Ask about multi-hop clearing, First-Year starter credits, ghosting protection, anti-collusion security, or current exam Skill Deserts.',
      matchedTerms: [],
    };
  }

  let bestRule = CAMPUS_HELPDESK_RULES[0]!;
  let bestScore = -1;
  let bestMatches: string[] = [];

  for (const rule of CAMPUS_HELPDESK_RULES) {
    const keywordSet = new Set(rule.keywords);
    const matched = tokens.filter((t) => keywordSet.has(t));
    // Hybrid similarity: matched keyword count + Jaccard overlap
    const unionSize = new Set([...tokens, ...rule.keywords]).size;
    const jaccard = matched.length / Math.max(1, unionSize);
    const score = matched.length * 2 + jaccard * 5;

    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
      bestMatches = Array.from(new Set(matched));
    }
  }

  if (bestMatches.length === 0) {
    return {
      ruleId: 'fallback-unmatched',
      intent: 'General Campus Guidance',
      confidencePct: 35,
      answer: `No exact rule matched "${cleanQuery}". You can explore the 4 Judge Scenarios, inspect the HOD Skill-Desert Radar, or ask about cycles, FY starter credits, ghosting, or ledger integrity.`,
      matchedTerms: [],
    };
  }

  const confidencePct = Math.min(98, 52 + bestMatches.length * 14);
  return {
    ruleId: bestRule.id,
    intent: bestRule.intent,
    confidencePct,
    answer: bestRule.buildAnswer({
      clearing: params.clearing,
      metrics: params.metrics,
      deserts: params.deserts,
    }),
    matchedTerms: bestMatches,
  };
}
