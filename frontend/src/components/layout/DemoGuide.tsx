import { Check, ChevronRight, Compass, Play, RotateCcw, Unlock } from 'lucide-react';
import type { SystemState } from '../../types/mirage';

interface DemoGuideProps {
  state: SystemState;
  disabled: boolean;
  onStartDemo: () => void;
  onNormalCheck: () => void;
  onReleaseFlagged: (deviceId: string) => void;
  onVerifyPostRelease: (deviceId: string) => void;
  onReset: () => void;
}

interface Stage {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  active: boolean;
}

export function DemoGuide({
  state,
  disabled,
  onStartDemo,
  onNormalCheck,
  onReleaseFlagged,
  onVerifyPostRelease,
  onReset,
}: DemoGuideProps) {
  const hasRealNormalCheck = state.events.some(
    (e) => e.category === 'service' && e.route_mode === 'real'
  );
  const hasDetection = state.events.some(
    (e) => e.event_type === 'route_switched_decoy' || e.score_delta > 0
  );
  const hasDecoyHit = state.metrics.decoy_interaction_count > 0;
  const hasRelease = state.events.some((e) => e.event_type === 'analyst_release');
  const flaggedDevice = state.devices.find(
    (d) => d.route_mode === 'decoy' || d.status === 'flagged'
  );
  const releasedDevice = state.devices.find((d) => d.status === 'released');

  const stages: Stage[] = [
    {
      id: 'baseline',
      label: 'Baseline',
      detail: 'Verify REAL traffic',
      done: hasRealNormalCheck,
      active: !hasRealNormalCheck && !hasDetection,
    },
    {
      id: 'detect',
      label: 'Detect',
      detail: `Score ≥ ${state.threshold}`,
      done: state.events.some((e) => e.event_type === 'route_switched_decoy'),
      active: hasRealNormalCheck && !hasDecoyHit,
    },
    {
      id: 'deceive',
      label: 'Deceive',
      detail: 'Serve decoy data',
      done: hasDecoyHit,
      active:
        state.events.some((e) => e.event_type === 'route_switched_decoy') && !hasDecoyHit,
    },
    {
      id: 'recover',
      label: 'Recover',
      detail: 'Analyst release',
      done: hasRelease,
      active: hasDecoyHit && !hasRelease && state.demo.status === 'completed',
    },
  ];

  // Contextual next-step prompt strictly driven by real backend state
  let promptText = 'Start with a normal baseline request or launch the guided scenario.';
  let cta: { label: string; onClick: () => void; icon: 'play' | 'check' | 'unlock' | 'reset' } | null =
    { label: 'Run Demo Scenario', onClick: onStartDemo, icon: 'play' };

  if (state.demo.status === 'running') {
    promptText = `Executing step ${state.demo.current_step} of ${state.demo.total_steps} — watch topology paths, scores, and intent update live.`;
    cta = null;
  } else if (state.demo.status === 'paused') {
    promptText = 'Scenario paused. Inspect evidence in the timeline or resume playback.';
    cta = null;
  } else if (!hasRealNormalCheck && !hasDetection) {
    promptText = 'Step 1: Verify legitimate employee access hits Operations DB (Real), or start the automated demo.';
    cta = { label: 'Verify Real DB', onClick: onNormalCheck, icon: 'check' };
  } else if (flaggedDevice && state.demo.status === 'completed') {
    promptText = `${flaggedDevice.name} is isolated on DECOY routing. Release it to verify recovery to REAL services.`;
    cta = {
      label: 'Release Device',
      onClick: () => onReleaseFlagged(flaggedDevice.id),
      icon: 'unlock',
    };
  } else if (releasedDevice) {
    const postReleaseReal = state.events.some(
      (e) =>
        e.device_id === releasedDevice.id &&
        e.category === 'service' &&
        e.route_mode === 'real' &&
        releasedDevice.released_at !== null &&
        e.timestamp >= releasedDevice.released_at
    );
    if (!postReleaseReal) {
      promptText = `${releasedDevice.name} was released. Open a new DB session to confirm routing returned to REAL.`;
      cta = {
        label: 'Verify Post-Release DB',
        onClick: () => onVerifyPostRelease(releasedDevice.id),
        icon: 'check',
      };
    } else {
      promptText = 'Full deception lifecycle verified: Baseline → Detection → Decoy → Recovery.';
      cta = { label: 'Reset for Next Run', onClick: onReset, icon: 'reset' };
    }
  }

  return (
    <section
      aria-label="Guided demo status"
      className="soc-panel flex flex-col gap-3 rounded-xl px-4 py-3 lg:flex-row lg:items-center lg:justify-between"
    >
      {/* Left: 4-step live lifecycle indicator */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          <Compass className="h-3.5 w-3.5 text-sky-400" />
          Flow
        </span>

        {stages.map((stage, idx) => (
          <div key={stage.id} className="flex items-center gap-1.5 sm:gap-2">
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 transition ${
                stage.done
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : stage.active
                    ? 'border-sky-400/40 bg-sky-500/10 text-sky-100'
                    : 'border-slate-800/90 bg-slate-900/50 text-slate-500'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9px] font-semibold ${
                  stage.done
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : stage.active
                      ? 'bg-sky-400/25 text-sky-200'
                      : 'bg-slate-800 text-slate-500'
                }`}
              >
                {stage.done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
              </span>
              <span className="text-[11px] font-medium">{stage.label}</span>
              <span className="hidden font-mono text-[9px] opacity-70 xl:inline">
                {stage.detail}
              </span>
            </div>
            {idx < stages.length - 1 && (
              <ChevronRight className="h-3 w-3 text-slate-700" />
            )}
          </div>
        ))}
      </div>

      {/* Right: concise guidance & quick action */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-2.5 lg:border-t-0 lg:pt-0">
        <p className="text-[11px] text-slate-400 lg:max-w-[340px] lg:text-right">
          {promptText}
        </p>
        {cta && (
          <button
            type="button"
            disabled={disabled}
            onClick={cta.onClick}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-[11px] font-medium text-slate-100 transition hover:border-sky-400/50 hover:bg-slate-800 disabled:opacity-45"
          >
            {cta.icon === 'play' && <Play className="h-3 w-3 fill-current text-sky-400" />}
            {cta.icon === 'check' && <Check className="h-3 w-3 text-emerald-400" />}
            {cta.icon === 'unlock' && <Unlock className="h-3 w-3 text-cyan-400" />}
            {cta.icon === 'reset' && <RotateCcw className="h-3 w-3 text-slate-300" />}
            {cta.label}
          </button>
        )}
      </div>
    </section>
  );
}
