import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  Cpu,
  Database,
  FolderKanban,
  Globe,
  Laptop,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { Device, Service } from '../../types/mirage';
import {
  getRouteBadgeClass,
  getScoreBarColor,
  getStatusBadgeClass,
} from '../../utils/format';

export interface DeviceNodeData extends Record<string, unknown> {
  device: Device;
  threshold: number;
  selected: boolean;
  pulsing: boolean;
}

export interface ControllerCustomData extends Record<string, unknown> {
  threshold: number;
  activeDecoyCount: number;
  flaggedDeviceCount: number;
  pulsing: boolean;
}

export interface ServiceNodeData extends Record<string, unknown> {
  service: Service;
  pulsing: boolean;
  illuminated: boolean;
}

export interface ZoneFrameData extends Record<string, unknown> {
  label: string;
  sublabel: string;
  tone: 'emerald' | 'violet';
  width: number;
  height: number;
}

export type MirageDeviceNode = Node<DeviceNodeData, 'device'>;
export type MirageControllerNode = Node<ControllerCustomData, 'controller'>;
export type MirageServiceNode = Node<ServiceNodeData, 'service'>;
export type MirageZoneFrameNode = Node<ZoneFrameData, 'zoneFrame'>;

export function ZoneFrameNode({ data }: NodeProps<MirageZoneFrameNode>) {
  const isDecoy = data.tone === 'violet';
  return (
    <div
      style={{ width: data.width, height: data.height }}
      className={`pointer-events-none rounded-2xl border p-3 ${
        isDecoy
          ? 'border-violet-400/20 bg-violet-950/12'
          : 'border-emerald-500/20 bg-emerald-950/12'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
            isDecoy ? 'text-violet-300/90' : 'text-emerald-300/90'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isDecoy ? 'bg-violet-400' : 'bg-emerald-400'
            }`}
          />
          {data.label}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
          {data.sublabel}
        </span>
      </div>
    </div>
  );
}

export function DeviceNode({ data }: NodeProps<MirageDeviceNode>) {
  const { device, threshold, selected, pulsing } = data;
  const isSuspiciousTest = device.role === 'suspicious_test';
  const isFlagged = device.status === 'flagged';
  const isDecoyRoute = device.route_mode === 'decoy';
  const isWatching = device.status === 'watching';

  const borderClass = isDecoyRoute
    ? 'border-violet-400/60'
    : isFlagged
      ? 'border-rose-400/60'
      : isWatching
        ? 'border-amber-400/55'
        : selected
          ? 'border-sky-400/55'
          : 'border-slate-700/70';

  const pulseClass = pulsing
    ? isDecoyRoute || isFlagged
      ? 'pulse-alert'
      : 'pulse-real'
    : '';

  const Icon = isSuspiciousTest ? Terminal : Laptop;

  return (
    <div
      className={`w-[232px] cursor-pointer rounded-xl border bg-[#0c1322]/96 p-3.5 transition-all duration-200 hover:border-slate-400/60 ${borderClass} ${pulseClass} ${
        selected ? 'ring-1 ring-sky-400/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              isDecoyRoute
                ? 'border-violet-400/40 bg-violet-500/15 text-violet-300'
                : isWatching
                  ? 'border-amber-400/35 bg-amber-500/12 text-amber-300'
                  : isSuspiciousTest
                    ? 'border-slate-600/70 bg-slate-800/80 text-amber-300'
                    : 'border-sky-500/25 bg-sky-500/10 text-sky-300'
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-slate-100">{device.name}</p>
            <p className="font-mono text-[10px] text-slate-400">{device.ip_address}</p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getStatusBadgeClass(device.status)}`}
        >
          {device.status}
        </span>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[10px]">
          <span className="text-slate-500">Suspicion Score</span>
          <span className="font-mono font-semibold text-slate-200">
            {device.suspicion_score}
            <span className="text-slate-600">/100</span>
          </span>
        </div>
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
          <div
            className={`h-full rounded-full transition-all duration-500 ${getScoreBarColor(device.suspicion_score, threshold)}`}
            style={{ width: `${device.suspicion_score}%` }}
          />
          <div
            className="absolute top-0 h-full w-px bg-white/75"
            style={{ left: `${threshold}%` }}
          />
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2">
        <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
          {isSuspiciousTest ? 'Lab Test Client' : 'Employee'}
        </span>
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getRouteBadgeClass(device.route_mode)}`}
        >
          {device.route_mode}
        </span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-2 !border-[#0c1322] !bg-sky-400"
      />
    </div>
  );
}

export function ControllerNode({ data }: NodeProps<MirageControllerNode>) {
  const { threshold, activeDecoyCount, flaggedDeviceCount, pulsing } = data;
  const diverting = activeDecoyCount > 0 || flaggedDeviceCount > 0;

  return (
    <div
      className={`relative w-[216px] rounded-2xl border bg-[#0c1528]/96 p-4 text-center transition-all duration-300 ${
        diverting ? 'border-violet-400/50' : 'border-sky-400/35'
      } ${pulsing ? 'pulse-controller' : 'shadow-[0_14px_34px_-18px_rgba(0,0,0,0.9)]'}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-2 !border-[#0c1528] !bg-sky-400"
      />

      <div
        className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl border ${
          diverting
            ? 'border-violet-400/35 bg-violet-500/12 text-violet-300'
            : 'border-sky-400/30 bg-sky-500/12 text-sky-300'
        }`}
      >
        {diverting ? (
          <ShieldAlert className="h-5 w-5" />
        ) : (
          <Cpu className="h-5 w-5" />
        )}
      </div>

      <p className="mt-2.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        Mirage Policy Engine
      </p>
      <p className="mt-0.5 text-[13px] font-semibold text-white">Controller &amp; Router</p>

      <div className="mt-3 grid grid-cols-2 gap-1.5 text-center">
        <div className="rounded-lg border border-slate-800/90 bg-slate-950/65 px-2 py-1.5">
          <p className="text-[9px] uppercase tracking-wider text-slate-500">Threshold</p>
          <p className="font-mono text-xs font-semibold text-amber-300">&ge; {threshold}</p>
        </div>
        <div className="rounded-lg border border-slate-800/90 bg-slate-950/65 px-2 py-1.5">
          <p className="text-[9px] uppercase tracking-wider text-slate-500">Flagged</p>
          <p
            className={`font-mono text-xs font-semibold ${
              flaggedDeviceCount > 0 ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {flaggedDeviceCount}
          </p>
        </div>
      </div>

      <p className="mt-2.5 font-mono text-[9px] text-slate-500">
        New sessions switch dynamically
      </p>

      <Handle
        type="source"
        id="real-out"
        position={Position.Right}
        style={{ top: '34%' }}
        className="!h-2 !w-2 !border-2 !border-[#0c1528] !bg-emerald-400"
      />
      <Handle
        type="source"
        id="decoy-out"
        position={Position.Right}
        style={{ top: '68%' }}
        className="!h-2 !w-2 !border-2 !border-[#0c1528] !bg-violet-400"
      />
    </div>
  );
}

export function ServiceNode({ data }: NodeProps<MirageServiceNode>) {
  const { service, pulsing, illuminated } = data;
  const isDecoy = service.environment === 'decoy';
  const Icon =
    service.kind === 'database'
      ? Database
      : service.kind === 'fileshare'
        ? FolderKanban
        : Globe;

  const baseBorder = isDecoy
    ? illuminated
      ? 'border-violet-400/65'
      : 'border-violet-500/25'
    : illuminated
      ? 'border-emerald-400/55'
      : 'border-emerald-500/25';

  const pulseClass = pulsing ? (isDecoy ? 'pulse-decoy' : 'pulse-real') : '';

  return (
    <div
      className={`w-[238px] rounded-xl border px-3 py-2.5 transition-all duration-200 ${
        isDecoy ? 'bg-[#120d22]/95' : 'bg-[#091818]/95'
      } ${baseBorder} ${pulseClass}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className={`!h-2 !w-2 !border-2 !border-[#09121c] ${
          isDecoy ? '!bg-violet-400' : '!bg-emerald-400'
        }`}
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              isDecoy
                ? 'border-violet-400/30 bg-violet-500/12 text-violet-300'
                : 'border-emerald-400/30 bg-emerald-500/12 text-emerald-300'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-slate-100">{service.name}</p>
            <p className="truncate font-mono text-[10px] text-slate-500">
              {service.host}:{service.port}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${
            isDecoy
              ? 'border-violet-400/35 bg-violet-500/12 text-violet-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {isDecoy && <Sparkles className="h-2.5 w-2.5" />}
          {isDecoy ? 'DECOY' : 'REAL'}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-white/[0.05] pt-1.5 text-[10px]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-slate-400">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              service.status === 'active_decoy'
                ? 'bg-violet-400'
                : service.status === 'online'
                  ? 'bg-emerald-400'
                  : 'bg-slate-600'
            }`}
          />
          {service.status === 'active_decoy'
            ? 'Engaged'
            : service.status === 'standby'
              ? 'Standby'
              : 'Online'}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
            service.interaction_count > 0
              ? isDecoy
                ? 'bg-violet-500/20 text-violet-200'
                : 'bg-emerald-500/15 text-emerald-200'
              : 'text-slate-500'
          }`}
        >
          {service.interaction_count} {service.interaction_count === 1 ? 'hit' : 'hits'}
        </span>
      </div>
    </div>
  );
}
