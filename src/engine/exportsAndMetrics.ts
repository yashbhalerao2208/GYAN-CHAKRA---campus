import type {
  ClearingResult,
  EquityMetrics,
  LedgerEntry,
  MicroTask,
  SessionMatchCardData,
  SkillDesert,
  Student,
} from '../types/economy';

export const COACHING_VALUE_PER_HOUR_INR = 500;

/**
 * Escapes RFC-5545 text fields and folds lines exceeding 75 octets cleanly.
 */
function escapeIcsValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [line.slice(0, 75)];
  let idx = 75;
  while (idx < line.length) {
    parts.push(` ${line.slice(idx, idx + 74)}`);
    idx += 74;
  }
  return parts.join('\r\n');
}

function formatUtcIcsDate(iso: string, offsetMinutes = 0): string {
  const parsed = new Date(iso);
  const base = Number.isNaN(parsed.getTime())
    ? new Date('2026-12-08T12:00:00.000Z')
    : parsed;
  const shifted = new Date(base.getTime() + offsetMinutes * 60_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${shifted.getUTCFullYear()}` +
    `${pad(shifted.getUTCMonth() + 1)}` +
    `${pad(shifted.getUTCDate())}T` +
    `${pad(shifted.getUTCHours())}` +
    `${pad(shifted.getUTCMinutes())}` +
    `${pad(shifted.getUTCSeconds())}Z`
  );
}

/**
 * Generates a valid RFC-5545 `.ics` calendar invite string for a matched study session.
 */
export function generateSessionICS(
  match: SessionMatchCardData,
  referenceIso = '2026-12-08T10:00:00.000Z',
): string {
  const dtStamp = formatUtcIcsDate(referenceIso, 0);
  const dtStart = formatUtcIcsDate(referenceIso, 60);
  const dtEnd = formatUtcIcsDate(referenceIso, 120);

  const summary = escapeIcsValue(
    `GyaanChakra Peer Session: ${match.subject} (${match.mentorName} -> ${match.learnerName})`,
  );
  const description = escapeIcsValue(
    `Match ID: ${match.matchId}\nCycle: ${match.cycleLabel}\nAccessibility Mode: ${match.preferredMode}\nLanguages: ${match.bilingualLanguages.join('/')}\nCompatibility Weight: ${match.edge.weight}/100\nSlot: ${match.slotLabel}`,
  );
  const location = escapeIcsValue('NMIET Peer Clearinghouse Pod / Online');

  const rawLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GyaanChakra//Campus Skill Clearinghouse//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${match.matchId}@gyaanchakra.nmiet.edu`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${rawLines.map(foldIcsLine).join('\r\n')}\r\n`;
}

/**
 * Neutralizes CSV formula-injection payloads starting with =, +, -, @, tab, or CR.
 */
export function sanitizeCsvCell(raw: string | number): string {
  const text = String(raw);
  const needsPrefix = /^[=+\-@\t\r]/.test(text);
  const safe = needsPrefix ? `'${text}` : text;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Exports ledger entries to CSV with RFC-4180 quoting and CSV formula-injection neutralization.
 */
export function exportLedgerToCSV(entries: readonly LedgerEntry[]): string {
  const headers = [
    'txId',
    'timestamp',
    'debitAccount',
    'creditAccount',
    'amountCredits',
    'reason',
    'referenceId',
    'prevHash',
    'hash',
  ];
  const rows = entries.map((e) =>
    [
      sanitizeCsvCell(e.txId),
      sanitizeCsvCell(e.timestamp),
      sanitizeCsvCell(e.debitAccount),
      sanitizeCsvCell(e.creditAccount),
      sanitizeCsvCell((e.amountScaled / 100).toFixed(2)),
      sanitizeCsvCell(e.reason),
      sanitizeCsvCell(e.referenceId),
      sanitizeCsvCell(e.prevHash),
      sanitizeCsvCell(e.hash),
    ].join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

export function exportLedgerToJSON(entries: readonly LedgerEntry[]): string {
  return JSON.stringify(entries, null, 2);
}

/**
 * Computes Campus Equity & ₹-Saved Telemetry from students, clearing results, and completed bridge tasks.
 */
export function computeEquityMetrics(
  students: readonly Student[],
  clearingResult: ClearingResult,
  completedTasks: readonly MicroTask[] = [],
  workshopBonusHours = 0,
): EquityMetrics {
  const activeStudents = students.filter((s) => !s.isGhosted);
  const matchedIds = new Set<string>();
  const matchedEdges = [];

  for (const cycle of clearingResult.matchedCycles) {
    cycle.nodeIds.forEach((id) => matchedIds.add(id));
    matchedEdges.push(...cycle.edges);
  }
  for (const chain of clearingResult.altruisticChains) {
    matchedIds.add(chain.tutorId);
    matchedIds.add(chain.learnerId);
    matchedEdges.push(chain.edge);
  }

  const matchedSessionsCount = matchedEdges.length + workshopBonusHours;
  const estimatedCoachingSavedInr = matchedSessionsCount * COACHING_VALUE_PER_HOUR_INR;

  const fyStudents = activeStudents.filter((s) => s.year === 'FY');
  const includedFyCount = fyStudents.filter(
    (fy) =>
      matchedIds.has(fy.id) ||
      completedTasks.some((t) => t.completedByStudentId === fy.id),
  ).length;

  const fyInclusionRatePct =
    fyStudents.length === 0
      ? 0
      : Math.round((includedFyCount / fyStudents.length) * 100);

  const matchedParticipationRatePct =
    activeStudents.length === 0
      ? 0
      : Math.round((matchedIds.size / activeStudents.length) * 100);

  const avgMatchAccessibilityPct =
    matchedEdges.length === 0
      ? 0
      : Math.round(
          (matchedEdges.reduce((sum, e) => sum + e.breakdown.accessibilityScore, 0) /
            matchedEdges.length) *
            100,
        );

  return {
    matchedStudentsCount: matchedIds.size,
    estimatedCoachingSavedInr,
    fyInclusionRatePct,
    matchedParticipationRatePct,
    avgMatchAccessibilityPct,
  };
}

/**
 * Builds plain-language summary for Web Speech API "Read Summary Aloud".
 */
export function buildCampusSpeechSummary(params: {
  metrics: EquityMetrics;
  clearing: ClearingResult;
  deserts: readonly SkillDesert[];
  ledgerValid: boolean;
}): string {
  const { metrics, clearing, deserts, ledgerValid } = params;
  const criticalDeserts = deserts.filter((d) => d.severity === 'CRITICAL');
  const desertNote =
    criticalDeserts.length > 0
      ? `Skill desert alert: ${criticalDeserts.map((d) => d.subject).join(', ')} needs immediate bridge workshop support.`
      : 'No critical skill deserts remain.';

  return [
    `GyaanChakra Campus Clearinghouse summary.`,
    `${metrics.matchedStudentsCount} students matched across ${clearing.matchedCycles.length} multi-hop cycles and ${clearing.altruisticChains.length} altruistic chains.`,
    `Estimated coaching fees saved: ${metrics.estimatedCoachingSavedInr} rupees.`,
    `First-year inclusion rate is ${metrics.fyInclusionRatePct} percent.`,
    `Double-entry hash-chained ledger integrity is ${ledgerValid ? 'verified and balanced' : 'flagged for tamper alert'}.`,
    desertNote,
  ].join(' ');
}
