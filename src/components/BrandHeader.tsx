import { motion } from 'framer-motion';
import {
  BarChart3,
  Building2,
  Contrast,
  Eye,
  GraduationCap,
  LifeBuoy,
  Moon,
  Network,
  PauseCircle,
  Radar,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { ActiveViewId } from '../types/economy';

interface BrandHeaderProps {
  activeView: ActiveViewId;
  onSelectView: (view: ActiveViewId) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  dyslexicMode: boolean;
  onToggleDyslexic: () => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onResetDemo: () => void;
}

export function BrandHeader({
  activeView,
  onSelectView,
  isDarkMode,
  onToggleDarkMode,
  highContrast,
  onToggleHighContrast,
  dyslexicMode,
  onToggleDyslexic,
  reducedMotion,
  onToggleReducedMotion,
  onResetDemo,
}: BrandHeaderProps) {
  const navItems: Array<{ id: ActiveViewId; label: string; icon: typeof Network }> = [
    { id: 'clearinghouse', label: 'Clearinghouse Live', icon: Network },
    { id: 'bridge_ledger', label: 'Bridge & Ledger', icon: ShieldCheck },
    { id: 'skill_radar', label: 'HOD Skill-Desert Radar', icon: Radar },
    { id: 'directory_analytics', label: 'Directory & Analytics', icon: BarChart3 },
    { id: 'helpdesk_vault', label: 'Helpdesk & Vault', icon: LifeBuoy },
    { id: 'services_hub', label: 'Campus Services', icon: Building2 },
    { id: 'study_teams', label: 'Study & Squads', icon: GraduationCap },
  ];

  const btnBase = isDarkMode
    ? 'border-slate-700/70 bg-slate-800/70 text-slate-200 hover:bg-slate-700/80'
    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';

  return (
    <header
      className={`gc-card sticky top-0 z-30 border-b backdrop-blur-md ${
        isDarkMode
          ? 'border-slate-800/80 bg-slate-950/85'
          : 'border-slate-200 bg-white/90'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-sky-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>

      <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Clean Brand Lockup */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 text-sky-300 shadow-sm"
              aria-hidden="true"
            >
              <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none">
                <circle cx="20" cy="20" r="14.5" stroke="currentColor" strokeWidth="2.2" />
                <circle cx="20" cy="20" r="4.8" stroke="#818cf8" strokeWidth="2.2" />
                <path
                  d="M20 5.5V15M20 25V34.5M5.5 20H15M25 20H34.5M9.8 9.8L16.5 16.5M23.5 23.5L30.2 30.2M30.2 9.8L23.5 16.5M16.5 23.5L9.8 30.2"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="20" cy="5.5" r="2" fill="#38bdf8" />
                <circle cx="32.5" cy="27.5" r="2" fill="#34d399" />
                <circle cx="7.5" cy="27.5" r="2" fill="#fbbf24" />
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                  GyaanChakra
                </h1>
                <span className="gc-badge inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  PROMPTWARS × NMIET
                </span>
              </div>
              <p className="gc-muted text-xs">
                Self-Balancing Campus Skill Clearinghouse • 24 Students • Zero Login Wall
              </p>
            </div>
          </div>

          {/* Theme & Accessibility Controls */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Theme, accessibility, and demo controls"
          >
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-pressed={isDarkMode}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isDarkMode
                  ? 'border-sky-400/40 bg-sky-950/60 text-sky-200 hover:bg-sky-900/60'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
              }`}
            >
              {isDarkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                  Dark Mode
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                highContrast ? 'border-amber-300 bg-black text-amber-300' : btnBase
              }`}
            >
              <Contrast className="h-3.5 w-3.5" aria-hidden="true" />
              High Contrast
            </button>

            <button
              type="button"
              onClick={onToggleDyslexic}
              aria-pressed={dyslexicMode}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                dyslexicMode ? 'border-indigo-400 bg-indigo-600 text-white' : btnBase
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Dyslexia
            </button>

            <button
              type="button"
              onClick={onToggleReducedMotion}
              aria-pressed={reducedMotion}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                reducedMotion ? 'border-teal-400 bg-teal-700 text-white' : btnBase
              }`}
            >
              <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Reduced Motion
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${btnBase}`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo
            </button>
          </div>
        </div>

        {/* 7-View Pill Navigation */}
        <nav aria-label="Primary views" className="mt-3 flex flex-wrap gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'text-white'
                    : isDarkMode
                      ? 'bg-slate-800/70 text-slate-300 hover:bg-slate-700/80 hover:text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavTab"
                    transition={{ type: 'spring', stiffness: 520, damping: 36 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 shadow-sm"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
