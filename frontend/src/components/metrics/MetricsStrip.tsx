import {
  Activity,
  GitFork,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';
import type { MetricsSnapshot } from '../../types/mirage';

interface MetricsStripProps {
  metrics: MetricsSnapshot;
}

export function MetricsStrip({ metrics }: MetricsStripProps) {
  const cards = [
    {
      label: 'Time to Redirect',
      value:
        metrics.time_to_redirect_seconds !== null
          ? `${metrics.time_to_redirect_seconds.toFixed(2)}s`
          : '—',
      sub: 'First alert → decoy switch',
      Icon: Timer,
      accent: 'text-sky-300',
      iconWrap: 'border-sky-500/20 bg-sky-500/10 text-sky-400',
      barPct: metrics.time_to_redirect_seconds !== null ? 100 : 0,
      barColor: 'bg-sky-400/70',
    },
    {
      label: 'Post-Detection Decoy',
      value:
        metrics.post_detection_decoy_pct !== null
          ? `${metrics.post_detection_decoy_pct.toFixed(0)}%`
          : '—',
      sub:
        metrics.post_detection_session_count > 0
          ? `${metrics.post_detection_decoy_sessions}/${metrics.post_detection_session_count} new sessions`
          : 'Awaiting post-flag sessions',
      Icon: GitFork,
      accent:
        metrics.post_detection_decoy_pct !== null ? 'text-violet-300' : 'text-slate-200',
      iconWrap: 'border-violet-500/25 bg-violet-500/10 text-violet-300',
      barPct: metrics.post_detection_decoy_pct ?? 0,
      barColor: 'bg-violet-400/80',
    },
    {
      label: 'Suspicious Events',
      value: String(metrics.suspicious_event_count),
      sub: `${metrics.total_events} total logged`,
      Icon: Activity,
      accent: metrics.suspicious_event_count > 0 ? 'text-amber-300' : 'text-slate-200',
      iconWrap:
        metrics.suspicious_event_count > 0
          ? 'border-amber-500/25 bg-amber-500/10 text-amber-300'
          : 'border-slate-700/60 bg-slate-800/50 text-slate-400',
      barPct: Math.min(100, metrics.suspicious_event_count * 16),
      barColor: 'bg-amber-400/75',
    },
    {
      label: 'Decoy Interactions',
      value: String(metrics.decoy_interaction_count),
      sub: `${metrics.real_interaction_count} real service hits`,
      Icon: Sparkles,
      accent: metrics.decoy_interaction_count > 0 ? 'text-violet-300' : 'text-slate-200',
      iconWrap:
        metrics.decoy_interaction_count > 0
          ? 'border-violet-500/25 bg-violet-500/10 text-violet-300'
          : 'border-slate-700/60 bg-slate-800/50 text-slate-400',
      barPct: Math.min(100, metrics.decoy_interaction_count * 25),
      barColor: 'bg-violet-400/75',
    },
    {
      label: 'Normal False Positives',
      value:
        metrics.normal_false_positive_count !== null
          ? String(metrics.normal_false_positive_count)
          : '—',
      sub:
        metrics.normal_false_positive_count === 0
          ? 'Legitimate traffic unaffected'
          : 'Baseline check pending',
      Icon: ShieldCheck,
      accent:
        metrics.normal_false_positive_count === 0
          ? 'text-emerald-300'
          : metrics.normal_false_positive_count && metrics.normal_false_positive_count > 0
            ? 'text-rose-300'
            : 'text-slate-200',
      iconWrap:
        metrics.normal_false_positive_count === 0
          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
          : 'border-slate-700/60 bg-slate-800/50 text-slate-400',
      barPct: metrics.normal_false_positive_count === 0 ? 100 : 0,
      barColor:
        metrics.normal_false_positive_count && metrics.normal_false_positive_count > 0
          ? 'bg-rose-400/80'
          : 'bg-emerald-400/70',
    },
  ];

  return (
    <section
      aria-label="Security metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
    >
      {cards.map((card) => {
        const Icon = card.Icon;
        return (
          <div
            key={card.label}
            className="soc-panel soc-panel-hover relative overflow-hidden rounded-xl px-4 py-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {card.label}
                </p>
                <p
                  className={`mt-1.5 font-mono text-[22px] font-semibold leading-none tracking-tight ${card.accent}`}
                >
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${card.iconWrap}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-slate-800/80">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${card.barColor}`}
                style={{ width: `${card.barPct}%` }}
              />
            </div>
            <p className="mt-1.5 truncate text-[11px] text-slate-500">{card.sub}</p>
          </div>
        );
      })}
    </section>
  );
}
