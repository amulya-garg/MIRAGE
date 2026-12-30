import type {
  DeviceStatus,
  EventCategory,
  IntentLabel,
  RouteMode,
} from '../types/mirage';

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatIntentLabel(label: IntentLabel | null): string {
  if (!label) return 'Insufficient evidence';
  switch (label) {
    case 'reconnaissance':
      return 'Reconnaissance';
    case 'data_theft':
      return 'Data Theft';
    case 'ransomware_spread':
      return 'Ransomware Spread';
  }
}

export function getStatusBadgeClass(status: DeviceStatus): string {
  switch (status) {
    case 'flagged':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
    case 'watching':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    case 'released':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40';
    case 'normal':
    default:
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
  }
}

export function getRouteBadgeClass(route: RouteMode | null): string {
  if (route === 'decoy') {
    return 'bg-violet-500/20 text-violet-200 border-violet-400/45';
  }
  return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
}

export function getCategoryLabelClass(category: EventCategory): string {
  switch (category) {
    case 'detection':
      return 'text-amber-300 bg-amber-500/10 border-amber-500/30';
    case 'routing':
      return 'text-violet-300 bg-violet-500/15 border-violet-400/35';
    case 'service':
      return 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30';
    case 'analyst':
      return 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30';
    case 'system':
      return 'text-slate-300 bg-slate-500/15 border-slate-500/30';
    default:
      return 'text-sky-300 bg-sky-500/10 border-sky-500/30';
  }
}

export function getScoreBarColor(score: number, threshold: number): string {
  if (score >= threshold) return 'bg-gradient-to-r from-amber-500 via-rose-500 to-violet-500';
  if (score > 0) return 'bg-gradient-to-r from-cyan-400 to-amber-400';
  return 'bg-emerald-500/70';
}
