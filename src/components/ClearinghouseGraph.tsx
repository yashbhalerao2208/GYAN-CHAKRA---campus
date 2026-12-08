import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Clock,
  Layers,
  Network,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Table2,
  UserX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { ClearingHistoryPoint } from '../engine/liveSimulator';
import { DEFAULT_POLICY_WEIGHTS, normalizePolicyWeights } from '../schemas/validation';
import type {
  ClearingResult,
  Department,
  PolicyWeights,
  Student,
} from '../types/economy';

interface ClearinghouseGraphProps {
  students: readonly Student[];
  clearing: ClearingResult;
  weights: PolicyWeights;
  onChangeWeights: (weights: PolicyWeights) => void;
  patchedEdges?: ReadonlyArray<{ fromId: string; toId: string; subject: string }>;
  clearingHistory?: readonly ClearingHistoryPoint[];
  isPulseRunning: boolean;
  onTogglePulse: () => void;
  onSimulateLiveTick: () => void;
  pulseTicker: readonly string[];
  onGhostStudent: (studentId: string) => void;
  onDropExamUrgent: (studentId: string) => void;
  onAddStarterCredit: (studentId: string) => void;
  reducedMotion: boolean;
}

type GraphMode = 'ring' | 'cluster' | 'table';

const DEPT_PATTERN_ID: Record<Department, string> = {
  Computer: 'pat-diag-comp',
  Mechanical: 'pat-dots-mech',
  Civil: 'pat-cross-civil',
  'AI&DS': 'pat-vert-aids',
  'E&TC': 'pat-solid-entc',
  IT: 'pat-grid-it',
};

const DEPT_COLOR: Record<Department, string> = {
  Computer: '#38bdf8',
  Mechanical: '#2dd4bf',
  Civil: '#fbbf24',
  'AI&DS': '#a78bfa',
  'E&TC': '#fb7185',
  IT: '#60a5fa',
};

const DEPT_SHORT: Record<Department, string> = {
  Computer: 'COMP',
  Mechanical: 'MECH',
  Civil: 'CIVIL',
  'AI&DS': 'AI&DS',
  'E&TC': 'E&TC',
  IT: 'IT',
};

const DEPT_CLUSTER_CENTERS: Record<Department, { x: number; y: number }> = {
  Computer: { x: 145, y: 125 },
  IT: { x: 340, y: 105 },
  'AI&DS': { x: 535, y: 125 },
  Mechanical: { x: 145, y: 375 },
  'E&TC': { x: 340, y: 395 },
  Civil: { x: 535, y: 375 },
};

const CYCLE_COLORS = ['#38bdf8', '#a78bfa', '#34d399'];
const CYCLE_DASH = ['', '9 4', '4 3'];

function buildCurvedChord(
  from: { x: number; y: number },
  to: { x: number; y: number },
  cx: number,
  cy: number,
  pull = 0.52,
): string {
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;
  const ctrlX = Math.round(midX + (cx - midX) * pull);
  const ctrlY = Math.round(midY + (cy - midY) * pull);
  return `M ${from.x} ${from.y} Q ${ctrlX} ${ctrlY} ${to.x} ${to.y}`;
}

export function ClearinghouseGraph({
  students,
  clearing,
  weights,
  onChangeWeights,
  patchedEdges = [],
  clearingHistory = [],
  isPulseRunning,
  onTogglePulse,
  onSimulateLiveTick,
  pulseTicker,
  onGhostStudent,
  onDropExamUrgent,
  onAddStarterCredit,
  reducedMotion,
}: ClearinghouseGraphProps) {
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [graphMode, setGraphMode] = useState<GraphMode>('ring');

  const normalized = normalizePolicyWeights(weights);
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const cx = 340;
  const cy = 250;
  const radius = 196;
  const positions = new Map<string, { x: number; y: number }>();

  if (graphMode === 'ring') {
    students.forEach((student, index) => {
      const angle = (index / Math.max(1, students.length)) * Math.PI * 2 - Math.PI / 2;
      positions.set(student.id, {
        x: Math.round(cx + radius * Math.cos(angle)),
        y: Math.round(cy + radius * Math.sin(angle)),
      });
    });
  } else {
    // Department Cluster View: group students neatly around their 6 department hubs
    const byDept = new Map<Department, Student[]>();
    students.forEach((s) => {
      const list = byDept.get(s.department) ?? [];
      list.push(s);
      byDept.set(s.department, list);
    });
    byDept.forEach((group, dept) => {
      const hub = DEPT_CLUSTER_CENTERS[dept];
      group.forEach((s, idx) => {
        const ang = (idx / Math.max(1, group.length)) * Math.PI * 2 - Math.PI / 2;
        const r = group.length === 1 ? 0 : 54;
        positions.set(s.id, {
          x: Math.round(hub.x + r * Math.cos(ang)),
          y: Math.round(hub.y + r * Math.sin(ang)),
        });
      });
    });
  }

  const matchedInCycleMap = new Map<string, string>();
  clearing.matchedCycles.forEach((c) => {
    c.nodeIds.forEach((id) => matchedInCycleMap.set(id, c.id));
  });
  const altruisticLearners = new Set(clearing.altruisticChains.map((a) => a.learnerId));
  const inspectedStudent = inspectedId ? studentMap.get(inspectedId) ?? null : null;

  // Spotlight state
  const focusId = hoveredId ?? inspectedId;
  const connectedIds = new Set<string>();
  if (focusId) {
    connectedIds.add(focusId);
    clearing.matchedCycles.forEach((c) => {
      c.edges.forEach((e) => {
        if (e.fromId === focusId || e.toId === focusId) {
          connectedIds.add(e.fromId);
          connectedIds.add(e.toId);
        }
      });
    });
    clearing.altruisticChains.forEach((a) => {
      if (a.tutorId === focusId || a.learnerId === focusId) {
        connectedIds.add(a.tutorId);
        connectedIds.add(a.learnerId);
      }
    });
  }

  const hoveredStudent = hoveredId ? studentMap.get(hoveredId) ?? null : null;
  const hoveredPos = hoveredId ? positions.get(hoveredId) ?? null : null;

  const handleSlider = (key: keyof PolicyWeights, value: number) => {
    onChangeWeights({ ...weights, [key]: value });
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Main SVG Chakra Network Graph + Cluster + Table */}
      <div className="gc-card relative rounded-2xl border p-4 xl:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">
              Living Chakra Skill-Clearing Network ({students.length} Students)
            </h2>
            <p className="gc-muted text-xs">
              Hover to spotlight pathways • Click any node for Student Inspector • Light packets show live knowledge flow
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onSimulateLiveTick}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              +1 Tick
            </button>
            <div
              className="gc-subpanel inline-flex rounded-xl border p-0.5"
              role="group"
              aria-label="Graph view mode"
            >
              {(
                [
                  ['ring', 'Ring', Network],
                  ['cluster', 'Clusters', Layers],
                  ['table', 'Table', Table2],
                ] as const
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setGraphMode(mode)}
                  aria-pressed={graphMode === mode}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    graphMode === mode
                      ? 'bg-indigo-600 text-white'
                      : 'hover:opacity-80'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {graphMode !== 'table' ? (
          <div className="relative mt-3 overflow-x-auto">
            <svg
              viewBox="0 0 680 500"
              className="mx-auto w-full max-w-[680px] rounded-2xl border border-indigo-500/20 bg-slate-950/95"
              role="img"
              aria-label="GyaanChakra animated skill exchange network graph"
            >
              <defs>
                <pattern
                  id="pat-diag-comp"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="#0c4a6e" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#38bdf8" strokeWidth="2" />
                </pattern>
                <pattern id="pat-dots-mech" width="6" height="6" patternUnits="userSpaceOnUse">
                  <rect width="6" height="6" fill="#134e4a" />
                  <circle cx="3" cy="3" r="1.4" fill="#2dd4bf" />
                </pattern>
                <pattern id="pat-cross-civil" width="7" height="7" patternUnits="userSpaceOnUse">
                  <rect width="7" height="7" fill="#78350f" />
                  <path d="M0 3.5H7M3.5 0V7" stroke="#fbbf24" strokeWidth="1.2" />
                </pattern>
                <pattern id="pat-vert-aids" width="6" height="6" patternUnits="userSpaceOnUse">
                  <rect width="6" height="6" fill="#4c1d95" />
                  <line x1="3" y1="0" x2="3" y2="6" stroke="#a78bfa" strokeWidth="2" />
                </pattern>
                <pattern id="pat-solid-entc" width="6" height="6" patternUnits="userSpaceOnUse">
                  <rect width="6" height="6" fill="#881337" />
                  <circle cx="2" cy="2" r="1" fill="#fb7185" />
                  <circle cx="5" cy="5" r="1" fill="#fb7185" />
                </pattern>
                <pattern id="pat-grid-it" width="6" height="6" patternUnits="userSpaceOnUse">
                  <rect width="6" height="6" fill="#1e3a8a" />
                  <path d="M0 3H6M3 0V6" stroke="#60a5fa" strokeWidth="1" />
                </pattern>

                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                </marker>
                <marker
                  id="arrow-alt"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2dd4bf" />
                </marker>
                <marker
                  id="arrow-patch"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
                </marker>
              </defs>

              {/* Architectural Blueprint Column Grid */}
              <g opacity="0.14" aria-hidden="true">
                {[85, 170, 255, 340, 425, 510, 595].map((gx) => (
                  <line
                    key={`gx-${gx}`}
                    x1={gx}
                    y1="0"
                    x2={gx}
                    y2="500"
                    stroke="#38bdf8"
                    strokeWidth="0.7"
                    strokeDasharray="2 4"
                  />
                ))}
                {[100, 200, 300, 400].map((gy) => (
                  <line
                    key={`gy-${gy}`}
                    x1="0"
                    y1={gy}
                    x2="680"
                    y2={gy}
                    stroke="#38bdf8"
                    strokeWidth="0.7"
                    strokeDasharray="2 4"
                  />
                ))}
              </g>

              {graphMode === 'ring' ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke="#1e293b"
                  strokeDasharray="4 6"
                  strokeWidth="1.5"
                />
              ) : (
                // Department cluster backdrops
                (Object.keys(DEPT_CLUSTER_CENTERS) as Department[]).map((dept) => {
                  const hub = DEPT_CLUSTER_CENTERS[dept];
                  return (
                    <g key={dept}>
                      <circle
                        cx={hub.x}
                        cy={hub.y}
                        r="84"
                        fill={DEPT_COLOR[dept]}
                        fillOpacity="0.06"
                        stroke={DEPT_COLOR[dept]}
                        strokeOpacity="0.28"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={hub.x}
                        y={hub.y - 68}
                        textAnchor="middle"
                        className="fill-slate-300 text-[10px] font-bold uppercase tracking-wider"
                      >
                        {dept}
                      </text>
                    </g>
                  );
                })
              )}

              {/* Ambient compatibility constellation lines */}
              {clearing.edges.slice(0, 36).map((edge, idx) => {
                const from = positions.get(edge.fromId);
                const to = positions.get(edge.toId);
                if (!from || !to) return null;
                const dimmed =
                  focusId !== null && edge.fromId !== focusId && edge.toId !== focusId;
                return (
                  <path
                    key={`amb-${idx}`}
                    d={buildCurvedChord(from, to, cx, cy, 0.42)}
                    fill="none"
                    stroke="#64748b"
                    strokeOpacity={dimmed ? 0.04 : 0.14}
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                );
              })}

              {/* Active Matched Cycle Bezier Chords + Flowing SVG Light Packets */}
              {clearing.matchedCycles.flatMap((cycle, cIdx) => {
                const color = CYCLE_COLORS[cIdx % CYCLE_COLORS.length]!;
                const dash = CYCLE_DASH[cIdx % CYCLE_DASH.length]!;
                return cycle.edges.map((edge, eIdx) => {
                  const from = positions.get(edge.fromId);
                  const to = positions.get(edge.toId);
                  if (!from || !to) return null;
                  const pathD = buildCurvedChord(from, to, cx, cy, 0.56);
                  const pathId = `chord-${cycle.id}-${eIdx}`;
                  const isHighlighted =
                    !focusId || edge.fromId === focusId || edge.toId === focusId;

                  return (
                    <g key={pathId} opacity={isHighlighted ? 1 : 0.18}>
                      <motion.path
                        id={pathId}
                        d={pathD}
                        fill="none"
                        stroke={color}
                        strokeWidth={isHighlighted && focusId ? 3.6 : 2.6}
                        strokeDasharray={dash || '10 4'}
                        className="gc-flow-chord"
                        markerEnd="url(#arrow-active)"
                        initial={reducedMotion ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                      />
                      {!reducedMotion && isHighlighted && (
                        <circle r="3.8" fill="#f8fafc">
                          <animateMotion
                            dur={`${1.8 + eIdx * 0.15}s`}
                            repeatCount="indefinite"
                            path={pathD}
                          />
                        </circle>
                      )}
                    </g>
                  );
                });
              })}

              {/* Altruistic Credit Chain Chords + Light Packets */}
              {clearing.altruisticChains.map((chain) => {
                const from = positions.get(chain.tutorId);
                const to = positions.get(chain.learnerId);
                if (!from || !to) return null;
                const pathD = buildCurvedChord(from, to, cx, cy, 0.62);
                const isHighlighted =
                  !focusId || chain.tutorId === focusId || chain.learnerId === focusId;
                return (
                  <g key={chain.id} opacity={isHighlighted ? 1 : 0.18}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#2dd4bf"
                      strokeWidth="2.8"
                      strokeDasharray="6 4"
                      className="gc-flow-chord"
                      markerEnd="url(#arrow-alt)"
                    />
                    {!reducedMotion && isHighlighted && (
                      <circle r="3.6" fill="#5eead4">
                        <animateMotion dur="2.4s" repeatCount="indefinite" path={pathD} />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Ghost Substitute Patched Chords */}
              {patchedEdges.map((edge, idx) => {
                const from = positions.get(edge.fromId);
                const to = positions.get(edge.toId);
                if (!from || !to) return null;
                const pathD = buildCurvedChord(from, to, cx, cy, 0.48);
                return (
                  <g key={`patch-${idx}`}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="3.2"
                      strokeDasharray="4 3"
                      markerEnd="url(#arrow-patch)"
                    />
                    {!reducedMotion && (
                      <circle r="4" fill="#fde047">
                        <animateMotion dur="1.8s" repeatCount="indefinite" path={pathD} />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Rotating Central Chakra Core Hub (Ring View) */}
              {graphMode === 'ring' && (
                <g
                  transform={`translate(${cx}, ${cy})`}
                  role="button"
                  tabIndex={0}
                  aria-label={isPulseRunning ? 'Pause live campus pulse' : 'Run live campus pulse'}
                  onClick={onTogglePulse}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onTogglePulse();
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  <circle
                    r="64"
                    fill="#0b1120"
                    stroke={isPulseRunning ? '#34d399' : '#6366f1'}
                    strokeWidth="2.4"
                  />
                  <g className="gc-slow-spin" style={{ transformOrigin: '0px 0px' }}>
                    <circle
                      r="56"
                      fill="none"
                      stroke={isPulseRunning ? '#10b981' : '#38bdf8'}
                      strokeOpacity="0.4"
                      strokeDasharray="6 6"
                      strokeWidth="1.4"
                    />
                  </g>
                  <text
                    y="-24"
                    textAnchor="middle"
                    className="fill-cyan-300 text-[9.5px] font-bold uppercase tracking-wider"
                  >
                    Chakra Core
                  </text>
                  <text y="-6" textAnchor="middle" className="fill-white text-[12.5px] font-extrabold">
                    {clearing.matchedCycles.length} Cycles • {clearing.altruisticChains.length} Chain
                  </text>
                  <text y="11" textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                    Weight {clearing.totalClearingWeight}
                  </text>
                  <rect
                    x="-49"
                    y="20"
                    width="98"
                    height="22"
                    rx="11"
                    fill={isPulseRunning ? '#059669' : '#4f46e5'}
                  />
                  <text y="34" textAnchor="middle" className="fill-white text-[9.5px] font-bold">
                    {isPulseRunning ? '⏸ Pause Pulse' : '▶ Live Pulse'}
                  </text>
                </g>
              )}

              {/* 24 Student Nodes */}
              {students.map((student) => {
                const pos = positions.get(student.id);
                if (!pos) return null;
                const cycleBadge = matchedInCycleMap.get(student.id);
                const isAltruistic = altruisticLearners.has(student.id);
                const isSelected = inspectedStudent?.id === student.id;
                const isDimmed = focusId !== null && !connectedIds.has(student.id);
                const ringColor = student.isGhosted
                  ? '#f43f5e'
                  : DEPT_COLOR[student.department];

                return (
                  <g
                    key={student.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    opacity={isDimmed ? 0.2 : 1}
                    tabIndex={0}
                    role="button"
                    aria-label={`${student.name}, ${student.year} ${student.department}. Press Enter to inspect.`}
                    onMouseEnter={() => setHoveredId(student.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(student.id)}
                    onBlur={() => setHoveredId(null)}
                    onClick={() => setInspectedId(student.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setInspectedId(student.id);
                      }
                    }}
                    className="cursor-pointer transition-opacity duration-200 focus:outline-none"
                  >
                    {/* Crimson Shockwave on Ghosted Node */}
                    {student.isGhosted && !reducedMotion && (
                      <circle
                        r="21"
                        fill="none"
                        stroke="#f43f5e"
                        strokeWidth="2.2"
                        className="gc-shockwave"
                      />
                    )}
                    {isSelected && (
                      <circle
                        r="27"
                        fill="none"
                        stroke="#facc15"
                        strokeWidth="2.5"
                        strokeDasharray="4 2"
                      />
                    )}
                    <circle
                      r="21"
                      fill={`url(#${DEPT_PATTERN_ID[student.department]})`}
                      stroke={ringColor}
                      strokeWidth={student.isGhosted ? 2.4 : 2.5}
                      strokeDasharray={student.isGhosted ? '3 3' : undefined}
                    />
                    <circle r="14.5" fill="#0b1120" stroke={ringColor} strokeWidth="1.2" />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      className="fill-white text-[9px] font-bold tracking-tight"
                    >
                      {student.name.split(' ')[0]?.slice(0, 6)}
                    </text>

                    {(cycleBadge || isAltruistic || student.isGhosted) && (
                      <g transform="translate(15, -16)">
                        <rect
                          x="-10"
                          y="-7"
                          width="22"
                          height="13"
                          rx="4"
                          fill={
                            student.isGhosted
                              ? '#e11d48'
                              : isAltruistic
                                ? '#0d9488'
                                : '#2563eb'
                          }
                        />
                        <text
                          y="2.5"
                          x="1"
                          textAnchor="middle"
                          className="fill-white text-[7.5px] font-bold"
                        >
                          {student.isGhosted ? '✕' : isAltruistic ? '★' : cycleBadge}
                        </text>
                      </g>
                    )}

                    <text
                      y="31"
                      textAnchor="middle"
                      className="fill-slate-300 text-[7.5px] font-semibold"
                    >
                      {student.year === 'Final Year' ? 'BE' : student.year} •{' '}
                      {DEPT_SHORT[student.department]}
                    </text>
                  </g>
                );
              })}

              {/* Floating Spotlight Tooltip */}
              {hoveredStudent && hoveredPos && !inspectedStudent && (
                <g
                  transform={`translate(${Math.min(500, Math.max(100, hoveredPos.x))}, ${
                    hoveredPos.y < 90 ? hoveredPos.y + 42 : hoveredPos.y - 44
                  })`}
                  pointerEvents="none"
                >
                  <rect
                    x="-88"
                    y="-22"
                    width="176"
                    height="36"
                    rx="8"
                    fill="#0f172a"
                    stroke="#38bdf8"
                    strokeWidth="1.2"
                  />
                  <text y="-6" textAnchor="middle" className="fill-white text-[10px] font-bold">
                    {hoveredStudent.name} ({Math.round(hoveredStudent.reliabilityScore * 100)}%)
                  </text>
                  <text y="8" textAnchor="middle" className="fill-cyan-300 text-[9px]">
                    Needs: {hoveredStudent.needSubject.slice(0, 22)}
                  </text>
                </g>
              )}
            </svg>

            {/* Animated Slide-Over Student Inspector Panel */}
            <AnimatePresence>
              {inspectedStudent && (
                <motion.aside
                  key={inspectedStudent.id}
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 28 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  aria-label={`Student Inspector for ${inspectedStudent.name}`}
                  className="gc-card absolute right-3 top-3 z-20 w-80 max-w-[92%] rounded-2xl border border-cyan-400/50 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-700 pb-2.5">
                    <div>
                      <h3 className="text-sm font-extrabold text-white">
                        {inspectedStudent.name}
                      </h3>
                      <p className="text-xs text-cyan-300">
                        {inspectedStudent.year} • {inspectedStudent.department}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedId(null)}
                      aria-label="Close Student Inspector"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400">Teaches:</span>{' '}
                      <strong className="text-emerald-300">
                        {inspectedStudent.teachSubjects.length > 0
                          ? inspectedStudent.teachSubjects.join(', ')
                          : 'None (FY Cold-Start)'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Needs:</span>{' '}
                      <strong className="text-amber-300">{inspectedStudent.needSubject}</strong>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div className="rounded-lg bg-slate-800/80 p-2">
                        <span className="block text-[10px] text-slate-400">Exam In</span>
                        <span className="font-mono font-bold text-white">
                          {inspectedStudent.daysUntilExam} days
                        </span>
                      </div>
                      <div className="rounded-lg bg-slate-800/80 p-2">
                        <span className="block text-[10px] text-slate-400">Wallet</span>
                        <span className="font-mono font-bold text-cyan-300">
                          {(inspectedStudent.walletCreditsScaled / 100).toFixed(2)} cr
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Reliability</span>
                        <span className="font-mono font-bold">
                          {Math.round(inspectedStudent.reliabilityScore * 100)}%
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                          style={{
                            width: `${Math.round(inspectedStudent.reliabilityScore * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Access Mode: <strong>{inspectedStudent.preferredMode}</strong>
                    </p>
                  </div>

                  <div className="mt-3 flex flex-col gap-1.5 border-t border-slate-700 pt-3">
                    <button
                      type="button"
                      disabled={Boolean(inspectedStudent.isGhosted)}
                      onClick={() => onGhostStudent(inspectedStudent.id)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-40"
                    >
                      <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                      Simulate This Student Ghosting
                    </button>
                    <button
                      type="button"
                      onClick={() => onDropExamUrgent(inspectedStudent.id)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Drop Exam to 1 Day (Urgent)
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddStarterCredit(inspectedStudent.id)}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Mint +1.00 Starter Credit
                    </button>
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="mt-3 max-h-[460px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-700/40 text-left">
                  <th className="px-3 py-2 font-bold">Student</th>
                  <th className="px-3 py-2 font-bold">Year / Dept</th>
                  <th className="px-3 py-2 font-bold">Teaches</th>
                  <th className="px-3 py-2 font-bold">Needs</th>
                  <th className="px-3 py-2 font-bold">Mode</th>
                  <th className="px-3 py-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const cyc = matchedInCycleMap.get(s.id);
                  const alt = altruisticLearners.has(s.id);
                  return (
                    <tr key={s.id} className="border-b border-slate-700/20">
                      <td className="px-3 py-2 font-semibold">{s.name}</td>
                      <td className="px-3 py-2">
                        {s.year} • {s.department}
                      </td>
                      <td className="px-3 py-2">
                        {s.teachSubjects.length > 0 ? s.teachSubjects.join(', ') : 'None (FY)'}
                      </td>
                      <td className="px-3 py-2">
                        {s.needSubject} ({s.daysUntilExam}d)
                      </td>
                      <td className="px-3 py-2">{s.preferredMode}</td>
                      <td className="px-3 py-2 font-semibold">
                        {s.isGhosted
                          ? 'Ghosted'
                          : cyc
                            ? `Cycle ${cyc}`
                            : alt
                              ? 'Altruistic Chain'
                              : 'Unmatched'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Live Event Ticker & Legend */}
        <div className="mt-3 space-y-2 border-t border-slate-700/30 pt-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-400">
                <span className="inline-block h-0.5 w-5 bg-sky-400" />
                Active Cycles (C1–C3)
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-teal-400">
                <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-teal-400" />
                Altruistic ★
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                <span className="inline-block h-0.5 w-5 border-t-2 border-dotted border-emerald-400" />
                Substitute Patch
              </span>
            </div>
            <button
              type="button"
              onClick={onTogglePulse}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/40 bg-indigo-500/20 px-2.5 py-1 text-xs font-bold text-indigo-300 hover:bg-indigo-500/30"
            >
              {isPulseRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {isPulseRunning ? 'Pause Live Pulse (3s)' : 'Auto-Stream Pulse (3s)'}
            </button>
          </div>

          {pulseTicker.length > 0 && (
            <div
              aria-live="polite"
              className="gc-subpanel rounded-xl border px-3 py-2 text-xs"
            >
              <span className="mr-2 font-bold text-emerald-400">LIVE TICKER:</span>
              <span>{pulseTicker[0]}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Policy-Weight Simulator + Sparkline + Dynamic Prices */}
      <div className="flex flex-col gap-4 xl:col-span-4">
        <div className="gc-card rounded-2xl border p-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-bold">
              <SlidersHorizontal className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              Live Policy-Weight Simulator
            </h3>
            <button
              type="button"
              onClick={() => onChangeWeights({ ...DEFAULT_POLICY_WEIGHTS })}
              className="gc-subpanel inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold hover:opacity-90"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          </div>
          <p className="gc-muted mt-1 text-xs">
            Adjust sliders to re-solve the weighted market-clearing graph in real time.
          </p>

          <div className="mt-3 space-y-3">
            {(
              [
                ['urgency', 'Exam Urgency (W_u)', normalized.urgency],
                ['slotOverlap', 'Time-Slot Overlap (W_o)', normalized.slotOverlap],
                ['accessibility', 'Accessibility Match (W_a)', normalized.accessibility],
                ['reliability', 'Reliability Score (W_r)', normalized.reliability],
              ] as const
            ).map(([key, label, normVal]) => (
              <label key={key} className="block text-xs">
                <span className="flex items-center justify-between font-semibold">
                  <span>{label}</span>
                  <span className="font-mono text-cyan-400">{normVal}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={weights[key]}
                  onChange={(e) => handleSlider(key, Number(e.target.value))}
                  className="mt-1 h-2 w-full cursor-pointer accent-cyan-400"
                />
              </label>
            ))}
          </div>

          <div className="gc-subpanel mt-4 rounded-xl border p-3 text-xs">
            <div className="flex items-center justify-between font-semibold">
              <span>Total Clearing Weight</span>
              <span className="font-mono text-sm text-cyan-400">
                {clearing.totalClearingWeight}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="gc-muted">Solver Latency</span>
              <span className="font-mono text-emerald-400">{clearing.solverExecutionMs} ms</span>
            </div>
          </div>
        </div>

        {/* Clearing Efficiency Sparkline */}
        <div className="gc-card rounded-2xl border p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-bold">
              <Activity className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Clearing Efficiency Sparkline
            </h3>
            <span className="font-mono text-xs text-emerald-400">
              {clearingHistory.length} pts
            </span>
          </div>
          {clearingHistory.length > 0 && (
            <div className="mt-2.5">
              <svg
                viewBox="0 0 240 54"
                className="h-14 w-full rounded-xl border border-slate-700/40 bg-slate-950/70 p-1"
                role="img"
                aria-label="Clearing efficiency trend sparkline"
              >
                {(() => {
                  const weightsList = clearingHistory.map((p) => p.totalWeight);
                  const minW = Math.min(...weightsList);
                  const maxW = Math.max(...weightsList, minW + 1);
                  const pts = clearingHistory
                    .map((p, idx) => {
                      const x =
                        clearingHistory.length === 1
                          ? 120
                          : Math.round((idx / (clearingHistory.length - 1)) * 224 + 8);
                      const y = Math.round(44 - ((p.totalWeight - minW) / (maxW - minW)) * 34);
                      return `${x},${y}`;
                    })
                    .join(' ');
                  return (
                    <polyline
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={pts}
                    />
                  );
                })()}
              </svg>
              <div className="gc-muted mt-1 flex justify-between font-mono text-[11px]">
                <span>Matched: {clearingHistory[clearingHistory.length - 1]?.matchedCount ?? 0}</span>
                <span>
                  Saved: ₹{clearingHistory[clearingHistory.length - 1]?.coachingSavedINR.toLocaleString('en-IN') ?? 0}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Skill Prices */}
        <div className="gc-card rounded-2xl border p-4">
          <h3 className="text-sm font-bold">Dynamic Supply-Demand Prices (GP)</h3>
          <p className="gc-muted mt-0.5 text-xs">Base 10 GP × clamp(demand / supply, 0.5, 2.0)</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {Object.entries(clearing.dynamicPrices)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 8)
              .map(([subject, gp]) => (
                <div
                  key={subject}
                  className="gc-subpanel flex items-center justify-between rounded-lg border px-2.5 py-1.5"
                >
                  <span className="truncate pr-1 font-medium" title={subject}>
                    {subject}
                  </span>
                  <span
                    className={`shrink-0 font-mono font-bold ${
                      gp >= 15
                        ? 'text-rose-400'
                        : gp <= 6
                          ? 'text-emerald-400'
                          : 'text-cyan-400'
                    }`}
                  >
                    {gp} GP
                  </span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
