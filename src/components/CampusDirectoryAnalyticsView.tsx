import { PlusCircle, Search, Users, BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  AccessibilityMode,
  ClearingResult,
  Department,
  Student,
  YearLevel,
} from '../types/economy';

interface CampusDirectoryAnalyticsViewProps {
  students: readonly Student[];
  clearing: ClearingResult;
  onOpenAddModal: () => void;
  onInspectInGraph?: (studentId: string) => void;
}

export function CampusDirectoryAnalyticsView({
  students,
  clearing,
  onOpenAddModal,
}: CampusDirectoryAnalyticsViewProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<Department | 'ALL'>('ALL');
  const [yearFilter, setYearFilter] = useState<YearLevel | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MATCHED' | 'UNMATCHED'>('ALL');
  const [modeFilter, setModeFilter] = useState<AccessibilityMode | 'ALL'>('ALL');

  const matchedIds = useMemo(() => {
    const ids = new Set<string>();
    clearing.matchedCycles.forEach((c) => c.nodeIds.forEach((id) => ids.add(id)));
    clearing.altruisticChains.forEach((a) => {
      ids.add(a.tutorId);
      ids.add(a.learnerId);
    });
    return ids;
  }, [clearing]);

  const supplyDemand = useMemo(() => {
    const map = new Map<string, { subject: string; supply: number; demand: number }>();
    const ensure = (sub: string) => {
      const key = sub.trim().toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = { subject: sub.trim(), supply: 0, demand: 0 };
        map.set(key, entry);
      }
      return entry;
    };

    for (const s of students) {
      if (s.isGhosted) continue;
      if (s.needSubject.trim()) ensure(s.needSubject).demand += 1;
      s.teachSubjects.forEach((t) => {
        if (t.trim()) ensure(t).supply += 1;
      });
    }

    return Array.from(map.values())
      .filter((item) => item.supply + item.demand >= 2)
      .sort((a, b) => b.demand + b.supply - (a.demand + a.supply))
      .slice(0, 8);
  }, [students]);

  const deptBreakdown = useMemo(() => {
    const depts: Department[] = [
      'Computer',
      'IT',
      'AI&DS',
      'E&TC',
      'Mechanical',
      'Civil',
    ];
    return depts.map((dept) => {
      const group = students.filter((s) => s.department === dept);
      const matched = group.filter((s) => matchedIds.has(s.id)).length;
      const fyCount = group.filter((s) => s.year === 'FY').length;
      const pct = group.length === 0 ? 0 : Math.round((matched / group.length) * 100);
      return { dept, total: group.length, matched, fyCount, pct };
    });
  }, [students, matchedIds]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (deptFilter !== 'ALL' && s.department !== deptFilter) return false;
      if (yearFilter !== 'ALL' && s.year !== yearFilter) return false;
      if (modeFilter !== 'ALL' && s.preferredMode !== modeFilter) return false;
      const isMatched = matchedIds.has(s.id);
      if (statusFilter === 'MATCHED' && !isMatched) return false;
      if (statusFilter === 'UNMATCHED' && isMatched) return false;
      if (q) {
        const hay = `${s.name} ${s.needSubject} ${s.teachSubjects.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, deptFilter, yearFilter, modeFilter, statusFilter, search, matchedIds]);

  const maxBar = Math.max(
    1,
    ...supplyDemand.map((d) => Math.max(d.supply, d.demand)),
  );

  return (
    <div className="space-y-6">
      {/* Analytics Row: Diverging Bar Chart + Department Inclusion Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Subject Supply vs. Demand Diverging Bar Chart */}
        <section
          aria-label="Subject supply versus demand chart"
          className="gc-card rounded-2xl border p-5 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold">
                <BarChart3 className="h-5 w-5 text-cyan-400" aria-hidden="true" />
                Subject Supply vs. Demand Diverging Chart
              </h2>
              <p className="gc-muted text-xs">
                Left (Teal): Active Peer Tutors • Right (Rose): Student Learning Demand
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <svg
              viewBox="0 0 540 245"
              className="w-full rounded-xl border border-slate-700/30 bg-slate-950/60 p-2"
              role="img"
              aria-label="Diverging bar chart of subject tutor supply versus learner demand"
            >
              <line x1="270" y1="8" x2="270" y2="232" stroke="#475569" strokeWidth="1.5" />
              {supplyDemand.map((row, idx) => {
                const y = 16 + idx * 27;
                const supW = Math.round((row.supply / maxBar) * 145);
                const demW = Math.round((row.demand / maxBar) * 145);
                return (
                  <g key={row.subject}>
                    {/* Supply bar (left) */}
                    <rect
                      x={270 - supW}
                      y={y}
                      width={supW}
                      height="16"
                      rx="3"
                      fill="#14b8a6"
                    />
                    <text
                      x={265 - supW}
                      y={y + 12}
                      textAnchor="end"
                      className="fill-teal-300 text-[10px] font-mono font-bold"
                    >
                      {row.supply}
                    </text>

                    {/* Demand bar (right) */}
                    <rect
                      x={270}
                      y={y}
                      width={demW}
                      height="16"
                      rx="3"
                      fill="#f43f5e"
                    />
                    <text
                      x={275 + demW}
                      y={y + 12}
                      textAnchor="start"
                      className="fill-rose-300 text-[10px] font-mono font-bold"
                    >
                      {row.demand}
                    </text>

                    {/* Subject label on far left */}
                    <text
                      x="6"
                      y={y + 12}
                      className="fill-slate-200 text-[10px] font-semibold"
                    >
                      {row.subject.slice(0, 18)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Department Inclusion Breakdown */}
        <section
          aria-label="Department inclusion breakdown"
          className="gc-card rounded-2xl border p-5 lg:col-span-5"
        >
          <h2 className="text-base font-bold">Department Inclusion Breakdown</h2>
          <p className="gc-muted mt-0.5 text-xs">
            Live match participation & First-Year representation across all 6 NMIET departments
          </p>

          <div className="mt-4 space-y-3">
            {deptBreakdown.map((item) => (
              <div key={item.dept} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">
                    {item.dept}{' '}
                    <span className="gc-muted font-normal">
                      ({item.total} students, {item.fyCount} FY)
                    </span>
                  </span>
                  <span className="font-mono font-bold text-cyan-400">
                    {item.matched}/{item.total} ({item.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Searchable 24-Student Live Directory */}
      <section
        aria-label="Campus student directory"
        className="gc-card rounded-2xl border p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Users className="h-5 w-5 text-indigo-400" aria-hidden="true" />
              Live Campus Directory ({filteredStudents.length} / {students.length} Students)
            </h2>
            <p className="gc-muted text-xs">
              Filter by department, academic year, match status, or accessibility mode
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            + Add New Student Request
          </button>
        </div>

        {/* Filter Controls */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or subject..."
              aria-label="Search students by name or subject"
              className="w-full rounded-xl border py-2 pl-9 pr-3 text-xs"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as Department | 'ALL')}
            className="rounded-xl border px-3 py-2 text-xs"
          >
            <option value="ALL">All Departments</option>
            <option value="Computer">Computer</option>
            <option value="IT">IT</option>
            <option value="AI&DS">AI&DS</option>
            <option value="E&TC">E&TC</option>
            <option value="Mechanical">Mechanical</option>
            <option value="Civil">Civil</option>
          </select>

          <select
            aria-label="Filter by year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value as YearLevel | 'ALL')}
            className="rounded-xl border px-3 py-2 text-xs"
          >
            <option value="ALL">All Years</option>
            <option value="FY">FY</option>
            <option value="SY">SY</option>
            <option value="TY">TY</option>
            <option value="Final Year">Final Year</option>
          </select>

          <select
            aria-label="Filter by match status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'MATCHED' | 'UNMATCHED')}
            className="rounded-xl border px-3 py-2 text-xs"
          >
            <option value="ALL">All Match Statuses</option>
            <option value="MATCHED">Matched Only</option>
            <option value="UNMATCHED">Unmatched Only</option>
          </select>

          <select
            aria-label="Filter by accessibility mode"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as AccessibilityMode | 'ALL')}
            className="rounded-xl border px-3 py-2 text-xs"
          >
            <option value="ALL">All Access Modes</option>
            <option value="Quiet 1-on-1">Quiet 1-on-1</option>
            <option value="Async Text">Async Text</option>
            <option value="Screen-Reader Notes">Screen-Reader Notes</option>
            <option value="Bilingual EN/MR/HI">Bilingual EN/MR/HI</option>
          </select>
        </div>

        {/* Directory Table */}
        <div className="mt-4 max-h-[420px] overflow-auto rounded-xl border border-slate-700/30">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-slate-900/95 text-slate-200">
              <tr>
                <th className="px-3 py-2.5 font-bold">Student</th>
                <th className="px-3 py-2.5 font-bold">Year / Dept</th>
                <th className="px-3 py-2.5 font-bold">Offers</th>
                <th className="px-3 py-2.5 font-bold">Needs (Exam)</th>
                <th className="px-3 py-2.5 font-bold">Preferred Mode</th>
                <th className="px-3 py-2.5 font-bold">Credits</th>
                <th className="px-3 py-2.5 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((s) => {
                const isMatched = matchedIds.has(s.id);
                return (
                  <tr key={s.id} className="border-t border-slate-700/20">
                    <td className="px-3 py-2 font-bold">{s.name}</td>
                    <td className="px-3 py-2">
                      {s.year} • {s.department}
                    </td>
                    <td className="px-3 py-2">
                      {s.teachSubjects.length > 0 ? s.teachSubjects.join(', ') : '— (FY)'}
                    </td>
                    <td className="px-3 py-2">
                      {s.needSubject} ({s.daysUntilExam}d)
                    </td>
                    <td className="px-3 py-2">{s.preferredMode}</td>
                    <td className="px-3 py-2 font-mono font-bold">
                      {(s.walletCreditsScaled / 100).toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          s.isGhosted
                            ? 'bg-rose-500/20 text-rose-300'
                            : isMatched
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {s.isGhosted ? 'Ghosted' : isMatched ? 'Matched' : 'Waiting'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
