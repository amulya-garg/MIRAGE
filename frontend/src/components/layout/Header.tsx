import {
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import type {
  ConnectionStatus,
  DemoState,
  ScenarioId,
  ScenarioInfo,
} from '../../types/mirage';

interface HeaderProps {
  connectionStatus: ConnectionStatus;
  demo: DemoState;
  scenarios: ScenarioInfo[];
  selectedScenario: ScenarioId;
  onScenarioChange: (id: ScenarioId) => void;
  onStartDemo: () => void;
  onPauseDemo: () => void;
  onResumeDemo: () => void;
  onResetDemo: () => void;
  busyAction: string | null;
}

export function Header({
  connectionStatus,
  demo,
  scenarios,
  selectedScenario,
  onScenarioChange,
  onStartDemo,
  onPauseDemo,
  onResumeDemo,
  onResetDemo,
  busyAction,
}: HeaderProps) {
  const isRunning = demo.status === 'running';
  const isPaused = demo.status === 'paused';
  const progressPct =
    demo.total_steps > 0 ? Math.min(100, (demo.current_step / demo.total_steps) * 100) : 0;

  const statusMeta = {
    connected: {
      label: 'LIVE FEED',
      dot: 'bg-emerald-400',
      className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
      Icon: Wifi,
    },
    connecting: {
      label: 'CONNECTING',
      dot: 'bg-sky-400 animate-pulse',
      className: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
      Icon: Loader2,
    },
    reconnecting: {
      label: 'RECONNECTING',
      dot: 'bg-amber-400 animate-pulse',
      className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      Icon: WifiOff,
    },
    disconnected: {
      label: 'OFFLINE',
      dot: 'bg-rose-400',
      className: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
      Icon: WifiOff,
    },
  }[connectionStatus];

  const StatusIcon = statusMeta.Icon;
  const disabled = connectionStatus === 'disconnected';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#080c14]/88 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1640px] flex-col gap-3 px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-sky-400/30 bg-gradient-to-br from-sky-500/15 to-violet-500/15">
              <Shield className="h-[18px] w-[18px] text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[15px] font-semibold tracking-[0.16em] text-white">
                  MIRAGE
                </h1>
                <span className="hidden items-center gap-1 rounded border border-slate-700/70 bg-slate-900/70 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-slate-400 sm:inline-flex">
                  <ShieldCheck className="h-2.5 w-2.5 text-sky-400" />
                  Synthetic Lab
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Cyber-Deception Operations Console
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider lg:hidden ${statusMeta.className}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium tracking-wider lg:inline-flex ${statusMeta.className}`}
          >
            <StatusIcon
              className={`h-3 w-3 ${connectionStatus === 'connecting' ? 'animate-spin' : ''}`}
            />
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </div>

          {demo.total_steps > 0 && demo.status !== 'idle' && (
            <span className="hidden rounded-full border border-slate-800 bg-slate-900/80 px-2.5 py-1 font-mono text-[10px] font-medium text-slate-300 xl:inline-flex">
              {demo.status.toUpperCase()} · {demo.current_step}/{demo.total_steps}
            </span>
          )}

          <div className="mx-1 hidden h-5 w-px bg-slate-800 lg:block" />

          <select
            aria-label="Select demo scenario"
            value={selectedScenario}
            onChange={(e) => onScenarioChange(e.target.value as ScenarioId)}
            disabled={isRunning || isPaused || disabled}
            className="h-8 rounded-lg border border-slate-700/80 bg-slate-900/85 px-2.5 text-xs font-medium text-slate-200 outline-none transition hover:border-slate-500 focus:border-sky-400/60 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {scenarios.length > 0 ? (
              scenarios.map((scenario) => (
                <option key={scenario.id} value={scenario.id} className="bg-slate-950">
                  {scenario.name}
                </option>
              ))
            ) : (
              <>
                <option value="recon_db" className="bg-slate-950">
                  Reconnaissance → Database Access
                </option>
                <option value="ransomware_spread" className="bg-slate-950">
                  Ransomware-like File-Share Spread
                </option>
              </>
            )}
          </select>

          {!isRunning && !isPaused && (
            <button
              type="button"
              onClick={onStartDemo}
              disabled={disabled || busyAction === 'start'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500 px-3.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busyAction === 'start' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              Start Demo
            </button>
          )}

          {isRunning && (
            <button
              type="button"
              onClick={onPauseDemo}
              disabled={disabled || busyAction === 'pause'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-45"
            >
              <Pause className="h-3 w-3" />
              Pause
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={onResumeDemo}
              disabled={disabled || busyAction === 'resume'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-45"
            >
              <Play className="h-3 w-3 fill-current" />
              Resume
            </button>
          )}

          <button
            type="button"
            onClick={onResetDemo}
            disabled={disabled || busyAction === 'reset'}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-45"
          >
            <RotateCcw className={`h-3 w-3 ${busyAction === 'reset' ? 'animate-spin' : ''}`} />
            Reset
          </button>
        </div>
      </div>

      {demo.total_steps > 0 && demo.status !== 'idle' && (
        <div className="h-[2px] w-full overflow-hidden bg-slate-900/80">
          <div
            className={`h-full transition-all duration-500 ${
              demo.status === 'completed'
                ? 'bg-emerald-400'
                : demo.status === 'paused'
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-sky-400 to-violet-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </header>
  );
}
