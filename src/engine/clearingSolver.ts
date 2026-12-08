import { DEFAULT_POLICY_WEIGHTS, normalizePolicyWeights } from '../schemas/validation';
import type {
  AltruisticChain,
  ClearingCycle,
  ClearingResult,
  CompatibilityEdge,
  PolicyWeights,
  Student,
} from '../types/economy';

export const BASE_SKILL_PRICE_GP = 10;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeSubject(subject: string): string {
  return subject.trim().toLowerCase();
}

function supportsAsync(student: Student): boolean {
  return (
    student.preferredMode === 'Async Text' ||
    student.supportedModes.includes('Async Text')
  );
}

/**
 * Computes dynamic integer Gyaan Points (GP) price for a subject:
 * base * clamp(demand / max(1, supply), 0.5, 2.0), rounded to integer GP.
 */
export function priceFor(
  subject: string,
  students: readonly Student[],
  baseGp = BASE_SKILL_PRICE_GP,
): number {
  const target = normalizeSubject(subject);
  const active = students.filter((s) => !s.isGhosted);
  const demand = active.filter((s) => normalizeSubject(s.needSubject) === target).length;
  const supply = active.filter((s) =>
    s.teachSubjects.some((t) => normalizeSubject(t) === target),
  ).length;

  if (demand === 0 && supply === 0) return baseGp;
  const ratio = demand / Math.max(1, supply);
  return Math.round(baseGp * clamp(ratio, 0.5, 2.0));
}

/**
 * Computes compatibility edge weight w(u, v) on 0..100 scale:
 * w(u, v) = round(W_u * U(v) + W_o * O(u, v) + W_a * A(u, v) + W_r * R(u))
 */
export function computeCompatibilityEdge(
  mentor: Student,
  learner: Student,
  rawWeights: PolicyWeights = DEFAULT_POLICY_WEIGHTS,
): CompatibilityEdge | null {
  if (mentor.id === learner.id) return null;
  if (mentor.isGhosted || learner.isGhosted) return null;

  const normalizedNeed = normalizeSubject(learner.needSubject);
  const matchedSubject = mentor.teachSubjects.find(
    (sub) => normalizeSubject(sub) === normalizedNeed,
  );
  if (!matchedSubject) return null;

  const learnerSlots = new Set(learner.freeSlots);
  const sharedSlots = mentor.freeSlots.filter((slot) => learnerSlots.has(slot));
  const asyncFallback =
    sharedSlots.length === 0 && supportsAsync(mentor) && supportsAsync(learner);

  if (sharedSlots.length === 0 && !asyncFallback) {
    return null;
  }

  const weights = normalizePolicyWeights(rawWeights);

  const urgencyScore = clamp(1 - learner.daysUntilExam / 14, 0.15, 1.0);
  const minSlots = Math.max(1, Math.min(mentor.freeSlots.length, learner.freeSlots.length));
  const overlapScore = sharedSlots.length > 0 ? sharedSlots.length / minSlots : 0.75;
  const accessibilityScore = mentor.supportedModes.includes(learner.preferredMode)
    ? 1.0
    : 0.35;
  const reliabilityScore = clamp(mentor.reliabilityScore, 0.0, 1.0);

  const weight = Math.round(
    weights.urgency * urgencyScore +
      weights.slotOverlap * overlapScore +
      weights.accessibility * accessibilityScore +
      weights.reliability * reliabilityScore,
  );

  return {
    fromId: mentor.id,
    toId: learner.id,
    subject: matchedSubject,
    weight: clamp(weight, 0, 100),
    breakdown: {
      urgencyScore: Math.round(urgencyScore * 100) / 100,
      overlapScore: Math.round(overlapScore * 100) / 100,
      accessibilityScore: Math.round(accessibilityScore * 100) / 100,
      reliabilityScore: Math.round(reliabilityScore * 100) / 100,
    },
    sharedSlots,
    isAsyncFallback: asyncFallback,
  };
}

/**
 * Builds directed compatibility graph G = (V, E).
 */
export function buildCompatibilityGraph(
  students: readonly Student[],
  weights: PolicyWeights = DEFAULT_POLICY_WEIGHTS,
): CompatibilityEdge[] {
  const edges: CompatibilityEdge[] = [];
  for (const mentor of students) {
    for (const learner of students) {
      const edge = computeCompatibilityEdge(mentor, learner, weights);
      if (edge) {
        edges.push(edge);
      }
    }
  }
  return edges;
}

/**
 * Canonicalizes a directed cycle so the lexicographically smallest node ID is first,
 * preserving directed edge order.
 */
export function canonicalizeCycle(
  nodeIds: readonly string[],
  edges: readonly CompatibilityEdge[],
): { nodeIds: string[]; edges: CompatibilityEdge[]; key: string } {
  if (nodeIds.length === 0) {
    return { nodeIds: [], edges: [], key: '' };
  }
  let minIdx = 0;
  for (let i = 1; i < nodeIds.length; i += 1) {
    if (nodeIds[i]! < nodeIds[minIdx]!) {
      minIdx = i;
    }
  }

  const rotatedNodes = [...nodeIds.slice(minIdx), ...nodeIds.slice(0, minIdx)];
  const rotatedEdges = [...edges.slice(minIdx), ...edges.slice(0, minIdx)];
  return {
    nodeIds: rotatedNodes,
    edges: rotatedEdges,
    key: rotatedNodes.join('->'),
  };
}

/**
 * Enumerates all simple directed cycles of length k in {2, 3, 4} using bounded DFS,
 * deduplicated by canonical node rotation.
 */
export function enumerateCandidateCycles(
  students: readonly Student[],
  edges: readonly CompatibilityEdge[],
  maxCycleLength = 4,
): ClearingCycle[] {
  const adjacency = new Map<string, CompatibilityEdge[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.fromId) ?? [];
    list.push(edge);
    adjacency.set(edge.fromId, list);
  }

  const activeIds = students
    .filter((s) => !s.isGhosted)
    .map((s) => s.id)
    .sort();

  const seenKeys = new Set<string>();
  const cycles: ClearingCycle[] = [];

  const dfs = (
    startId: string,
    currentId: string,
    visited: Set<string>,
    pathNodes: string[],
    pathEdges: CompatibilityEdge[],
  ) => {
    const outgoing = (adjacency.get(currentId) ?? []).sort((a, b) =>
      a.toId.localeCompare(b.toId),
    );

    for (const edge of outgoing) {
      const nextId = edge.toId;
      if (nextId < startId) continue;

      if (nextId === startId) {
        if (pathNodes.length >= 2 && pathNodes.length <= maxCycleLength) {
          const allEdges = [...pathEdges, edge];
          const canonical = canonicalizeCycle(pathNodes, allEdges);
          if (!seenKeys.has(canonical.key)) {
            seenKeys.add(canonical.key);
            const totalWeight = canonical.edges.reduce((sum, e) => sum + e.weight, 0);
            cycles.push({
              id: `C-${canonical.nodeIds.join('-')}`,
              nodeIds: canonical.nodeIds,
              edges: canonical.edges,
              totalWeight,
              status: 'PROPOSED',
            });
          }
        }
        continue;
      }

      if (!visited.has(nextId) && pathNodes.length < maxCycleLength) {
        visited.add(nextId);
        pathNodes.push(nextId);
        pathEdges.push(edge);
        dfs(startId, nextId, visited, pathNodes, pathEdges);
        pathEdges.pop();
        pathNodes.pop();
        visited.delete(nextId);
      }
    }
  };

  for (const startId of activeIds) {
    dfs(startId, startId, new Set([startId]), [startId], []);
  }

  return cycles.sort((a, b) => {
    if (b.totalWeight !== a.totalWeight) return b.totalWeight - a.totalWeight;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Maximum-Weight Vertex-Disjoint Cycle Packing:
 * Uses exact branch-and-bound for <= 30 candidate cycles and deterministic greedy fallback if larger.
 */
export function selectVertexDisjointCycles(
  candidates: readonly ClearingCycle[],
): ClearingCycle[] {
  if (candidates.length === 0) return [];

  if (candidates.length <= 30) {
    let bestWeight = -1;
    let bestSelection: ClearingCycle[] = [];

    // Prefix suffix upper-bound for branch-and-bound pruning
    const suffixMax = new Array<number>(candidates.length + 1).fill(0);
    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      suffixMax[i] = suffixMax[i + 1]! + candidates[i]!.totalWeight;
    }

    const search = (
      idx: number,
      usedNodes: Set<string>,
      chosen: ClearingCycle[],
      currentWeight: number,
    ) => {
      if (currentWeight + suffixMax[idx]! <= bestWeight) return;

      if (idx === candidates.length) {
        if (currentWeight > bestWeight) {
          bestWeight = currentWeight;
          bestSelection = [...chosen];
        }
        return;
      }

      const cand = candidates[idx]!;
      const conflict = cand.nodeIds.some((id) => usedNodes.has(id));

      if (!conflict) {
        cand.nodeIds.forEach((id) => usedNodes.add(id));
        chosen.push(cand);
        search(idx + 1, usedNodes, chosen, currentWeight + cand.totalWeight);
        chosen.pop();
        cand.nodeIds.forEach((id) => usedNodes.delete(id));
      }

      search(idx + 1, usedNodes, chosen, currentWeight);
    };

    search(0, new Set<string>(), [], 0);
    return bestSelection;
  }

  // Deterministic weight-descending greedy fallback
  const used = new Set<string>();
  const selected: ClearingCycle[] = [];
  for (const cand of candidates) {
    if (cand.nodeIds.some((id) => used.has(id))) continue;
    cand.nodeIds.forEach((id) => used.add(id));
    selected.push(cand);
  }
  return selected;
}

/**
 * Runs the Weighted Market-Clearing Solver:
 * 1. Builds compatibility graph using PolicyWeights.
 * 2. Enumerates & packs vertex-disjoint 2..4 hop cycles.
 * 3. Resolves Altruistic Credit Chains for 0-teach students holding >= 1.0 credit (100 scaled).
 * 4. Computes dynamic skill prices & solver execution latency.
 */
export function runMarketClearing(
  students: readonly Student[],
  rawWeights: PolicyWeights = DEFAULT_POLICY_WEIGHTS,
): ClearingResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

  const edges = buildCompatibilityGraph(students, rawWeights);
  const candidateCycles = enumerateCandidateCycles(students, edges, 4);
  const matchedCycles = selectVertexDisjointCycles(candidateCycles).map((cycle, idx) => ({
    ...cycle,
    id: `C${idx + 1}`,
    status: 'ESCROWED' as const,
  }));

  const matchedStudentIds = new Set<string>();
  for (const cycle of matchedCycles) {
    cycle.nodeIds.forEach((id) => matchedStudentIds.add(id));
  }

  // Altruistic Credit Chains: students with walletCreditsScaled >= 100 & teachSubjects.length === 0
  const altruisticChains: AltruisticChain[] = [];
  const altruisticCandidates = students
    .filter(
      (s) =>
        !s.isGhosted &&
        !matchedStudentIds.has(s.id) &&
        s.teachSubjects.length === 0 &&
        s.walletCreditsScaled >= 100,
    )
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const learner of altruisticCandidates) {
    // Prefer an unmatched tutor first; fallback to any compatible active tutor if all are in cycles.
    const compatibleEdges = edges
      .filter((e) => e.toId === learner.id)
      .sort((a, b) => {
        const aBusy = matchedStudentIds.has(a.fromId) ? 1 : 0;
        const bBusy = matchedStudentIds.has(b.fromId) ? 1 : 0;
        if (aBusy !== bBusy) return aBusy - bBusy;
        if (b.weight !== a.weight) return b.weight - a.weight;
        return a.fromId.localeCompare(b.fromId);
      });

    const bestEdge = compatibleEdges[0];
    if (!bestEdge) continue;

    altruisticChains.push({
      id: `ALT-${altruisticChains.length + 1}`,
      tutorId: bestEdge.fromId,
      learnerId: learner.id,
      subject: bestEdge.subject,
      edge: bestEdge,
      status: 'ESCROWED',
    });
    matchedStudentIds.add(learner.id);
    matchedStudentIds.add(bestEdge.fromId);
  }

  const unmatchedStudentIds = students
    .filter((s) => !s.isGhosted && !matchedStudentIds.has(s.id))
    .map((s) => s.id);

  const cycleWeight = matchedCycles.reduce((sum, c) => sum + c.totalWeight, 0);
  const altWeight = altruisticChains.reduce((sum, a) => sum + a.edge.weight, 0);
  const totalClearingWeight = cycleWeight + altWeight;

  // Dynamic prices for all known subjects
  const allSubjects = new Set<string>();
  for (const s of students) {
    if (s.needSubject) allSubjects.add(s.needSubject);
    s.teachSubjects.forEach((sub) => allSubjects.add(sub));
  }
  const dynamicPrices: Record<string, number> = {};
  for (const subject of allSubjects) {
    dynamicPrices[subject] = priceFor(subject, students);
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : 0;
  const solverExecutionMs = Math.max(0.05, Math.round((t1 - t0) * 100) / 100);

  return {
    edges,
    candidateCycles,
    matchedCycles,
    altruisticChains,
    unmatchedStudentIds,
    totalClearingWeight,
    solverExecutionMs,
    dynamicPrices,
  };
}
