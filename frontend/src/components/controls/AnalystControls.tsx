import { useEffect, useState } from 'react';
import {
  Database,
  FolderKanban,
  Globe,
  ShieldCheck,
  Sliders,
  Unlock,
  UserCheck,
} from 'lucide-react';
import type { Device, ServiceKind } from '../../types/mirage';
import { getRouteBadgeClass, getStatusBadgeClass } from '../../utils/format';

interface AnalystControlsProps {
  selectedDevice: Device | undefined;
  threshold: number;
  busyAction: string | null;
  disabled: boolean;
  onReleaseDevice: (deviceId: string) => void;
  onOpenSession: (deviceId: string, kind: ServiceKind) => void;
  onSendNormalRequest: (kind: ServiceKind) => void;
  onUpdateThreshold: (threshold: number) => void;
}

export function AnalystControls({
  selectedDevice,
  threshold,
  busyAction,
  disabled,
  onReleaseDevice,
  onOpenSession,
  onSendNormalRequest,
  onUpdateThreshold,
}: AnalystControlsProps) {
  const [draftThreshold, setDraftThreshold] = useState(threshold);

  useEffect(() => {
    setDraftThreshold(threshold);
  }, [threshold]);

  const canRelease =
    selectedDevice !== undefined &&
    (selectedDevice.route_mode === 'decoy' || selectedDevice.status === 'flagged');

  return (
    <section className="soc-panel soc-panel-hover flex flex-col rounded-2xl">
      <div className="soc-panel-header flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-sky-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
            Analyst Controls
          </h2>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
          Backend Policy
        </span>
      </div>

      <div className="flex flex-col gap-3.5 p-4">
        {selectedDevice ? (
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                  Selected Endpoint
                </p>
                <p className="mt-0.5 truncate text-[13px] font-semibold text-white">
                  {selectedDevice.name}
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  {selectedDevice.ip_address} · Score{' '}
                  <span className="text-slate-200">{selectedDevice.suspicion_score}</span>/100
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getStatusBadgeClass(selectedDevice.status)}`}
                >
                  {selectedDevice.status}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getRouteBadgeClass(selectedDevice.route_mode)}`}
                >
                  {selectedDevice.route_mode}
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onReleaseDevice(selectedDevice.id)}
                disabled={disabled || !canRelease || busyAction === 'release'}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/12 px-3 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Unlock className="h-3.5 w-3.5" />
                Release Device
              </button>
              <button
                type="button"
                onClick={() => onSendNormalRequest('database')}
                disabled={disabled || busyAction === 'normal'}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/18 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Normal DB Check
              </button>
            </div>

            <div className="mt-3 border-t border-slate-800/80 pt-3">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Open New Session From Endpoint
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { kind: 'web' as ServiceKind, label: 'Web', Icon: Globe },
                  { kind: 'database' as ServiceKind, label: 'DB', Icon: Database },
                  { kind: 'fileshare' as ServiceKind, label: 'Share', Icon: FolderKanban },
                ].map(({ kind, label, Icon }) => (
                  <button
                    key={kind}
                    type="button"
                    disabled={disabled || busyAction === `session-${kind}`}
                    onClick={() => onOpenSession(selectedDevice.id, kind)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/75 px-2 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-violet-400/40 hover:bg-violet-500/10 disabled:opacity-40"
                  >
                    <Icon className="h-3 w-3 text-slate-400" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">Select a client node to inspect controls.</p>
        )}

        <div className="rounded-xl border border-slate-800/90 bg-slate-950/50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              <label
                htmlFor="threshold-slider"
                className="text-[10px] font-semibold uppercase tracking-wider text-slate-300"
              >
                Suspicion Threshold
              </label>
            </div>
            <span className="rounded border border-amber-500/30 bg-amber-500/12 px-2 py-0.5 font-mono text-xs font-semibold text-amber-200">
              {draftThreshold}
            </span>
          </div>
          <input
            id="threshold-slider"
            type="range"
            min={10}
            max={95}
            step={5}
            value={draftThreshold}
            disabled={disabled}
            onChange={(e) => setDraftThreshold(Number(e.target.value))}
            className="soc-slider mt-3 w-full cursor-pointer disabled:opacity-45"
          />
          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
            <span>Sensitive (10)</span>
            <span>Balanced (50)</span>
            <span>Strict (95)</span>
          </div>
          {draftThreshold !== threshold && (
            <button
              type="button"
              disabled={disabled || busyAction === 'threshold'}
              onClick={() => onUpdateThreshold(draftThreshold)}
              className="mt-2.5 w-full rounded-lg border border-amber-400/35 bg-amber-500/15 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
            >
              Apply Threshold ({draftThreshold})
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
