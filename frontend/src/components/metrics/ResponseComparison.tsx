import { ShieldCheck, Sparkles, ArrowLeftRight } from 'lucide-react';
import type { MirageEvent } from '../../types/mirage';
import { formatTime } from '../../utils/format';

interface ResponseComparisonProps {
  events: MirageEvent[];
}

export function ResponseComparison({ events }: ResponseComparisonProps) {
  const realEvents = events.filter(
    (e) =>
      e.service_response_preview !== null &&
      e.service_response_preview.environment === 'real'
  );
  const decoyEvents = events.filter(
    (e) =>
      e.service_response_preview !== null &&
      e.service_response_preview.environment === 'decoy'
  );

  const latestReal = realEvents[realEvents.length - 1] ?? null;
  const latestDecoy = decoyEvents[decoyEvents.length - 1] ?? null;

  if (!latestReal && !latestDecoy) {
    return null;
  }

  return (
    <section
      aria-label="Real versus decoy response verification"
      className="soc-panel rounded-2xl p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-slate-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
            Live Response Verification — Real vs. Decoy
          </h2>
        </div>
        <span className="font-mono text-[10px] text-slate-500">
          Confirmed from backend service payloads
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Latest REAL response */}
        <div className="rounded-xl border border-emerald-500/25 bg-[#071614]/65 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Latest Real Service Response
            </span>
            {latestReal && (
              <span className="font-mono text-[10px] text-slate-500">
                {formatTime(latestReal.timestamp)}
              </span>
            )}
          </div>

          {latestReal?.service_response_preview ? (
            <div className="mt-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-white">
                  {latestReal.service_response_preview.service_name}
                </span>
                <span className="rounded border border-emerald-500/35 bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200">
                  {String(latestReal.service_response_preview.synthetic_data.environment_tag ?? 'REAL')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Client: <span className="text-slate-200">{latestReal.device_name}</span> ·{' '}
                {latestReal.service_response_preview.summary}
              </p>
              <pre className="soc-scroll max-h-24 overflow-auto rounded-lg border border-emerald-500/15 bg-black/35 p-2 font-mono text-[10px] leading-relaxed text-emerald-100/80">
                {JSON.stringify(
                  latestReal.service_response_preview.synthetic_data.records ??
                    latestReal.service_response_preview.synthetic_data,
                  null,
                  2
                )}
              </pre>
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-slate-500">
              Awaiting a legitimate session against real services.
            </p>
          )}
        </div>

        {/* Latest DECOY response */}
        <div className="rounded-xl border border-violet-400/30 bg-[#130d24]/70 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Latest Decoy Service Response
            </span>
            {latestDecoy && (
              <span className="font-mono text-[10px] text-slate-500">
                {formatTime(latestDecoy.timestamp)}
              </span>
            )}
          </div>

          {latestDecoy?.service_response_preview ? (
            <div className="mt-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-white">
                  {latestDecoy.service_response_preview.service_name}
                </span>
                <div className="flex items-center gap-1.5">
                  {typeof latestDecoy.service_response_preview.synthetic_data.watermark ===
                    'string' && (
                    <span className="rounded border border-violet-400/40 bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] text-violet-200">
                      {latestDecoy.service_response_preview.synthetic_data.watermark}
                    </span>
                  )}
                  <span className="rounded border border-violet-400/30 bg-violet-500/12 px-1.5 py-0.5 font-mono text-[10px] text-violet-200">
                    {String(
                      latestDecoy.service_response_preview.synthetic_data.environment_tag ?? 'DECOY'
                    )}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                Client: <span className="text-slate-200">{latestDecoy.device_name}</span> ·{' '}
                {latestDecoy.service_response_preview.summary}
              </p>
              <pre className="soc-scroll max-h-24 overflow-auto rounded-lg border border-violet-400/15 bg-black/35 p-2 font-mono text-[10px] leading-relaxed text-violet-100/85">
                {JSON.stringify(
                  latestDecoy.service_response_preview.synthetic_data.records ??
                    latestDecoy.service_response_preview.synthetic_data,
                  null,
                  2
                )}
              </pre>
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-slate-500">
              Decoy environment is on standby — awaiting threshold redirect.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
