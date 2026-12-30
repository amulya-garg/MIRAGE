import { useState } from 'react';
import { ChevronDown, ChevronUp, Laptop, MonitorSmartphone, Terminal } from 'lucide-react';
import type { Device } from '../../types/mirage';
import {
  formatTime,
  getRouteBadgeClass,
  getScoreBarColor,
  getStatusBadgeClass,
} from '../../utils/format';

interface DevicePanelProps {
  devices: Device[];
  threshold: number;
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
}

export function DevicePanel({
  devices,
  threshold,
  selectedDeviceId,
  onSelectDevice,
}: DevicePanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>('dev-test-1');

  return (
    <section className="soc-panel flex h-[450px] flex-col rounded-2xl">
      <div className="soc-panel-header flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <MonitorSmartphone className="h-4 w-4 text-sky-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
            Endpoint Monitoring
          </h2>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          {devices.length} endpoints
        </span>
      </div>

      <div className="soc-scroll flex-1 space-y-2.5 overflow-y-auto p-4">
        {devices.map((device) => {
          const isSelected = device.id === selectedDeviceId;
          const isExpanded = expandedId === device.id;
          const Icon = device.role === 'suspicious_test' ? Terminal : Laptop;

          return (
            <div
              key={device.id}
              onClick={() => onSelectDevice(device.id)}
              className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                device.route_mode === 'decoy'
                  ? 'border-violet-400/40 bg-violet-950/15'
                  : isSelected
                    ? 'border-sky-400/45 bg-slate-900/75'
                    : 'border-slate-800/80 bg-slate-950/55 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      device.route_mode === 'decoy'
                        ? 'border-violet-400/35 bg-violet-500/15 text-violet-300'
                        : device.role === 'suspicious_test'
                          ? 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                          : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-white">
                      {device.name}
                    </p>
                    <p className="font-mono text-[10px] text-slate-400">
                      {device.ip_address} · {formatTime(device.last_seen_at)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getStatusBadgeClass(device.status)}`}
                  >
                    {device.status}
                  </span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getRouteBadgeClass(device.route_mode)}`}
                  >
                    {device.route_mode}
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">
                    Suspicion Score{' '}
                    <span className="text-slate-600">(threshold {threshold})</span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-100">
                    {device.suspicion_score}
                    <span className="text-slate-600">/100</span>
                  </span>
                </div>
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getScoreBarColor(device.suspicion_score, threshold)}`}
                    style={{ width: `${device.suspicion_score}%` }}
                  />
                  <div
                    title={`Threshold: ${threshold}`}
                    className="absolute top-0 h-full w-0.5 bg-white/80"
                    style={{ left: `${threshold}%` }}
                  />
                </div>
              </div>

              {device.score_reasons.length > 0 && (
                <div className="mt-2.5 border-t border-slate-800/70 pt-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedId(isExpanded ? null : device.id);
                    }}
                    className="flex w-full items-center justify-between text-[10px] font-medium text-amber-300/90 transition hover:text-amber-200"
                  >
                    <span>
                      {device.score_reasons.length} scoring rule
                      {device.score_reasons.length > 1 ? 's' : ''} triggered
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {isExpanded && (
                    <ul className="mt-2 space-y-1.5">
                      {device.score_reasons.map((reason, idx) => (
                        <li
                          key={`${reason.rule_id}-${idx}`}
                          className="flex items-start justify-between gap-2 rounded-lg border border-slate-800/60 bg-black/30 px-2.5 py-1.5 text-[10px]"
                        >
                          <span className="text-slate-300">{reason.label}</span>
                          <span className="shrink-0 font-mono font-semibold text-amber-300">
                            +{reason.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
