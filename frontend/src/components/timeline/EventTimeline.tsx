import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Clock,
  GitFork,
  Radio,
  Server,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { EventCategory, MirageEvent } from '../../types/mirage';
import {
  formatTime,
  getCategoryLabelClass,
  getRouteBadgeClass,
} from '../../utils/format';

interface EventTimelineProps {
  events: MirageEvent[];
}

const FILTERS: Array<{ id: 'all' | EventCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'detection', label: 'Detection' },
  { id: 'routing', label: 'Routing' },
  { id: 'service', label: 'Service' },
  { id: 'analyst', label: 'Analyst' },
];

function getSeverityAccent(severity: MirageEvent['severity']): string {
  switch (severity) {
    case 'high':
      return 'border-l-rose-400';
    case 'medium':
      return 'border-l-amber-400';
    case 'low':
      return 'border-l-sky-400';
    case 'info':
    default:
      return 'border-l-slate-700';
  }
}

function getCategoryIcon(category: EventCategory) {
  switch (category) {
    case 'detection':
      return ShieldAlert;
    case 'routing':
      return GitFork;
    case 'service':
      return Server;
    case 'analyst':
      return UserCheck;
    default:
      return Activity;
  }
}

export function EventTimeline({ events }: EventTimelineProps) {
  const [filter, setFilter] = useState<'all' | EventCategory>('all');
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const filtered =
    filter === 'all' ? events : events.filter((event) => event.category === filter);

  useEffect(() => {
    if (autoScroll && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [autoScroll, filtered.length]);

  return (
    <section className="soc-panel flex h-[450px] flex-col rounded-2xl">
      <div className="soc-panel-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-sky-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
            Attack Timeline
          </h2>
          <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                filter === item.id
                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                  : 'border-transparent bg-slate-900/60 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            title="Toggle auto-scroll"
            className={`ml-1.5 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] transition ${
              autoScroll
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-800 bg-slate-900/60 text-slate-500'
            }`}
          >
            <Radio className="h-3 w-3" />
            Auto
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="soc-scroll flex-1 overflow-y-auto px-4 py-3"
      >
        {filtered.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-800/90 bg-slate-950/30 p-6 text-center">
            <Clock className="h-6 w-6 text-slate-600" />
            <p className="mt-2.5 text-xs font-medium text-slate-300">
              No backend events recorded yet
            </p>
            <p className="mt-1 max-w-xs text-[11px] text-slate-500">
              Use <span className="text-sky-300">Start Demo</span> or{' '}
              <span className="text-emerald-300">Normal DB Check</span> to stream live
              events from FastAPI over WebSockets.
            </p>
          </div>
        ) : (
          <ol className="space-y-2">
            {filtered.map((event) => {
              const isExpanded = expandedEventId === event.id;
              const isDecoy =
                event.route_mode === 'decoy' ||
                event.event_type === 'route_switched_decoy' ||
                event.event_type === 'decoy_interaction';
              const hasDetails =
                Object.keys(event.evidence ?? {}).length > 0 ||
                event.service_response_preview !== null;
              const CategoryIcon = getCategoryIcon(event.category);

              return (
                <li
                  key={event.id}
                  className={`animate-event-in rounded-xl border border-slate-800/80 border-l-2 bg-slate-950/60 px-3.5 py-2.5 transition hover:border-slate-700/90 ${getSeverityAccent(
                    isDecoy && event.severity === 'high' ? 'high' : event.severity
                  )}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] text-slate-500">
                        {formatTime(event.timestamp)}
                      </span>
                      <span className="font-mono text-[9px] text-slate-600">
                        #{event.sequence}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getCategoryLabelClass(event.category)}`}
                      >
                        <CategoryIcon className="h-2.5 w-2.5" />
                        {event.category}
                      </span>
                      {event.route_mode && (
                        <span
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${getRouteBadgeClass(event.route_mode)}`}
                        >
                          {event.route_mode === 'decoy' && (
                            <Sparkles className="h-2.5 w-2.5" />
                          )}
                          {event.route_mode}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {event.score_delta > 0 && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                          +{event.score_delta}
                        </span>
                      )}
                      {event.score_after !== null && (
                        <span className="font-mono text-[10px] text-slate-400">
                          Score <span className="text-slate-200">{event.score_after}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-1.5 text-[12px] leading-relaxed text-slate-200">
                    {event.description}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      {event.device_name ?? 'System'}
                      {event.destination_service ? ` → ${event.destination_service}` : ''}
                    </span>

                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEventId(isExpanded ? null : event.id)
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-300/90 transition hover:text-sky-200"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                        {isExpanded ? 'Hide evidence' : 'Inspect evidence'}
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-2 border-t border-slate-800/80 pt-2">
                      {event.service_response_preview && (
                        <div>
                          <p
                            className={`mb-1 font-mono text-[9px] font-semibold uppercase tracking-wider ${
                              event.service_response_preview.is_decoy
                                ? 'text-violet-300'
                                : 'text-emerald-300'
                            }`}
                          >
                            Synthetic Service Response (
                            {event.service_response_preview.environment.toUpperCase()})
                          </p>
                          <pre className="soc-scroll max-h-36 overflow-auto rounded-lg border border-slate-800/80 bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-slate-300">
                            {JSON.stringify(
                              event.service_response_preview.synthetic_data,
                              null,
                              2
                            )}
                          </pre>
                        </div>
                      )}
                      {Object.keys(event.evidence ?? {}).length > 0 && (
                        <div>
                          <p className="mb-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                            Event Evidence
                          </p>
                          <pre className="soc-scroll max-h-28 overflow-auto rounded-lg border border-slate-800/80 bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-slate-400">
                            {JSON.stringify(event.evidence, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
