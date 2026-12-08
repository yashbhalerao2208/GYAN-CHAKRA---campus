import type {
  AltruisticChain,
  ClearingCycle,
  LedgerEntry,
  LedgerIntegrityStatus,
  Student,
} from '../types/economy';

export const CAMPUS_INCLUSION_TREASURY = 'CAMPUS_INCLUSION_TREASURY';
export const ESCROW_HOLD_ACCOUNT = 'ESCROW_HOLD';
export const PLATFORM_RESERVE_ACCOUNT = 'PLATFORM_RESERVE';
export const QUARANTINE_ACCOUNT = 'QUARANTINE';
export const GENESIS_PREV_HASH = 'GENESIS_GYAANCHAKRA_0000';

export const STAKE_SCALED = 50; // 0.50 reliability stake
export const FULL_CREDIT_SCALED = 100; // 1.00 study credit (10 GP)

export function userAccount(studentId: string): string {
  return `USER:${studentId}`;
}

/**
 * Deterministic pure-TS cyrb53 64-bit hex digest for hash-chain tamper detection.
 */
export function computeDeterministicHash(payload: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < payload.length; i += 1) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const partA = (h2 >>> 0).toString(16).padStart(8, '0');
  const partB = (h1 >>> 0).toString(16).padStart(8, '0');
  return `${partA}${partB}`;
}

function buildEntryHash(
  prevHash: string,
  txId: string,
  timestamp: string,
  debitAccount: string,
  creditAccount: string,
  amountScaled: number,
  reason: string,
): string {
  const canonical = `${prevHash}|${txId}|${timestamp}|${debitAccount}|${creditAccount}|${amountScaled}|${reason}`;
  return computeDeterministicHash(canonical);
}

/**
 * Appends a single double-entry hash-chained transaction.
 * Enforces positive integer amountScaled and distinct debit/credit accounts.
 */
export function appendLedgerTx(
  existing: readonly LedgerEntry[],
  params: {
    txId: string;
    timestamp: string;
    debitAccount: string;
    creditAccount: string;
    amountScaled: number;
    reason: string;
    referenceId: string;
  },
): LedgerEntry[] {
  const { amountScaled, debitAccount, creditAccount } = params;
  if (!Number.isInteger(amountScaled) || amountScaled <= 0) {
    throw new Error(`Ledger amountScaled must be a positive integer; received ${amountScaled}`);
  }
  if (!debitAccount || !creditAccount || debitAccount === creditAccount) {
    throw new Error('Ledger transaction requires distinct non-empty debit and credit accounts');
  }

  const prevHash =
    existing.length === 0 ? GENESIS_PREV_HASH : existing[existing.length - 1]!.hash;

  const hash = buildEntryHash(
    prevHash,
    params.txId,
    params.timestamp,
    debitAccount,
    creditAccount,
    amountScaled,
    params.reason,
  );

  return [
    ...existing,
    {
      txId: params.txId,
      timestamp: params.timestamp,
      debitAccount,
      creditAccount,
      amountScaled,
      reason: params.reason,
      prevHash,
      hash,
      referenceId: params.referenceId,
    },
  ];
}

/**
 * Computes net positions for all accounts:
 * position(acc) = sum(credits) - sum(debits).
 */
export function computeAccountBalances(
  entries: readonly LedgerEntry[],
): Map<string, number> {
  const balances = new Map<string, number>();
  for (const entry of entries) {
    balances.set(
      entry.debitAccount,
      (balances.get(entry.debitAccount) ?? 0) - entry.amountScaled,
    );
    balances.set(
      entry.creditAccount,
      (balances.get(entry.creditAccount) ?? 0) + entry.amountScaled,
    );
  }
  return balances;
}

/**
 * Verifies BOTH zero-sum double-entry invariant (sum(Debits) === sum(Credits), trial balance == 0)
 * AND complete hash-chain continuity from genesis block onward.
 */
export function verifyLedgerIntegrity(
  entries: readonly LedgerEntry[],
): LedgerIntegrityStatus {
  let totalDebitsScaled = 0;
  let totalCreditsScaled = 0;
  let hashChainValid = true;
  let brokenTxId: string | null = null;
  let expectedPrevHash = GENESIS_PREV_HASH;

  const accountNet = new Map<string, number>();

  for (const entry of entries) {
    if (!Number.isInteger(entry.amountScaled) || entry.amountScaled <= 0) {
      return {
        balanced: false,
        hashChainValid: false,
        brokenTxId: entry.txId,
        totalDebitsScaled,
        totalCreditsScaled,
        transactionCount: entries.length,
      };
    }

    totalDebitsScaled += entry.amountScaled;
    totalCreditsScaled += entry.amountScaled;
    accountNet.set(
      entry.debitAccount,
      (accountNet.get(entry.debitAccount) ?? 0) - entry.amountScaled,
    );
    accountNet.set(
      entry.creditAccount,
      (accountNet.get(entry.creditAccount) ?? 0) + entry.amountScaled,
    );

    const recomputedHash = buildEntryHash(
      entry.prevHash,
      entry.txId,
      entry.timestamp,
      entry.debitAccount,
      entry.creditAccount,
      entry.amountScaled,
      entry.reason,
    );

    if (
      hashChainValid &&
      (entry.prevHash !== expectedPrevHash || entry.hash !== recomputedHash)
    ) {
      hashChainValid = false;
      brokenTxId = entry.txId;
    }

    expectedPrevHash = entry.hash;
  }

  let trialBalance = 0;
  for (const net of accountNet.values()) {
    trialBalance += net;
  }

  return {
    balanced: totalDebitsScaled === totalCreditsScaled && trialBalance === 0,
    hashChainValid,
    brokenTxId,
    totalDebitsScaled,
    totalCreditsScaled,
    transactionCount: entries.length,
  };
}

/**
 * Mints 1.0 Starter Credit (100 scaled) from CAMPUS_INCLUSION_TREASURY into student wallet.
 */
export function mintStarterCredit(params: {
  entries: readonly LedgerEntry[];
  students: readonly Student[];
  studentId: string;
  txId: string;
  timestamp: string;
  reason: string;
  referenceId: string;
  amountScaled?: number;
}): { entries: LedgerEntry[]; students: Student[] } {
  const amount = params.amountScaled ?? FULL_CREDIT_SCALED;
  const nextEntries = appendLedgerTx(params.entries, {
    txId: params.txId,
    timestamp: params.timestamp,
    debitAccount: CAMPUS_INCLUSION_TREASURY,
    creditAccount: userAccount(params.studentId),
    amountScaled: amount,
    reason: params.reason,
    referenceId: params.referenceId,
  });

  const nextStudents = params.students.map((s) =>
    s.id === params.studentId
      ? { ...s, walletCreditsScaled: s.walletCreditsScaled + amount }
      : s,
  );

  return { entries: nextEntries, students: nextStudents };
}

/**
 * Locks a 0.50 reliability stake (50 scaled) per cycle participant into ESCROW_HOLD.
 */
export function lockCycleEscrow(params: {
  entries: readonly LedgerEntry[];
  students: readonly Student[];
  cycle: ClearingCycle;
  timestamp: string;
  txPrefix: string;
}): { entries: LedgerEntry[]; students: Student[] } {
  let nextEntries = [...params.entries];
  let nextStudents = [...params.students];

  params.cycle.nodeIds.forEach((studentId, index) => {
    const student = nextStudents.find((s) => s.id === studentId);
    if (!student) {
      throw new Error(`Student ${studentId} not found during escrow lock`);
    }
    if (student.walletCreditsScaled < STAKE_SCALED) {
      throw new Error(
        `Insufficient balance for ${student.name}: needs ${STAKE_SCALED} scaled stake`,
      );
    }

    nextEntries = appendLedgerTx(nextEntries, {
      txId: `${params.txPrefix}-lock-${index + 1}`,
      timestamp: params.timestamp,
      debitAccount: userAccount(studentId),
      creditAccount: ESCROW_HOLD_ACCOUNT,
      amountScaled: STAKE_SCALED,
      reason: `Cycle ${params.cycle.id} reliability stake lock (0.50 credit)`,
      referenceId: params.cycle.id,
    });

    nextStudents = nextStudents.map((s) =>
      s.id === studentId
        ? { ...s, walletCreditsScaled: s.walletCreditsScaled - STAKE_SCALED }
        : s,
    );
  });

  return { entries: nextEntries, students: nextStudents };
}

/**
 * Settles a completed barter cycle: returns 0.50 stake from ESCROW_HOLD back to each member
 * and records peer-credit settlement with 5% pay-it-forward inclusion levy from treasury.
 */
export function settleCycleCompletion(params: {
  entries: readonly LedgerEntry[];
  students: readonly Student[];
  cycle: ClearingCycle;
  timestamp: string;
  txPrefix: string;
}): { entries: LedgerEntry[]; students: Student[] } {
  let nextEntries = [...params.entries];
  let nextStudents = [...params.students];

  params.cycle.nodeIds.forEach((studentId, index) => {
    nextEntries = appendLedgerTx(nextEntries, {
      txId: `${params.txPrefix}-rel-${index + 1}`,
      timestamp: params.timestamp,
      debitAccount: ESCROW_HOLD_ACCOUNT,
      creditAccount: userAccount(studentId),
      amountScaled: STAKE_SCALED,
      reason: `Cycle ${params.cycle.id} settled: 0.50 stake released`,
      referenceId: params.cycle.id,
    });

    nextStudents = nextStudents.map((s) =>
      s.id === studentId
        ? { ...s, walletCreditsScaled: s.walletCreditsScaled + STAKE_SCALED }
        : s,
    );
  });

  // Also book the teaching credit exchange + 5% (5 scaled) pay-it-forward levy per edge
  params.cycle.edges.forEach((edge, idx) => {
    nextEntries = appendLedgerTx(nextEntries, {
      txId: `${params.txPrefix}-levy-${idx + 1}`,
      timestamp: params.timestamp,
      debitAccount: CAMPUS_INCLUSION_TREASURY,
      creditAccount: PLATFORM_RESERVE_ACCOUNT,
      amountScaled: 5,
      reason: `5% Pay-it-forward reserve credit for ${edge.subject} (${edge.fromId} -> ${edge.toId})`,
      referenceId: params.cycle.id,
    });
  });

  return { entries: nextEntries, students: nextStudents };
}

/**
 * Settles an Altruistic Credit Chain: learner pays 1.00 credit (100 scaled) to tutor
 * (minus 5 scaled reserve levy -> 95 scaled to tutor, 5 scaled to CAMPUS_INCLUSION_TREASURY).
 */
export function settleAltruisticChain(params: {
  entries: readonly LedgerEntry[];
  students: readonly Student[];
  chain: AltruisticChain;
  timestamp: string;
  txPrefix: string;
}): { entries: LedgerEntry[]; students: Student[] } {
  const learner = params.students.find((s) => s.id === params.chain.learnerId);
  if (!learner) {
    throw new Error(`Learner ${params.chain.learnerId} not found`);
  }
  if (learner.walletCreditsScaled < FULL_CREDIT_SCALED) {
    throw new Error(
      `Insufficient balance for altruistic settlement: ${learner.name} has ${learner.walletCreditsScaled}`,
    );
  }

  let nextEntries = appendLedgerTx(params.entries, {
    txId: `${params.txPrefix}-pay`,
    timestamp: params.timestamp,
    debitAccount: userAccount(params.chain.learnerId),
    creditAccount: userAccount(params.chain.tutorId),
    amountScaled: 95,
    reason: `Altruistic chain settlement (${params.chain.subject}): 0.95 credit to tutor`,
    referenceId: params.chain.id,
  });

  nextEntries = appendLedgerTx(nextEntries, {
    txId: `${params.txPrefix}-levy`,
    timestamp: params.timestamp,
    debitAccount: userAccount(params.chain.learnerId),
    creditAccount: CAMPUS_INCLUSION_TREASURY,
    amountScaled: 5,
    reason: `Altruistic chain 5% pay-it-forward levy into Campus Inclusion Treasury`,
    referenceId: params.chain.id,
  });

  const nextStudents = params.students.map((s) => {
    if (s.id === params.chain.learnerId) {
      return { ...s, walletCreditsScaled: s.walletCreditsScaled - FULL_CREDIT_SCALED };
    }
    if (s.id === params.chain.tutorId) {
      return { ...s, walletCreditsScaled: s.walletCreditsScaled + 95 };
    }
    return s;
  });

  return { entries: nextEntries, students: nextStudents };
}

/**
 * Penalizes a ghosting student: forfeits their 0.50 stake from ESCROW_HOLD to PLATFORM_RESERVE
 * and pays 1.00 credit compensation from PLATFORM_RESERVE to the upstream helper.
 */
export function penalizeGhostAndCompensate(params: {
  entries: readonly LedgerEntry[];
  students: readonly Student[];
  ghostId: string;
  upstreamHelperId: string;
  victimId: string;
  cycleId: string;
  timestamp: string;
  txPrefix: string;
}): { entries: LedgerEntry[]; students: Student[] } {
  let nextEntries = appendLedgerTx(params.entries, {
    txId: `${params.txPrefix}-forfeit`,
    timestamp: params.timestamp,
    debitAccount: ESCROW_HOLD_ACCOUNT,
    creditAccount: PLATFORM_RESERVE_ACCOUNT,
    amountScaled: STAKE_SCALED,
    reason: `Ghost forfeiture: ${params.ghostId} forfeited 0.50 stake to Platform Reserve`,
    referenceId: params.cycleId,
  });

  nextEntries = appendLedgerTx(nextEntries, {
    txId: `${params.txPrefix}-comp`,
    timestamp: params.timestamp,
    debitAccount: PLATFORM_RESERVE_ACCOUNT,
    creditAccount: userAccount(params.upstreamHelperId),
    amountScaled: FULL_CREDIT_SCALED,
    reason: `Ghost compensation: 1.00 credit paid to upstream helper ${params.upstreamHelperId}`,
    referenceId: params.cycleId,
  });

  // Refund 0.50 stake back to non-ghosted participants (upstreamHelper & victim if distinct)
  const refundIds = Array.from(
    new Set([params.upstreamHelperId, params.victimId].filter((id) => id !== params.ghostId)),
  );
  let nextStudents = [...params.students];

  refundIds.forEach((id, idx) => {
    nextEntries = appendLedgerTx(nextEntries, {
      txId: `${params.txPrefix}-refund-${idx + 1}`,
      timestamp: params.timestamp,
      debitAccount: ESCROW_HOLD_ACCOUNT,
      creditAccount: userAccount(id),
      amountScaled: STAKE_SCALED,
      reason: `Cycle ${params.cycleId} stake refunded to non-ghosted peer ${id}`,
      referenceId: params.cycleId,
    });
  });

  nextStudents = nextStudents.map((s) => {
    let delta = 0;
    if (s.id === params.upstreamHelperId) delta += FULL_CREDIT_SCALED;
    if (refundIds.includes(s.id)) delta += STAKE_SCALED;
    return delta !== 0
      ? { ...s, walletCreditsScaled: s.walletCreditsScaled + delta }
      : s;
  });

  return { entries: nextEntries, students: nextStudents };
}

/**
 * Pure function returning a tampered copy of ledger entries for the live security demo.
 */
export function simulateTamperOnTx(
  entries: readonly LedgerEntry[],
  txId: string,
): LedgerEntry[] {
  return entries.map((entry) =>
    entry.txId === txId
      ? {
          ...entry,
          amountScaled: entry.amountScaled + 500,
          reason: `${entry.reason} [TAMPERED +5.00]`,
        }
      : entry,
  );
}
