import {
  CheckCircle2,
  Flame,
  ShieldAlert,
  UserCheck,
  UserX,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { JudgeScenarioId } from '../types/economy';

interface ScenarioBarProps {
  activeScenario: JudgeScenarioId;
  scenarioLog: string[];
  speechSummaryText: string;
  onRunScenario: (scenario: JudgeScenarioId) => void;
}

export function ScenarioBar({
  activeScenario,
  scenarioLog,
  speechSummaryText,
  onRunScenario,
}: ScenarioBarProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice('Web Speech audio unavailable in this browser; read the summary below.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechSummaryText);
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeechNotice('Audio playback stopped.');
    };
    setSpeechNotice(null);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const buttons: Array<{
    id: JudgeScenarioId;
    label: string;
    hint: string;
    icon: typeof Flame;
  }> = [
    {
      id: 'EXAM_CRUNCH',
      label: 'Exam Crunch Clearing',
      hint: 'Prioritize urgent exams & flag bottlenecks',
      icon: Flame,
    },
    {
      id: 'NODE_GHOSTING',
      label: 'Simulate Node Ghosting',
      hint: 'Kabir drops -> atomic penalty & Tanvi patch',
      icon: UserX,
    },
    {
      id: 'CREDIT_FARMING',
      label: 'Test Credit-Farming Block',
      hint: 'Block Rohan <-> Vikram ping-pong loop',
      icon: ShieldAlert,
    },
    {
      id: 'FY_COLD_START',
      label: 'Unblock FY via Bridge',
      hint: 'Riya earns 1.0 credit & joins Altruistic Chain',
      icon: UserCheck,
    },
  ];

  return (
    <section
      aria-label="Judge demo scenarios and voice summary"
      className="gc-card rounded-2xl border p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-sky-400">
            1-Click Judge Demo Scenarios
          </h2>
          <p className="gc-muted text-xs">
            Test all 4 core campus failure modes & self-balancing recoveries live
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleSpeech}
          aria-pressed={isSpeaking}
          className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            isSpeaking
              ? 'border-rose-500 bg-rose-600 text-white'
              : 'gc-subpanel hover:border-sky-400/50'
          }`}
        >
          {isSpeaking ? (
            <>
              <VolumeX className="h-4 w-4" aria-hidden="true" />
              Stop Audio Summary
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Read Summary Aloud
            </>
          )}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {buttons.map((btn) => {
          const Icon = btn.icon;
          const active = activeScenario === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onRunScenario(btn.id)}
              className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition ${
                active
                  ? 'border-sky-400 bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm'
                  : 'gc-subpanel hover:border-sky-400/50'
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {btn.label}
              </span>
              <span className={`mt-0.5 text-[11px] ${active ? 'text-sky-50' : 'gc-muted'}`}>
                {btn.hint}
              </span>
            </button>
          );
        })}
      </div>

      {speechNotice && (
        <p className="mt-2 text-xs font-medium text-amber-400" role="status">
          {speechNotice}
        </p>
      )}

      {scenarioLog.length > 0 && (
        <div
          aria-live="polite"
          className="gc-subpanel mt-3 rounded-xl border border-emerald-500/30 p-3"
        >
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-400">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Live Status ({activeScenario.replace(/_/g, ' ')})
          </p>
          <ul className="mt-1.5 space-y-1 text-xs">
            {scenarioLog.map((line, i) => (
              <li key={i} className="leading-relaxed">
                • {line}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
