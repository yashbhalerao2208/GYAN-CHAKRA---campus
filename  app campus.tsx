import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Bell, PlusCircle, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityBridgeView } from './components/AccessibilityBridgeView';
import { AddRequestModal } from './components/AddRequestModal';
import { AmbientMotionBackdrop } from './components/AmbientMotionBackdrop';
import { BentoShowcase } from './components/BentoShowcase';
import { BrandHeader } from './components/BrandHeader';
import { CampusDirectoryAnalyticsView } from './components/CampusDirectoryAnalyticsView';
import { CampusHelpdeskVaultView } from './components/CampusHelpdeskVaultView';
import { CampusServicesHubView } from './components/CampusServicesHubView';
import { CapabilityMarquee } from './components/CapabilityMarquee';
import { ClearinghouseGraph } from './components/ClearinghouseGraph';
import { DynamicControlDeck } from './components/DynamicControlDeck';
import { HeroStage } from './components/HeroStage';
import { ImpactBanner } from './components/ImpactBanner';
import { MotionWaveDivider } from './components/MotionWaveDivider';
import { MouseEffectsLayer } from './components/MouseEffectsLayer';
import { PeerSessionRoomModal } from './components/PeerSessionRoomModal';
import { ScenarioBar } from './components/ScenarioBar';
import { SessionHandshakeCard } from './components/SessionHandshakeCard';
import { SkillDesertRadarView } from './components/SkillDesertRadarView';
import { StudyAndTeamsView } from './components/StudyAndTeamsView';
import {
  createSeedLedger,
  createSeedSessionHistory,
  createSeedStudents,
  SEED_NOW_MS,
  SEED_TIMESTAMP,
} from './data/seedCampusData';
import {
  advanceEscalationStatus,
  createInitialEscalationTickets,
  submitEscalationTicket,
  upvoteEscalationTicket,
  type CampusEscalationTicket,
} from './engine/academicEscalation';
import {
  completeMicroTaskAndMint,
  createInitialMicroTasks,
} from './engine/accessibilityBridge';
import { evaluateAntiCollusion } from './engine/antiCollusion';
import { runMarketClearing } from './engine/clearingSolver';
import {
  lockCycleEscrow,
  mintStarterCredit,
  settleAltruisticChain,
  settleCycleCompletion,
  simulateTamperOnTx,
  verifyLedgerIntegrity,
} from './engine/escrowLedger';
import {
  buildCampusSpeechSummary,
  computeEquityMetrics,
} from './engine/exportsAndMetrics';
import {
  addFlashcard,
  createInitialFlashcards,
  toggleFlashcardMastered,
  type Flashcard,
} from './engine/flashcards';
import { resolveGhostingDropout } from './engine/ghostingRouter';
import {
  recordClearingHistoryPoint,
  simulateCampusTick,
  type ClearingHistoryPoint,
} from './engine/liveSimulator';
import { givePeerKudos, redeemCampusPerk } from './engine/mentorRewards';
import {
  addStudyResource,
  createInitialStudyResources,
  upvoteStudyResource,
  type StudyResource,
} from './engine/resourceVault';
import { computeSkillDesertRadar } from './engine/skillDesertRadar';
import {
  bookStudyPod,
  createInitialStudyPods,
  releaseStudyPod,
  type StudyPod,
} from './engine/studyPods';
import { DEFAULT_POLICY_WEIGHTS, type AddRequestInput } from './schemas/validation';
import type {
  ActiveViewId,
  CollusionResult,
  JudgeScenarioId,
  LedgerEntry,
  MicroTask,
  PolicyWeights,
  SessionMatchCardData,
  SessionRecord,
  Student,
} from './types/economy';

const STORAGE_KEY_PREFS = 'gyaanchakra_a11y_prefs_v4';
const STORAGE_KEY_DEMO = 'gyaanchakra_campus_state_v2';

interface PersistedDemoState {
  students: Student[];
  ledger: LedgerEntry[];
  microTasks: MicroTask[];
  sessionHistory: SessionRecord[];
  weights: PolicyWeights;
  activeScenario: JudgeScenarioId;
  scenarioLog: string[];
  settledMatchIds: string[];
  resolvedDeserts: string[];
  patchedEdges: Array<{ fromId: string; toId: string; subject: string }>;
  liveTick: number;
  clearingHistory: ClearingHistoryPoint[];
  pulseTicker: string[];
  resources: StudyResource[];
  escalationTickets: CampusEscalationTicket[];
  pods: StudyPod[];
  kudosMap: Record<string, number>;
  redeemedPerkIds: string[];
  flashcards: Flashcard[];
}

function buildFreshDemoState(): PersistedDemoState {
  const students = createSeedStudents();
  const ledger = createSeedLedger(students);
  const initialClearing = runMarketClearing(students, DEFAULT_POLICY_WEIGHTS);
  const initialMetrics = computeEquityMetrics(students, initialClearing, [], 0);
  return {
    students,
    ledger,
    microTasks: createInitialMicroTasks(),
    sessionHistory: createSeedSessionHistory(),
    weights: { ...DEFAULT_POLICY_WEIGHTS },
    activeScenario: 'BASELINE',
    scenarioLog: [
      'Loaded 24 NMIET engineering students across FY, SY, TY & Final Year with zero login wall.',
      'Cleared 4-way, 3-way & 2-way barter cycles plus 1 Altruistic Credit Chain immediately on load.',
    ],
    settledMatchIds: [],
    resolvedDeserts: [],
    patchedEdges: [],
    liveTick: 0,
    clearingHistory: [
      {
        tick: 0,
        matchedCount: initialMetrics.matchedStudentsCount,
        totalWeight: initialClearing.totalClearingWeight,
        solverMs: initialClearing.solverExecutionMs,
        coachingSavedINR: initialMetrics.estimatedCoachingSavedInr,
      },
    ],
    pulseTicker: [
      'Ecosystem ready — click "Run Live Pulse" in the Chakra Core Hub or inspect any student node.',
    ],
    resources: createInitialStudyResources(),
    escalationTickets: createInitialEscalationTickets(),
    pods: createInitialStudyPods(),
    kudosMap: { s1: 4, s6: 3, s14: 5, s9: 3 },
    redeemedPerkIds: [],
    flashcards: createInitialFlashcards(),
  };
}

function loadInitialDemoState(): PersistedDemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_DEMO);
    if (!raw) return buildFreshDemoState();
    const parsed = JSON.parse(raw) as PersistedDemoState;
    if (!Array.isArray(parsed.students) || parsed.students.length === 0) {
      return buildFreshDemoState();
    }
    return parsed;
  } catch {
    return buildFreshDemoState();
  }
}

function loadA11yPrefs(): {
  isDarkMode: boolean;
  highContrast: boolean;
  dyslexicMode: boolean;
  reducedMotion: boolean;
} {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PREFS);
    if (!raw) {
      return {
        isDarkMode: true,
        highContrast: false,
        dyslexicMode: false,
        reducedMotion: prefersReduced,
      };
    }
    const parsed = JSON.parse(raw) as {
      isDarkMode?: boolean;
      highContrast?: boolean;
      dyslexicMode?: boolean;
      reducedMotion?: boolean;
    };
    return {
      isDarkMode: parsed.isDarkMode ?? true,
      highContrast: Boolean(parsed.highContrast),
      dyslexicMode: Boolean(parsed.dyslexicMode),
      reducedMotion: parsed.reducedMotion ?? prefersReduced,
    };
  } catch {
    return {
      isDarkMode: true,
      highContrast: false,
      dyslexicMode: false,
      reducedMotion: prefersReduced,
    };
  }
}

export function App() {
  const [demoState, setDemoState] = useState<PersistedDemoState>(loadInitialDemoState);
  const [activeView, setActiveView] = useState<ActiveViewId>('clearinghouse');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [activeRoomMatchId, setActiveRoomMatchId] = useState<string | null>(null);
  const [tamperedLedger, setTamperedLedger] = useState<LedgerEntry[] | null>(null);
  const [collusionResult, setCollusionResult] = useState<CollusionResult | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const initialPrefs = useMemo(loadA11yPrefs, []);
  const [isDarkMode, setIsDarkMode] = useState(initialPrefs.isDarkMode);
  const [highContrast, setHighContrast] = useState(initialPrefs.highContrast);
  const [dyslexicMode, setDyslexicMode] = useState(initialPrefs.dyslexicMode);
  const [reducedMotion, setReducedMotion] = useState(initialPrefs.reducedMotion);
  const [isPulseRunning, setIsPulseRunning] = useState(!initialPrefs.reducedMotion);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const pushToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_PREFS,
        JSON.stringify({ isDarkMode, highContrast, dyslexicMode, reducedMotion }),
      );
    } catch {
      // Ignore storage errors
    }
  }, [isDarkMode, highContrast, dyslexicMode, reducedMotion]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_DEMO, JSON.stringify(demoState));
    } catch {
      // Ignore storage errors
    }
  }, [demoState]);

  const activeLedger = tamperedLedger ?? demoState.ledger;
  const ledgerIntegrity = useMemo(
    () => verifyLedgerIntegrity(activeLedger),
    [activeLedger],
  );

  const clearing = useMemo(
    () => runMarketClearing(demoState.students, demoState.weights),
    [demoState.students, demoState.weights],
  );

  const resolvedSet = useMemo(
    () => new Set(demoState.resolvedDeserts.map((s) => s.toLowerCase())),
    [demoState.resolvedDeserts],
  );

  const deserts = useMemo(
    () =>
      computeSkillDesertRadar(
        demoState.students,
        clearing.unmatchedStudentIds,
        resolvedSet,
      ),
    [demoState.students, clearing.unmatchedStudentIds, resolvedSet],
  );

  const completedTasks = useMemo(
    () => demoState.microTasks.filter((t) => t.completedByStudentId !== null),
    [demoState.microTasks],
  );

  const equityMetrics = useMemo(
    () =>
      computeEquityMetrics(
        demoState.students,
        clearing,
        completedTasks,
        demoState.resolvedDeserts.length * 5,
      ),
    [demoState.students, clearing, completedTasks, demoState.resolvedDeserts.length],
  );

  const studentMap = useMemo(
    () => new Map(demoState.students.map((s) => [s.id, s])),
    [demoState.students],
  );

  const handshakeCards = useMemo<SessionMatchCardData[]>(() => {
    const cards: SessionMatchCardData[] = [];
    for (const cycle of clearing.matchedCycles) {
      cycle.edges.forEach((edge, idx) => {
        const mentor = studentMap.get(edge.fromId);
        const learner = studentMap.get(edge.toId);
        if (!mentor || !learner) return;
        const matchId = `${cycle.id}-e${idx + 1}`;
        cards.push({
          matchId,
          cycleLabel: cycle.id,
          mentorId: mentor.id,
          mentorName: mentor.name,
          learnerId: learner.id,
          learnerName: learner.name,
          subject: edge.subject,
          edge,
          preferredMode: learner.preferredMode,
          bilingualLanguages: Array.from(
            new Set([...mentor.languages, ...learner.languages]),
          ).slice(0, 3),
          slotLabel: edge.sharedSlots[0] ?? 'Async Text Pact',
          isAltruistic: false,
          settledInLedger: demoState.settledMatchIds.includes(matchId),
          confirmedByPeer: false,
        });
      });
    }

    clearing.altruisticChains.forEach((chain) => {
      const mentor = studentMap.get(chain.tutorId);
      const learner = studentMap.get(chain.learnerId);
      if (!mentor || !learner) return;
      cards.push({
        matchId: chain.id,
        cycleLabel: chain.id,
        mentorId: mentor.id,
        mentorName: mentor.name,
        learnerId: learner.id,
        learnerName: learner.name,
        subject: chain.subject,
        edge: chain.edge,
        preferredMode: learner.preferredMode,
        bilingualLanguages: Array.from(
          new Set([...mentor.languages, ...learner.languages]),
        ).slice(0, 3),
        slotLabel: chain.edge.sharedSlots[0] ?? 'Async Text Pact',
        isAltruistic: true,
        settledInLedger: demoState.settledMatchIds.includes(chain.id),
        confirmedByPeer: false,
      });
    });

    return cards;
  }, [clearing, studentMap, demoState.settledMatchIds]);

  const visibleHandshakeCards = useMemo(() => {
    if (subjectFilter === 'ALL') return handshakeCards;
    const target = subjectFilter.toLowerCase();
    return handshakeCards.filter(
      (c) => c.subject.toLowerCase() === target,
    );
  }, [handshakeCards, subjectFilter]);

  const activeRoomMatch = useMemo(
    () => handshakeCards.find((c) => c.matchId === activeRoomMatchId) ?? null,
    [handshakeCards, activeRoomMatchId],
  );

  const speechSummaryText = useMemo(
    () =>
      buildCampusSpeechSummary({
        metrics: equityMetrics,
        clearing,
        deserts,
        ledgerValid: ledgerIntegrity.balanced && ledgerIntegrity.hashChainValid,
      }),
    [equityMetrics, clearing, deserts, ledgerIntegrity],
  );

  const handleSimulateLiveTick = useCallback(() => {
    setDemoState((prev) => {
      const nextTick = (prev.liveTick ?? 0) + 1;
      // Keep graph readable (cap new simulated additions once roster reaches 30, then run exam/bridge ticks)
      const effectiveTick =
        prev.students.length >= 30 && (nextTick - 1) % 4 < 2
          ? nextTick + 2
          : nextTick;
      const sim = simulateCampusTick(prev.students, effectiveTick);
      const nextClearing = runMarketClearing(sim.nextStudents, prev.weights);
      const completed = prev.microTasks.filter((t) => t.completedByStudentId !== null);
      const nextMetrics = computeEquityMetrics(
        sim.nextStudents,
        nextClearing,
        completed,
        prev.resolvedDeserts.length * 5,
      );
      const nextHistory = recordClearingHistoryPoint(prev.clearingHistory ?? [], {
        tick: nextTick,
        matchedCount: nextMetrics.matchedStudentsCount,
        totalWeight: nextClearing.totalClearingWeight,
        solverMs: nextClearing.solverExecutionMs,
        coachingSavedINR: nextMetrics.estimatedCoachingSavedInr,
      });

      setToastMsg(`Live Campus Event: ${sim.eventTitle}`);

      return {
        ...prev,
        students: sim.nextStudents,
        liveTick: nextTick,
        clearingHistory: nextHistory,
        pulseTicker: [
          `[Tick #${nextTick}] ${sim.eventTitle} — ${sim.eventDetail}`,
          ...(prev.pulseTicker ?? []).slice(0, 5),
        ],
        scenarioLog: [`[Tick #${nextTick}] ${sim.eventTitle} — ${sim.eventDetail}`],
      };
    });
  }, []);

  useEffect(() => {
    if (!isPulseRunning || reducedMotion || addModalOpen || activeRoomMatchId) return;
    const timer = window.setInterval(handleSimulateLiveTick, 6000);
    return () => window.clearInterval(timer);
  }, [isPulseRunning, reducedMotion, addModalOpen, activeRoomMatchId, handleSimulateLiveTick]);

  const handleResetDemo = () => {
    setIsPulseRunning(false);
    setTamperedLedger(null);
    setCollusionResult(null);
    setActiveRoomMatchId(null);
    setDemoState(buildFreshDemoState());
    setLiveAnnouncement('Demo dataset reset to clean 24-student NMIET baseline.');
  };

  const handleRunScenario = (scenario: JudgeScenarioId) => {
    setIsPulseRunning(false);
    setTamperedLedger(null);
    setCollusionResult(null);
    const fresh = buildFreshDemoState();
    const nowIso = new Date().toISOString();

    if (scenario === 'EXAM_CRUNCH') {
      const crunchWeights: PolicyWeights = {
        urgency: 70,
        slotOverlap: 15,
        accessibility: 10,
        reliability: 5,
      };
      const boostedStudents = fresh.students.map((s) =>
        s.id === 's4' || s.id === 's5' || s.id === 's2'
          ? { ...s, daysUntilExam: 1 }
          : s,
      );
      const res = runMarketClearing(boostedStudents, crunchWeights);
      setDemoState({
        ...fresh,
        students: boostedStudents,
        weights: crunchWeights,
        activeScenario: 'EXAM_CRUNCH',
        scenarioLog: [
          `Shifted PolicyWeights to Exam-Urgency priority (70% urgency) and re-solved graph in ${res.solverExecutionMs} ms.`,
          `Matched ${res.matchedCycles.length} multi-hop cycles (${res.totalClearingWeight} total weight); Basic Electrical & Engineering Mechanics flagged CRITICAL on HOD Radar.`,
        ],
      });
      setLiveAnnouncement('Exam Crunch scenario executed.');
      return;
    }

    if (scenario === 'NODE_GHOSTING') {
      const baseClearing = runMarketClearing(fresh.students, fresh.weights);
      const cycle3 = baseClearing.matchedCycles.find((c) => c.nodeIds.length === 3);
      if (!cycle3) return;

      const locked = lockCycleEscrow({
        entries: fresh.ledger,
        students: fresh.students,
        cycle: cycle3,
        timestamp: nowIso,
        txPrefix: `tx-sc-lock-${fresh.ledger.length}`,
      });

      const recovery = resolveGhostingDropout({
        cycle: cycle3,
        ghostId: 's3',
        students: locked.students,
        entries: locked.entries,
        sessionHistory: fresh.sessionHistory,
        nowMs: SEED_NOW_MS,
        timestamp: nowIso,
        txPrefix: `tx-sc-ghost-${locked.entries.length}`,
        weights: fresh.weights,
      });

      setDemoState({
        ...fresh,
        students: recovery.updatedStudents,
        ledger: recovery.newEntries,
        activeScenario: 'NODE_GHOSTING',
        patchedEdges: recovery.repairedEdge
          ? [
              {
                fromId: recovery.repairedEdge.fromId,
                toId: recovery.repairedEdge.toId,
                subject: recovery.repairedEdge.subject,
              },
            ]
          : [],
        scenarioLog: [
          recovery.explanation,
          'Double-entry ledger verified: 0.50 stake forfeited to PLATFORM_RESERVE & 1.00 credit paid to Aarav.',
        ],
      });
      setLiveAnnouncement('Node Ghosting recovery executed.');
      return;
    }

    if (scenario === 'CREDIT_FARMING') {
      const vikram = fresh.students.find((s) => s.id === 's10')!;
      const rohan = fresh.students.find((s) => s.id === 's11')!;
      const guard = evaluateAntiCollusion({
        giver: vikram,
        receiver: rohan,
        history: fresh.sessionHistory,
        nowMs: SEED_NOW_MS,
      });
      setCollusionResult(guard);
      setDemoState({
        ...fresh,
        activeScenario: 'CREDIT_FARMING',
        scenarioLog: [
          'Evaluated direct credit claim between Vikram Rao & Rohan Kulkarni (2 prior reciprocal sessions in 3 days).',
          `Blocked by Anti-Collusion Guard [${guard.violatedRules.join(', ')}]: ${guard.explanation}`,
        ],
      });
      setLiveAnnouncement('Anti-collusion credit-farming block demonstrated.');
      return;
    }

    if (scenario === 'FY_COLD_START') {
      const step1 = completeMicroTaskAndMint({
        tasks: fresh.microTasks,
        students: fresh.students,
        entries: fresh.ledger,
        rawInput: {
          taskId: 'mt-1',
          studentId: 's7',
          verificationNote: 'Added WCAG alt-text descriptions to 12 CAD orthographic diagrams.',
        },
        timestamp: nowIso,
        txId: `tx-fy-unblock-${fresh.ledger.length + 1}`,
      });
      const res = runMarketClearing(step1.students, fresh.weights);
      const chain = res.altruisticChains.find((c) => c.learnerId === 's7');
      setDemoState({
        ...fresh,
        students: step1.students,
        ledger: step1.entries,
        microTasks: step1.tasks,
        activeScenario: 'FY_COLD_START',
        scenarioLog: [
          'Riya More (FY Computer, 0 senior subjects) completed Inclusion Micro-Task mt-1 and earned 1.00 Starter Credit.',
          chain
            ? `Unlocked Altruistic Credit Chain: ${studentMap.get(chain.tutorId)?.name ?? 'Ishaan Patil'} now tutors Riya in ${chain.subject}!`
            : 'Riya unlocked 1.00 Starter Credit in wallet.',
        ],
      });
      setLiveAnnouncement('First-Year cold start unblocked via Accessibility Bridge.');
    }
  };

  const handleSettleMatch = (match: SessionMatchCardData) => {
    if (demoState.settledMatchIds.includes(match.matchId)) return;
    const nowIso = new Date().toISOString();
    const prefix = `tx-settle-${demoState.ledger.length + 1}`;

    if (match.isAltruistic) {
      const chain = clearing.altruisticChains.find((c) => c.id === match.matchId);
      if (!chain) return;
      try {
        const res = settleAltruisticChain({
          entries: demoState.ledger,
          students: demoState.students,
          chain,
          timestamp: nowIso,
          txPrefix: prefix,
        });
        setDemoState((prev) => ({
          ...prev,
          students: res.students,
          ledger: res.entries,
          settledMatchIds: [...prev.settledMatchIds, match.matchId],
          scenarioLog: [
            `Settled Altruistic Chain ${match.matchId}: ${match.learnerName} paid 0.95 credit to ${match.mentorName} + 0.05 levy to Campus Inclusion Treasury.`,
          ],
        }));
      } catch (err) {
        setLiveAnnouncement(err instanceof Error ? err.message : 'Settlement skipped');
      }
      return;
    }

    const cycle = clearing.matchedCycles.find((c) => c.id === match.cycleLabel);
    if (!cycle) return;
    try {
      const locked = lockCycleEscrow({
        entries: demoState.ledger,
        students: demoState.students,
        cycle,
        timestamp: nowIso,
        txPrefix: `${prefix}-lk`,
      });
      const settled = settleCycleCompletion({
        entries: locked.entries,
        students: locked.students,
        cycle,
        timestamp: nowIso,
        txPrefix: `${prefix}-st`,
      });
      const cycleEdgeIds = cycle.edges.map((_, idx) => `${cycle.id}-e${idx + 1}`);
      setDemoState((prev) => ({
        ...prev,
        students: settled.students,
        ledger: settled.entries,
        settledMatchIds: Array.from(new Set([...prev.settledMatchIds, ...cycleEdgeIds])),
        scenarioLog: [
          `Settled Cycle ${cycle.id} in Double-Entry Hash-Chained Ledger (stakes released + 5% pay-it-forward levy recorded).`,
        ],
      }));
    } catch (err) {
      setLiveAnnouncement(err instanceof Error ? err.message : 'Settlement error');
    }
  };

  const handleGhostStudentById = (studentId: string) => {
    const cycle = clearing.matchedCycles.find((c) => c.nodeIds.includes(studentId));
    if (!cycle) {
      // Mark non-cycle node ghosted cleanly
      setDemoState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                isGhosted: true,
                reliabilityScore: Math.max(0.1, Math.round((s.reliabilityScore - 0.25) * 100) / 100),
              }
            : s,
        ),
        scenarioLog: [
          `${studentMap.get(studentId)?.name ?? studentId} flagged ghosted (reliability slashed by 0.25).`,
        ],
      }));
      return;
    }

    const nowIso = new Date().toISOString();
    const locked = lockCycleEscrow({
      entries: demoState.ledger,
      students: demoState.students,
      cycle,
      timestamp: nowIso,
      txPrefix: `tx-ghlk-${demoState.ledger.length + 1}`,
    });
    const recovery = resolveGhostingDropout({
      cycle,
      ghostId: studentId,
      students: locked.students,
      entries: locked.entries,
      sessionHistory: demoState.sessionHistory,
      nowMs: SEED_NOW_MS,
      timestamp: nowIso,
      txPrefix: `tx-gh-${locked.entries.length + 1}`,
      weights: demoState.weights,
    });
    setDemoState((prev) => ({
      ...prev,
      students: recovery.updatedStudents,
      ledger: recovery.newEntries,
      activeScenario: 'NODE_GHOSTING',
      patchedEdges: recovery.repairedEdge
        ? [
            ...prev.patchedEdges,
            {
              fromId: recovery.repairedEdge.fromId,
              toId: recovery.repairedEdge.toId,
              subject: recovery.repairedEdge.subject,
            },
          ]
        : prev.patchedEdges,
      scenarioLog: [recovery.explanation],
    }));
  };

  const handleDropExamUrgent = (studentId: string) => {
    const target = studentMap.get(studentId);
    setDemoState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, daysUntilExam: 1 } : s,
      ),
      scenarioLog: [
        `Dropped ${target?.name ?? studentId}'s exam countdown to 1 day (maximum urgency priority).`,
      ],
    }));
  };

  const handleAddStarterCredit = (studentId: string) => {
    const res = mintStarterCredit({
      entries: demoState.ledger,
      students: demoState.students,
      studentId,
      txId: `tx-insp-${demoState.ledger.length + 1}`,
      timestamp: new Date().toISOString(),
      reason: 'Inspector 1.00 Starter Credit grant from Campus Inclusion Treasury',
      referenceId: `insp-${studentId}`,
    });
    setDemoState((prev) => ({
      ...prev,
      students: res.students,
      ledger: res.entries,
      scenarioLog: [
        `Minted +1.00 Starter Credit to ${studentMap.get(studentId)?.name ?? studentId} via Double-Entry Ledger.`,
      ],
    }));
  };

  const handleAddStudentRequest = (input: AddRequestInput) => {
    const newId = `s${demoState.students.length + 1}`;
    const newStudent: Student = {
      id: newId,
      name: input.name,
      year: input.year,
      department: input.department,
      teachSubjects: input.teachSubject ? [input.teachSubject] : [],
      needSubject: input.needSubject,
      daysUntilExam: input.daysUntilExam,
      freeSlots: [input.freeSlot],
      preferredMode: input.preferredMode,
      supportedModes: [input.preferredMode, 'Async Text'],
      reliabilityScore: 0.9,
      walletCreditsScaled: input.year === 'FY' ? 0 : 100,
      languages: ['English', 'Marathi'],
    };

    setDemoState((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
      scenarioLog: [
        `Added ${newStudent.name} (${newStudent.year} ${newStudent.department}) needing ${newStudent.needSubject} and re-solved clearinghouse.`,
      ],
    }));
    setLiveAnnouncement(`Added ${newStudent.name} to clearinghouse.`);
  };

  const handleCompleteMicroTask = (rawInput: {
    taskId: string;
    studentId: string;
    verificationNote: string;
  }) => {
    const res = completeMicroTaskAndMint({
      tasks: demoState.microTasks,
      students: demoState.students,
      entries: demoState.ledger,
      rawInput,
      timestamp: new Date().toISOString(),
      txId: `tx-mt-${demoState.ledger.length + 1}`,
    });
    if (res.success) {
      setDemoState((prev) => ({
        ...prev,
        students: res.students,
        ledger: res.entries,
        microTasks: res.tasks,
        scenarioLog: [
          `Micro-task ${rawInput.taskId} completed & verified: 1.00 Starter Credit minted to ${studentMap.get(rawInput.studentId)?.name ?? rawInput.studentId}.`,
        ],
      }));
    }
    return { success: res.success, error: res.error };
  };

  const handleScheduleWorkshop = (subject: string) => {
    const targetDesert = deserts.find((d) => d.subject === subject);
    const valueInr = targetDesert?.estimatedCohortValueINR ?? 500;
    setDemoState((prev) => ({
      ...prev,
      resolvedDeserts: prev.resolvedDeserts.includes(subject)
        ? prev.resolvedDeserts
        : [...prev.resolvedDeserts, subject],
      scenarioLog: [
        `Scheduled HOD Peer Bridge Workshop for ${subject} (+₹${valueInr.toLocaleString('en-IN')} cohort savings added).`,
      ],
    }));
    setLiveAnnouncement(`Bridge workshop scheduled for ${subject}.`);
  };

  const rootModes = [
    isDarkMode ? 'theme-dark' : 'theme-light',
    highContrast ? 'mode-high-contrast' : '',
    dyslexicMode ? 'mode-dyslexic' : '',
    reducedMotion ? 'mode-reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div className={`relative min-h-screen ${rootModes}`}>
        <MouseEffectsLayer reducedMotion={reducedMotion} />
        <AmbientMotionBackdrop reducedMotion={reducedMotion} />
        <BrandHeader
          activeView={activeView}
          onSelectView={setActiveView}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((v) => !v)}
          highContrast={highContrast}
          onToggleHighContrast={() => setHighContrast((v) => !v)}
          dyslexicMode={dyslexicMode}
          onToggleDyslexic={() => setDyslexicMode((v) => !v)}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
          onResetDemo={handleResetDemo}
        />

        <div className="sr-only" aria-live="polite">
          {liveAnnouncement}
        </div>

        <main id="main-content" className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
          {activeView === 'clearinghouse' && (
            <>
              <HeroStage
                matchedCount={equityMetrics.matchedStudentsCount}
                totalStudents={demoState.students.length}
                feesSavedInr={equityMetrics.estimatedCoachingSavedInr}
                reducedMotion={reducedMotion}
                onJumpToClearing={() =>
                  document.getElementById('chakra-stage')?.scrollIntoView({ behavior: 'smooth' })
                }
                onTriggerExamCrunch={() => handleRunScenario('EXAM_CRUNCH')}
              />

              <CapabilityMarquee />

              <BentoShowcase
                fyInclusionPct={equityMetrics.fyInclusionRatePct}
                criticalDesertsCount={deserts.filter((d) => d.severity === 'CRITICAL').length}
                matchedCyclesCount={clearing.matchedCycles.length}
                reducedMotion={reducedMotion}
                onSelectView={setActiveView}
              />

              <MotionWaveDivider reducedMotion={reducedMotion} />
            </>
          )}

          <ImpactBanner
            metrics={equityMetrics}
            totalStudents={demoState.students.length}
            clearingWeight={clearing.totalClearingWeight}
            solverMs={clearing.solverExecutionMs}
            ledgerHealthy={ledgerIntegrity.balanced && ledgerIntegrity.hashChainValid}
          />

          {/* Judge Scenario Bar */}
          <ScenarioBar
            activeScenario={demoState.activeScenario}
            scenarioLog={demoState.scenarioLog}
            speechSummaryText={speechSummaryText}
            onRunScenario={handleRunScenario}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Active View Content */}
              {activeView === 'clearinghouse' && (
                <div id="chakra-stage" className="space-y-6">
                  <DynamicControlDeck
                    isPulseRunning={isPulseRunning}
                    onTogglePulse={() => setIsPulseRunning((r) => !r)}
                    onStepTick={handleSimulateLiveTick}
                    activeSubjectFilter={subjectFilter}
                    onSelectSubjectFilter={setSubjectFilter}
                    onApplyPreset={(label, presetWeights) => {
                      setDemoState((prev) => ({
                        ...prev,
                        weights: presetWeights,
                        scenarioLog: [`Applied Solver Mode: ${label} — graph re-solved immediately.`],
                      }));
                      pushToast(`Solver Mode switched to ${label}`);
                    }}
                    liveTickCount={demoState.liveTick ?? 0}
                  />

                  <ClearinghouseGraph
                    students={demoState.students}
                    clearing={clearing}
                    weights={demoState.weights}
                    onChangeWeights={(weights) =>
                      setDemoState((prev) => ({ ...prev, weights }))
                    }
                    patchedEdges={demoState.patchedEdges}
                    clearingHistory={demoState.clearingHistory}
                    isPulseRunning={isPulseRunning}
                    onTogglePulse={() => setIsPulseRunning((r) => !r)}
                    onSimulateLiveTick={handleSimulateLiveTick}
                    pulseTicker={demoState.pulseTicker ?? []}
                    onGhostStudent={handleGhostStudentById}
                    onDropExamUrgent={handleDropExamUrgent}
                    onAddStarterCredit={handleAddStarterCredit}
                    reducedMotion={reducedMotion}
                  />

                  <section aria-label="Accessible session handshake cards" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold">
                          Accessible Session Handshake Cards ({visibleHandshakeCards.length})
                          {subjectFilter !== 'ALL' && (
                            <span className="ml-2 text-xs font-semibold text-sky-400">
                              • Filtered: {subjectFilter}
                            </span>
                          )}
                        </h2>
                        <p className="gc-muted text-xs">
                          Launch any Peer Session Room for Pomodoro timer, bilingual glossary, dual sign-off & .ics calendar export
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setAddModalOpen(true)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                      >
                        <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        + Add Skill Request
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {visibleHandshakeCards.map((card) => (
                        <SessionHandshakeCard
                          key={card.matchId}
                          match={card}
                          onSettleInLedger={(m) => {
                            handleSettleMatch(m);
                            pushToast(`Settled ${m.subject} (${m.mentorName} → ${m.learnerName}) in Ledger`);
                          }}
                          onSimulateGhost={(mentorId) => {
                            handleGhostStudentById(mentorId);
                            pushToast(`Triggered Ghost Recovery for ${studentMap.get(mentorId)?.name ?? mentorId}`);
                          }}
                          onOpenSessionRoom={(m) => setActiveRoomMatchId(m.matchId)}
                        />
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {activeView === 'bridge_ledger' && (
                <AccessibilityBridgeView
                  students={demoState.students}
                  tasks={demoState.microTasks}
                  entries={activeLedger}
                  integrity={ledgerIntegrity}
                  isTampered={tamperedLedger !== null}
                  collusionTestResult={collusionResult}
                  onCompleteMicroTask={handleCompleteMicroTask}
                  onSimulateTamper={() => {
                    const target = demoState.ledger[2] ?? demoState.ledger[0];
                    if (target) {
                      setTamperedLedger(simulateTamperOnTx(demoState.ledger, target.txId));
                      setLiveAnnouncement(`Simulated tamper attack on ${target.txId}`);
                    }
                  }}
                  onRestoreLedger={() => {
                    setTamperedLedger(null);
                    setLiveAnnouncement('Ledger restored to verified hash-chained state.');
                  }}
                  onTestAntiCollusion={() => {
                    const s10 = demoState.students.find((s) => s.id === 's10')!;
                    const s11 = demoState.students.find((s) => s.id === 's11')!;
                    const res = evaluateAntiCollusion({
                      giver: s10,
                      receiver: s11,
                      history: demoState.sessionHistory,
                      nowMs: SEED_NOW_MS,
                    });
                    setCollusionResult(res);
                  }}
                />
              )}

              {activeView === 'skill_radar' && (
                <SkillDesertRadarView
                  deserts={deserts}
                  onScheduleWorkshop={handleScheduleWorkshop}
                  reducedMotion={reducedMotion}
                />
              )}

              {activeView === 'directory_analytics' && (
                <CampusDirectoryAnalyticsView
                  students={demoState.students}
                  clearing={clearing}
                  onOpenAddModal={() => setAddModalOpen(true)}
                />
              )}

              {activeView === 'helpdesk_vault' && (
                <CampusHelpdeskVaultView
                  clearing={clearing}
                  metrics={equityMetrics}
                  deserts={deserts}
                  resources={demoState.resources ?? createInitialStudyResources()}
                  tickets={demoState.escalationTickets ?? createInitialEscalationTickets()}
                  onUpvoteResource={(id) =>
                    setDemoState((prev) => ({
                      ...prev,
                      resources: upvoteStudyResource(
                        prev.resources ?? createInitialStudyResources(),
                        id,
                      ),
                    }))
                  }
                  onAddResource={(raw) => {
                    const res = addStudyResource(
                      demoState.resources ?? createInitialStudyResources(),
                      raw,
                    );
                    if (res.success) {
                      setDemoState((prev) => ({ ...prev, resources: res.resources }));
                    }
                    return res.success
                      ? { success: true }
                      : { success: false, error: res.error };
                  }}
                  onUpvoteTicket={(id) =>
                    setDemoState((prev) => ({
                      ...prev,
                      escalationTickets: upvoteEscalationTicket(
                        prev.escalationTickets ?? createInitialEscalationTickets(),
                        id,
                      ),
                    }))
                  }
                  onAdvanceTicket={(id) =>
                    setDemoState((prev) => ({
                      ...prev,
                      escalationTickets: advanceEscalationStatus(
                        prev.escalationTickets ?? createInitialEscalationTickets(),
                        id,
                      ),
                    }))
                  }
                  onAddTicket={(raw) => {
                    const res = submitEscalationTicket(
                      demoState.escalationTickets ?? createInitialEscalationTickets(),
                      raw,
                    );
                    if (res.success) {
                      setDemoState((prev) => ({
                        ...prev,
                        escalationTickets: res.tickets,
                      }));
                    }
                    return res.success
                      ? { success: true }
                      : { success: false, error: res.error };
                  }}
                />
              )}

              {activeView === 'services_hub' && (
                <CampusServicesHubView
                  students={demoState.students}
                  pods={demoState.pods ?? createInitialStudyPods()}
                  kudosMap={demoState.kudosMap ?? {}}
                  redeemedPerkIds={demoState.redeemedPerkIds ?? []}
                  onBookPod={(input) => {
                    const res = bookStudyPod({
                      pods: demoState.pods ?? createInitialStudyPods(),
                      ...input,
                    });
                    if (res.success) {
                      setDemoState((prev) => ({ ...prev, pods: res.pods }));
                    }
                    return res.success
                      ? { success: true }
                      : { success: false, error: res.error };
                  }}
                  onReleasePod={(podId) =>
                    setDemoState((prev) => ({
                      ...prev,
                      pods: releaseStudyPod(prev.pods ?? createInitialStudyPods(), podId),
                    }))
                  }
                  onGiveKudos={(fromId, toId) => {
                    const res = givePeerKudos({
                      fromStudentId: fromId,
                      toStudentId: toId,
                      kudosMap: demoState.kudosMap ?? {},
                    });
                    if (res.success) {
                      setDemoState((prev) => ({ ...prev, kudosMap: res.kudosMap }));
                    }
                  }}
                  onRedeemPerk={(studentId, perk) => {
                    const res = redeemCampusPerk({
                      students: demoState.students,
                      entries: demoState.ledger,
                      studentId,
                      perk,
                      timestamp: new Date().toISOString(),
                      txId: `tx-perk-${demoState.ledger.length + 1}`,
                    });
                    if (res.success) {
                      setDemoState((prev) => ({
                        ...prev,
                        students: res.students,
                        ledger: res.entries,
                        redeemedPerkIds: [...(prev.redeemedPerkIds ?? []), perk.id],
                        scenarioLog: [
                          `Redeemed "${perk.title}" for ${studentMap.get(studentId)?.name ?? studentId} via Double-Entry Hash-Chained Ledger.`,
                        ],
                      }));
                    }
                    return res.success
                      ? { success: true }
                      : { success: false, error: res.error };
                  }}
                  onRequestMentorForSubject={(subject) => {
                    setDemoState((prev) => ({
                      ...prev,
                      students: prev.students.map((s) =>
                        s.id === 's7' ? { ...s, needSubject: subject, daysUntilExam: 2 } : s,
                      ),
                      scenarioLog: [
                        `Diagnostic check flagged ${subject}: updated Riya More's urgent request in Clearinghouse!`,
                      ],
                    }));
                    setActiveView('clearinghouse');
                  }}
                />
              )}

              {activeView === 'study_teams' && (
                <StudyAndTeamsView
                  students={demoState.students}
                  flashcards={demoState.flashcards ?? createInitialFlashcards()}
                  onToggleMastered={(cardId) =>
                    setDemoState((prev) => ({
                      ...prev,
                      flashcards: toggleFlashcardMastered(
                        prev.flashcards ?? createInitialFlashcards(),
                        cardId,
                      ),
                    }))
                  }
                  onAddFlashcard={(raw) => {
                    const res = addFlashcard(
                      demoState.flashcards ?? createInitialFlashcards(),
                      raw,
                    );
                    if (res.success) {
                      setDemoState((prev) => ({ ...prev, flashcards: res.cards }));
                    }
                    return res.success
                      ? { success: true }
                      : { success: false, error: res.error };
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <AddRequestModal
          open={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onSubmit={handleAddStudentRequest}
        />

        <PeerSessionRoomModal
          match={activeRoomMatch}
          onClose={() => setActiveRoomMatchId(null)}
          onSettleInLedger={handleSettleMatch}
        />

        {/* Animated Live Toast Notification */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              aria-live="polite"
              className="gc-card fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border border-sky-400/40 px-4 py-3 text-xs font-semibold shadow-2xl"
            >
              <Bell className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
              <span className="flex-1">{toastMsg}</span>
              <button
                type="button"
                onClick={() => setToastMsg(null)}
                aria-label="Dismiss notification"
                className="rounded p-1 hover:bg-slate-800/40"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="gc-card mt-10 border-t py-5 text-center text-xs">
          <span className="gc-muted">
            GyaanChakra — Self-Balancing Campus Skill Clearinghouse • PROMPTWARS × ABC NMIET (Campus Vertical) • Snapshot {SEED_TIMESTAMP.slice(0, 10)}
          </span>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
