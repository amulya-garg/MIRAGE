import { BrainCircuit, Info, TrendingUp } from 'lucide-react';
import type { IntentEstimate, IntentLabel } from '../../types/mirage';
import { formatIntentLabel } from '../../utils/format';

interface IntentPanelProps {
  intent: IntentEstimate;
}

interface IntentRow {
  key: IntentLabel;
  label: string;
  value: number;
  barClass: string;
  textClass: string;
  dotClass: string;
  desc: string;
}

export function IntentPanel({ intent }: IntentPanelProps) {
  const rows: IntentRow[] = [
    {
      key: 'reconnaissance',
      label: 'Reconnaissance',
      value: intent.reconnaissance_probability,
      barClass: 'bg-sky-400',
      textClass: 'text-sky-300',
      dotClass: 'bg-sky-400',
      desc: 'Host sweeps & port probes',
    },
    {
      key: 'data_theft',
      label: 'Data Theft',
      value: intent.data_theft_probability,
      barClass: 'bg-amber-400',
      textClass: 'text-amber-300',
      dotClass: 'bg-amber-400',
      desc: 'Sensitive DB access & enumeration',
    },
    {
      key: 'ransomware_spread',
      label: 'Ransomware Spread',
      value: intent.ransomware_probability,
      barClass: 'bg-violet-400',
      textClass: 'text-violet-300',
      dotClass: 'bg-violet-400',
      desc: 'Cross-host file-share traversal',
    },
  ];

  const totalPct = (
    intent.reconnaissance_probability +
    intent.data_theft_probability +
    intent.ransomware_probability
  ).toFixed(0);

  return (
    <section className="soc-panel soc-panel-hover flex flex-col rounded-2xl">
      <div className="soc-panel-header flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-4 w-4 text-violet-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
            Intent Intelligence
          </h2>
        </div>
        <span className="rounded border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-300">
          Heuristic · &Sigma; {totalPct}%
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-800/90 bg-slate-950/60 px-3.5 py-3">
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              <TrendingUp className="h-3 w-3 text-violet-400" />
              Leading Hypothesis
            </p>
            <p className="mt-1 text-[15px] font-semibold text-white">
              {formatIntentLabel(intent.leading_intent)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
              Confidence
            </p>
            <p className="mt-0.5 font-mono text-xl font-semibold text-violet-300">
              {intent.leading_intent ? `${intent.confidence.toFixed(1)}%` : '—'}
            </p>
          </div>
        </div>

        {/* Clean stacked proportion strip */}
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
          {rows.map((row) => (
            <div
              key={row.key}
              className={`h-full transition-all duration-700 ease-out ${row.barClass} ${
                intent.leading_intent === row.key ? 'opacity-100' : 'opacity-45'
              }`}
              style={{ width: `${row.value}%` }}
            />
          ))}
        </div>

        <div className="space-y-3">
          {rows.map((row) => {
            const isLeader = intent.leading_intent === row.key;
            return (
              <div key={row.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${row.dotClass}`} />
                    <span
                      className={`text-xs font-medium ${
                        isLeader ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {row.label}
                    </span>
                    {isLeader && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-300">
                        Top
                      </span>
                    )}
                  </div>
                  <span className={`font-mono text-xs font-semibold ${row.textClass}`}>
                    {row.value.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-slate-800/80">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${row.barClass} ${
                      isLeader ? 'opacity-100' : 'opacity-60'
                    }`}
                    style={{ width: `${Math.max(2, row.value)}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-slate-500">{row.desc}</p>
              </div>
            );
          })}
        </div>

        {intent.evidence_summary.length > 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/45 p-3">
            <p className="mb-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Evidence Behind Estimate
            </p>
            <ul className="space-y-1.5">
              {intent.evidence_summary
                .slice(-3)
                .reverse()
                .map((note, idx) => (
                  <li
                    key={`${note}-${idx}`}
                    className="flex items-start gap-2 text-[11px] leading-snug text-slate-300"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
                    {note}
                  </li>
                ))}
            </ul>
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-800 px-3 py-2.5 text-center text-[11px] text-slate-500">
            Equal prior belief (33.3% each) — awaiting network evidence.
          </p>
        )}

        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-500">
          <Info className="mt-0.5 h-3 w-3 shrink-0" />
          <span>{intent.disclaimer}</span>
        </p>
      </div>
    </section>
  );
}
