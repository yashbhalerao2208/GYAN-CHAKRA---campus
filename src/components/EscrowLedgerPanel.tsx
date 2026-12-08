import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Download,
  FileJson,
  Link2,
  Link2Off,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Skull,
} from 'lucide-react';
import { exportLedgerToCSV, exportLedgerToJSON } from '../engine/exportsAndMetrics';
import type { CollusionResult, LedgerEntry, LedgerIntegrityStatus } from '../types/economy';

interface EscrowLedgerPanelProps {
  entries: readonly LedgerEntry[];
  integrity: LedgerIntegrityStatus;
  isTampered: boolean;
  collusionTestResult: CollusionResult | null;
  onSimulateTamper: () => void;
  onRestoreLedger: () => void;
  onTestAntiCollusion: () => void;
}

export function EscrowLedgerPanel({
  entries,
  integrity,
  isTampered,
  collusionTestResult,
  onSimulateTamper,
  onRestoreLedger,
  onTestAntiCollusion,
}: EscrowLedgerPanelProps) {
  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const healthy = integrity.balanced && integrity.hashChainValid;
  const brokenIdx = integrity.brokenTxId
    ? entries.findIndex((e) => e.txId === integrity.brokenTxId)
    : -1;
  const chainPreview = entries.slice(-8);
  const previewStartIdx = Math.max(0, entries.length - chainPreview.length);

  return (
    <section
      aria-label="Double-entry hash-chained escrow ledger"
      className="gc-card rounded-2xl border p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold">
            Double-Entry Hash-Chained Escrow Ledger
          </h2>
          <p className="gc-muted text-xs">
            Integer-scaled accounting (100 = 1.00 credit) • Zero-sum Debits = Credits • cyrb53 Hash Chain
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                exportLedgerToCSV(entries),
                'gyaanchakra-ledger-audit.csv',
                'text/csv;charset=utf-8',
              )
            }
            className="gc-subpanel inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold hover:opacity-90"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                exportLedgerToJSON(entries),
                'gyaanchakra-ledger-audit.json',
                'application/json;charset=utf-8',
              )
            }
            className="gc-subpanel inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold hover:opacity-90"
          >
            <FileJson className="h-4 w-4" aria-hidden="true" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Integrity Status Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`mt-4 flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
          healthy
            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
            : 'border-rose-500/60 bg-rose-500/20 text-rose-200'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {healthy ? (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
          )}
          <div className="text-xs">
            <p className="font-bold">
              {healthy
                ? 'LEDGER INTEGRITY VERIFIED: Zero-Sum Balanced & Hash Chain Intact'
                : `TAMPER DETECTED AT ${integrity.brokenTxId ?? 'UNKNOWN_TX'}: Hash-Chain Verification Failed!`}
            </p>
            <p className="mt-0.5 font-mono">
              Debits: {(integrity.totalDebitsScaled / 100).toFixed(2)} | Credits:{' '}
              {(integrity.totalCreditsScaled / 100).toFixed(2)} | Txs:{' '}
              {integrity.transactionCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isTampered ? (
            <button
              type="button"
              onClick={onSimulateTamper}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
            >
              <Skull className="h-4 w-4" aria-hidden="true" />
              Simulate Tamper Attack
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestoreLedger}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Restore Ledger
            </button>
          )}

          <button
            type="button"
            onClick={onTestAntiCollusion}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Test Anti-Collusion Guard
          </button>
        </div>
      </div>

      {/* Visual Cryptographic Hash-Chain Strip */}
      <div className="mt-4">
        <p className="gc-muted mb-2 text-[11px] font-bold uppercase tracking-wider">
          Cryptographic Hash-Chain Block Explorer (Latest {chainPreview.length} Blocks)
        </p>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
          {chainPreview.map((tx, localIdx) => {
            const globalIdx = previewStartIdx + localIdx;
            const isExactBroken = integrity.brokenTxId === tx.txId;
            const isDownstreamCorrupted = brokenIdx !== -1 && globalIdx >= brokenIdx;

            return (
              <div key={tx.txId} className="flex items-center gap-1.5">
                {localIdx > 0 && (
                  <span aria-hidden="true" className="shrink-0">
                    {isDownstreamCorrupted ? (
                      <Link2Off className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Link2 className="h-4 w-4 text-emerald-400" />
                    )}
                  </span>
                )}
                <motion.div
                  animate={
                    isExactBroken
                      ? { x: [-4, 4, -4, 4, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.35 }}
                  className={`w-36 shrink-0 rounded-xl border p-2.5 text-[11px] ${
                    isDownstreamCorrupted
                      ? 'border-rose-500 bg-rose-950/70 text-rose-200'
                      : 'border-emerald-500/40 bg-slate-900/90 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono font-bold">
                    <span className="truncate">{tx.txId}</span>
                    {isDownstreamCorrupted ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    )}
                  </div>
                  <p className="mt-1 truncate text-[10px] text-slate-400">
                    {tx.debitAccount.replace('USER:', '')} → {tx.creditAccount.replace('USER:', '')}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-cyan-300">
                    # {tx.hash.slice(0, 10)}
                  </p>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Anti-Collusion Result Box */}
      {collusionTestResult && (
        <div
          role="status"
          className={`mt-3 rounded-xl border p-3 text-xs ${
            collusionTestResult.allowed
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
          }`}
        >
          <p className="font-bold">
            Anti-Collusion Guard Output:{' '}
            {collusionTestResult.allowed
              ? 'ALLOWED'
              : `BLOCKED [${collusionTestResult.violatedRules.join(', ')}]`}
          </p>
          <p className="mt-1">{collusionTestResult.explanation}</p>
        </div>
      )}

      {/* Audit Table */}
      <div className="mt-4 max-h-80 overflow-auto rounded-xl border border-slate-700/30">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 bg-slate-900 text-slate-200">
            <tr>
              <th className="px-3 py-2 font-bold">Tx ID</th>
              <th className="px-3 py-2 font-bold">Debit</th>
              <th className="px-3 py-2 font-bold">Credit</th>
              <th className="px-3 py-2 font-bold">Credits</th>
              <th className="px-3 py-2 font-bold">Hash Chain</th>
              <th className="px-3 py-2 font-bold">Reason</th>
            </tr>
          </thead>
          <tbody>
            {entries
              .slice()
              .reverse()
              .map((tx) => {
                const isBroken = integrity.brokenTxId === tx.txId;
                return (
                  <tr
                    key={tx.txId}
                    className={`border-t border-slate-700/20 ${
                      isBroken ? 'bg-rose-900/40 font-semibold text-rose-200' : ''
                    }`}
                  >
                    <td className="px-3 py-2 font-mono font-semibold">{tx.txId}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{tx.debitAccount}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{tx.creditAccount}</td>
                    <td className="px-3 py-2 font-mono font-bold">
                      {(tx.amountScaled / 100).toFixed(2)}
                    </td>
                    <td className="gc-muted px-3 py-2 font-mono text-[10px]">
                      {tx.prevHash.slice(0, 6)}→{tx.hash.slice(0, 6)}
                    </td>
                    <td className="px-3 py-2">{tx.reason}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
