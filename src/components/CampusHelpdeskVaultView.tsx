import {
  BookOpen,
  CheckCircle2,
  LifeBuoy,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CampusEscalationTicket,
  EscalationPriority,
} from '../engine/academicEscalation';
import {
  CAMPUS_HELPDESK_RULES,
  queryCampusHelpdesk,
  type HelpdeskResponse,
} from '../engine/campusHelpdesk';
import type { StudyResource } from '../engine/resourceVault';
import type {
  AccessibilityMode,
  ClearingResult,
  Department,
  EquityMetrics,
  SkillDesert,
} from '../types/economy';

interface CampusHelpdeskVaultViewProps {
  clearing: ClearingResult;
  metrics: EquityMetrics;
  deserts: readonly SkillDesert[];
  resources: readonly StudyResource[];
  tickets: readonly CampusEscalationTicket[];
  onUpvoteResource: (id: string) => void;
  onAddResource: (raw: unknown) => { success: boolean; error?: string };
  onUpvoteTicket: (id: string) => void;
  onAdvanceTicket: (id: string) => void;
  onAddTicket: (raw: unknown) => { success: boolean; error?: string };
}

export function CampusHelpdeskVaultView({
  clearing,
  metrics,
  deserts,
  resources,
  tickets,
  onUpvoteResource,
  onAddResource,
  onUpvoteTicket,
  onAdvanceTicket,
  onAddTicket,
}: CampusHelpdeskVaultViewProps) {
  const [query, setQuery] = useState(CAMPUS_HELPDESK_RULES[0]!.sampleQuestion);
  const [helpdeskRes, setHelpdeskRes] = useState<HelpdeskResponse>(() =>
    queryCampusHelpdesk({
      query: CAMPUS_HELPDESK_RULES[0]!.sampleQuestion,
      clearing,
      metrics,
      deserts,
    }),
  );
  const [helpfulCount, setHelpfulCount] = useState(14);
  const [notHelpfulCount, setNotHelpfulCount] = useState(0);

  // Resource form state
  const [resTitle, setResTitle] = useState('');
  const [resSubject, setResSubject] = useState('Basic Electrical');
  const [resAuthor, setResAuthor] = useState('');
  const [resMode, setResMode] = useState<AccessibilityMode>('Screen-Reader Notes');
  const [resSummary, setResSummary] = useState('');
  const [resError, setResError] = useState<string | null>(null);

  // Escalation form state
  const [escTitle, setEscTitle] = useState('');
  const [escDept, setEscDept] = useState<Department>('E&TC');
  const [escPriority, setEscPriority] = useState<EscalationPriority>('HIGH');
  const [escDetail, setEscDetail] = useState('');
  const [escError, setEscError] = useState<string | null>(null);

  const handleAsk = (text: string) => {
    setQuery(text);
    setHelpdeskRes(
      queryCampusHelpdesk({ query: text, clearing, metrics, deserts }),
    );
  };

  const handleResourceSubmit = (e: FormEvent) => {
    e.preventDefault();
    const out = onAddResource({
      title: resTitle,
      subject: resSubject,
      contributorName: resAuthor,
      accessMode: resMode,
      summary: resSummary,
    });
    if (!out.success) {
      setResError(out.error ?? 'Invalid resource input');
      return;
    }
    setResError(null);
    setResTitle('');
    setResAuthor('');
    setResSummary('');
  };

  const handleTicketSubmit = (e: FormEvent) => {
    e.preventDefault();
    const out = onAddTicket({
      title: escTitle,
      department: escDept,
      priority: escPriority,
      detail: escDetail,
    });
    if (!out.success) {
      setEscError(out.error ?? 'Invalid ticket input');
      return;
    }
    setEscError(null);
    setEscTitle('');
    setEscDetail('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Hybrid Rule-Based + Similarity Campus Helpdesk */}
      <section
        aria-label="24x7 Deterministic Campus Helpdesk"
        className="gc-card rounded-2xl border p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <LifeBuoy className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              24×7 Campus Helpdesk (Hybrid Rule + Similarity Engine)
            </h2>
            <p className="gc-muted text-xs">
              Deterministic Jaccard + Keyword matcher grounded in live clearinghouse telemetry • Zero paid AI keys
            </p>
          </div>
          <span className="gc-badge rounded-full border px-3 py-1 font-mono text-xs font-bold">
            Confidence: {helpdeskRes.confidencePct}% • {helpdeskRes.intent}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {CAMPUS_HELPDESK_RULES.map((rule) => (
            <button
              key={rule.id}
              type="button"
              onClick={() => handleAsk(rule.sampleQuestion)}
              className="gc-subpanel rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:border-cyan-400/60"
            >
              {rule.intent}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(query);
          }}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Ask GyaanChakra Helpdesk"
            placeholder="Ask about cycles, FY credits, ghosting, fraud guard, or exam deserts..."
            className="flex-1 rounded-xl border px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2 text-xs font-bold text-white"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Ask Helpdesk
          </button>
        </form>

        <div className="gc-subpanel mt-4 rounded-xl border p-4">
          <p className="text-sm leading-relaxed">{helpdeskRes.answer}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/30 pt-2.5 text-xs">
            <span className="gc-muted font-mono">
              Matched tokens:{' '}
              {helpdeskRes.matchedTerms.length > 0
                ? helpdeskRes.matchedTerms.join(', ')
                : 'general fallback'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHelpfulCount((c) => c + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300"
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                Helpful ({helpfulCount})
              </button>
              <button
                type="button"
                onClick={() => setNotHelpfulCount((c) => c + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-600 px-2.5 py-1 font-bold"
              >
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                ({notHelpfulCount})
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EduBox Resource Vault + Anonymous Academic Escalation Tracker */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Peer Study Resource Vault */}
        <section
          aria-label="Verified Peer Study Resource Vault"
          className="gc-card rounded-2xl border p-5 lg:col-span-6"
        >
          <h2 className="flex items-center gap-2 text-base font-bold">
            <BookOpen className="h-5 w-5 text-teal-400" aria-hidden="true" />
            EduBox Peer Study Resource Vault ({resources.length})
          </h2>
          <p className="gc-muted mt-0.5 text-xs">
            Accessible cheat-sheets & bilingual glossaries curated by NMIET peers
          </p>

          <div className="mt-4 space-y-2.5">
            {resources.map((res) => (
              <article key={res.id} className="gc-subpanel rounded-xl border p-3.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="gc-badge inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold">
                      {res.subject} • {res.accessMode}
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold">{res.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpvoteResource(res.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-mono font-bold text-cyan-300"
                  >
                    ▲ {res.upvotes}
                  </button>
                </div>
                <p className="gc-muted mt-1">{res.summary}</p>
                <p className="mt-1.5 text-[11px] font-semibold text-teal-400">
                  By {res.contributorName}
                </p>
              </article>
            ))}
          </div>

          <form
            onSubmit={handleResourceSubmit}
            className="gc-subpanel mt-4 space-y-2 rounded-xl border p-3.5 text-xs"
          >
            <p className="font-bold">Share Accessible Study Resource</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Resource title..."
                className="rounded-lg border px-2.5 py-1.5"
              />
              <input
                type="text"
                required
                value={resSubject}
                onChange={(e) => setResSubject(e.target.value)}
                placeholder="Subject..."
                className="rounded-lg border px-2.5 py-1.5"
              />
              <input
                type="text"
                required
                value={resAuthor}
                onChange={(e) => setResAuthor(e.target.value)}
                placeholder="Your name & year..."
                className="rounded-lg border px-2.5 py-1.5"
              />
              <select
                value={resMode}
                onChange={(e) => setResMode(e.target.value as AccessibilityMode)}
                className="rounded-lg border px-2.5 py-1.5"
              >
                <option value="Screen-Reader Notes">Screen-Reader Notes</option>
                <option value="Bilingual EN/MR/HI">Bilingual EN/MR/HI</option>
                <option value="Async Text">Async Text</option>
                <option value="Quiet 1-on-1">Quiet 1-on-1</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={resSummary}
              onChange={(e) => setResSummary(e.target.value)}
              placeholder="Concise summary (min 10 chars)..."
              className="w-full rounded-lg border px-2.5 py-1.5"
            />
            {resError && (
              <p role="alert" className="font-semibold text-rose-400">
                {resError}
              </p>
            )}
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-lg bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-500"
            >
              Validate & Publish to Vault
            </button>
          </form>
        </section>

        {/* Anonymous Academic & Lab Escalation Resolver */}
        <section
          aria-label="Anonymous Campus Escalation Tracker"
          className="gc-card rounded-2xl border p-5 lg:col-span-6"
        >
          <h2 className="flex items-center gap-2 text-base font-bold">
            <ShieldAlert className="h-5 w-5 text-amber-400" aria-hidden="true" />
            Academic & Pod Escalation Tracker ({tickets.length})
          </h2>
          <p className="gc-muted mt-0.5 text-xs">
            Privacy-preserving issue routing for lab bottlenecks & accessibility pods (NIEresolve pattern)
          </p>

          <div className="mt-4 space-y-2.5">
            {tickets.map((t) => (
              <article key={t.id} className="gc-subpanel rounded-xl border p-3.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          t.priority === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300'
                            : t.priority === 'HIGH'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-slate-600/30 text-slate-300'
                        }`}
                      >
                        {t.priority}
                      </span>
                      <span className="font-mono text-[10px] text-cyan-400">
                        {t.department} • {t.anonymousTag}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold">{t.title}</h3>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      t.status === 'RESOLVED'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : t.status === 'IN_REVIEW'
                          ? 'bg-indigo-500/20 text-indigo-300'
                          : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {t.status === 'RESOLVED' && <CheckCircle2 className="h-3 w-3" />}
                    {t.status}
                  </span>
                </div>

                <p className="gc-muted mt-1">{t.detail}</p>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpvoteTicket(t.id)}
                    className="rounded-lg border border-slate-600 px-2.5 py-1 font-mono font-bold hover:border-cyan-400"
                  >
                    ▲ Support ({t.upvotes})
                  </button>
                  {t.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      onClick={() => onAdvanceTicket(t.id)}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 font-bold text-white hover:bg-indigo-500"
                    >
                      Advance Status →
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          <form
            onSubmit={handleTicketSubmit}
            className="gc-subpanel mt-4 space-y-2 rounded-xl border p-3.5 text-xs"
          >
            <p className="flex items-center gap-1.5 font-bold">
              <MessageSquarePlus className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Submit Anonymous Academic / Pod Ticket
            </p>
            <input
              type="text"
              required
              value={escTitle}
              onChange={(e) => setEscTitle(e.target.value)}
              placeholder="Issue title (min 5 chars)..."
              className="w-full rounded-lg border px-2.5 py-1.5"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={escDept}
                onChange={(e) => setEscDept(e.target.value as Department)}
                className="rounded-lg border px-2.5 py-1.5"
              >
                <option value="Computer">Computer</option>
                <option value="IT">IT</option>
                <option value="AI&DS">AI&DS</option>
                <option value="E&TC">E&TC</option>
                <option value="Mechanical">Mechanical</option>
                <option value="Civil">Civil</option>
              </select>
              <select
                value={escPriority}
                onChange={(e) => setEscPriority(e.target.value as EscalationPriority)}
                className="rounded-lg border px-2.5 py-1.5"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="NORMAL">NORMAL</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={escDetail}
              onChange={(e) => setEscDetail(e.target.value)}
              placeholder="Describe bottleneck or pod request (min 8 chars)..."
              className="w-full rounded-lg border px-2.5 py-1.5"
            />
            {escError && (
              <p role="alert" className="font-semibold text-rose-400">
                {escError}
              </p>
            )}
            <button
              type="submit"
              className="min-h-[40px] w-full rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-white hover:bg-amber-500"
            >
              Submit Anonymous Escalation
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
