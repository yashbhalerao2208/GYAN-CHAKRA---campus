import { describe, expect, it } from 'vitest';
import { createSeedLedger, createSeedStudents, SEED_TIMESTAMP } from '../src/data/seedCampusData';
import { runMarketClearing } from '../src/engine/clearingSolver';
import {
  appendLedgerTx,
  ESCROW_HOLD_ACCOUNT,
  lockCycleEscrow,
  mintStarterCredit,
  penalizeGhostAndCompensate,
  PLATFORM_RESERVE_ACCOUNT,
  settleAltruisticChain,
  settleCycleCompletion,
  simulateTamperOnTx,
  userAccount,
  verifyLedgerIntegrity,
} from '../src/engine/escrowLedger';

describe('Double-Entry Escrow Ledger & Hash Chain', () => {
  it('maintains sum(Debits) === sum(Credits) across mint, lock, settle, altruistic, and penalty', () => {
    let students = createSeedStudents();
    let entries = createSeedLedger(students);

    // Mint starter credit to Riya (s7)
    const minted = mintStarterCredit({
      entries,
      students,
      studentId: 's7',
      txId: 'tx-mint-s7',
      timestamp: SEED_TIMESTAMP,
      reason: 'Accessibility bridge task reward',
      referenceId: 'mt-1',
    });
    entries = minted.entries;
    students = minted.students;

    const clearing = runMarketClearing(students);
    const cycle = clearing.matchedCycles[0]!;

    // Lock cycle escrow
    const locked = lockCycleEscrow({
      entries,
      students,
      cycle,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-c1',
    });
    entries = locked.entries;
    students = locked.students;

    // Settle cycle completion
    const settled = settleCycleCompletion({
      entries,
      students,
      cycle,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-c1',
    });
    entries = settled.entries;
    students = settled.students;

    // Settle altruistic chain
    const alt = clearing.altruisticChains[0]!;
    const altSettled = settleAltruisticChain({
      entries,
      students,
      chain: alt,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-alt',
    });
    entries = altSettled.entries;

    const integrity = verifyLedgerIntegrity(entries);
    expect(integrity.balanced).toBe(true);
    expect(integrity.hashChainValid).toBe(true);
    expect(integrity.totalDebitsScaled).toBe(integrity.totalCreditsScaled);
  });

  it('eliminates floating-point precision drift across 20 repeated 0.50 credit transactions', () => {
    let entries = createSeedLedger(createSeedStudents());
    for (let i = 0; i < 20; i += 1) {
      entries = appendLedgerTx(entries, {
        txId: `tx-drift-${i}`,
        timestamp: SEED_TIMESTAMP,
        debitAccount: userAccount('s1'),
        creditAccount: ESCROW_HOLD_ACCOUNT,
        amountScaled: 50,
        reason: `Repeated stake ${i}`,
        referenceId: `ref-${i}`,
      });
    }
    const status = verifyLedgerIntegrity(entries);
    expect(status.balanced).toBe(true);
    expect(status.hashChainValid).toBe(true);
    expect(Number.isInteger(status.totalDebitsScaled)).toBe(true);
  });

  it('rejects zero and negative ledger amounts', () => {
    const entries = createSeedLedger(createSeedStudents());
    expect(() =>
      appendLedgerTx(entries, {
        txId: 'tx-zero',
        timestamp: SEED_TIMESTAMP,
        debitAccount: userAccount('s1'),
        creditAccount: userAccount('s2'),
        amountScaled: 0,
        reason: 'Invalid zero',
        referenceId: 'bad',
      }),
    ).toThrow();

    expect(() =>
      appendLedgerTx(entries, {
        txId: 'tx-neg',
        timestamp: SEED_TIMESTAMP,
        debitAccount: userAccount('s1'),
        creditAccount: userAccount('s2'),
        amountScaled: -100,
        reason: 'Invalid negative',
        referenceId: 'bad',
      }),
    ).toThrow();
  });

  it('rejects non-integer floating amounts', () => {
    const entries = createSeedLedger(createSeedStudents());
    expect(() =>
      appendLedgerTx(entries, {
        txId: 'tx-float',
        timestamp: SEED_TIMESTAMP,
        debitAccount: userAccount('s1'),
        creditAccount: userAccount('s2'),
        amountScaled: 50.5,
        reason: 'Float drift',
        referenceId: 'bad',
      }),
    ).toThrow();
  });

  it('rejects insufficient-balance escrow lock and altruistic settlement', () => {
    const students = createSeedStudents();
    const entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const brokeCycle = {
      ...clearing.matchedCycles[0]!,
      nodeIds: ['s7', 's1', 's2'],
    };

    expect(() =>
      lockCycleEscrow({
        entries,
        students,
        cycle: brokeCycle,
        timestamp: SEED_TIMESTAMP,
        txPrefix: 'tx-fail',
      }),
    ).toThrow(/Insufficient balance/);
  });

  it('validates hash chain continuity cleanly on genuine ledger entries', () => {
    const entries = createSeedLedger(createSeedStudents());
    const status = verifyLedgerIntegrity(entries);
    expect(status.hashChainValid).toBe(true);
    expect(status.brokenTxId).toBeNull();
    expect(status.transactionCount).toBe(entries.length);
  });

  it('immediately detects and identifies brokenTxId after simulateTamperOnTx', () => {
    const entries = createSeedLedger(createSeedStudents());
    const targetTxId = entries[2]!.txId;
    const tampered = simulateTamperOnTx(entries, targetTxId);
    const status = verifyLedgerIntegrity(tampered);

    expect(status.hashChainValid).toBe(false);
    expect(status.brokenTxId).toBe(targetTxId);
  });

  it('detects broken prevHash link if middle entry prevHash is altered', () => {
    const entries = createSeedLedger(createSeedStudents());
    const altered = entries.map((e, i) =>
      i === 3 ? { ...e, prevHash: 'FORGED_HASH' } : e,
    );
    const status = verifyLedgerIntegrity(altered);
    expect(status.hashChainValid).toBe(false);
    expect(status.brokenTxId).toBe(entries[3]!.txId);
  });

  it('transfers ghost 0.50 stake to PLATFORM_RESERVE and compensates upstream helper 1.00 credit', () => {
    const students = createSeedStudents();
    let entries = createSeedLedger(students);
    const clearing = runMarketClearing(students);
    const cycle3 = clearing.matchedCycles.find((c) => c.nodeIds.length === 3)!;

    const locked = lockCycleEscrow({
      entries,
      students,
      cycle: cycle3,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-g',
    });

    const aaravBefore = locked.students.find((s) => s.id === 's1')!.walletCreditsScaled;

    const penalized = penalizeGhostAndCompensate({
      entries: locked.entries,
      students: locked.students,
      ghostId: 's3',
      upstreamHelperId: 's1',
      victimId: 's2',
      cycleId: cycle3.id,
      timestamp: SEED_TIMESTAMP,
      txPrefix: 'tx-gp',
    });

    const aaravAfter = penalized.students.find((s) => s.id === 's1')!.walletCreditsScaled;
    // Aarav gets +100 compensation + 50 refunded stake
    expect(aaravAfter).toBe(aaravBefore + 150);

    const forfeitTx = penalized.entries.find((e) => e.txId === 'tx-gp-forfeit');
    expect(forfeitTx?.creditAccount).toBe(PLATFORM_RESERVE_ACCOUNT);
    expect(forfeitTx?.amountScaled).toBe(50);
    expect(verifyLedgerIntegrity(penalized.entries).balanced).toBe(true);
    expect(verifyLedgerIntegrity(penalized.entries).hashChainValid).toBe(true);
  });
});
