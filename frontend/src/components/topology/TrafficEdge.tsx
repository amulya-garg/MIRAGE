import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';

export interface TrafficEdgeData extends Record<string, unknown> {
  routeMode: 'real' | 'decoy' | null;
  status: 'normal' | 'watching' | 'flagged' | 'released' | 'decoy' | 'idle';
  active: boolean;
  burst: boolean;
  label?: string;
}

export type MirageTrafficEdge = Edge<TrafficEdgeData, 'traffic'>;

export function TrafficEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<MirageTrafficEdge>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: 0.35,
  });

  const isDecoy = data?.routeMode === 'decoy' || data?.status === 'decoy';
  const isWatching = data?.status === 'watching';
  const isActive = Boolean(data?.active);
  const isBurst = Boolean(data?.burst);

  const stroke = isDecoy
    ? isBurst
      ? '#c084fc'
      : isActive
        ? 'rgba(167,139,250,0.82)'
        : 'rgba(167,139,250,0.22)'
    : isWatching
      ? 'rgba(251,191,36,0.85)'
      : isBurst
        ? '#34d399'
        : isActive
          ? 'rgba(52,211,153,0.72)'
          : 'rgba(148,163,184,0.22)';

  const strokeWidth = isBurst ? 2.6 : isActive ? 1.8 : 1.25;
  const flowClass = isBurst ? 'edge-flow-burst' : isActive ? 'edge-flow-active' : '';
  const showLabel = Boolean(data?.label) && (isActive || isBurst || isDecoy);

  return (
    <>
      {isBurst && (
        <path
          d={edgePath}
          fill="none"
          stroke={isDecoy ? 'rgba(167,139,250,0.22)' : 'rgba(52,211,153,0.2)'}
          strokeWidth={6}
          strokeLinecap="round"
        />
      )}

      <BaseEdge
        id={id}
        path={edgePath}
        className={flowClass}
        style={{
          stroke,
          strokeWidth,
          transition: 'stroke 260ms ease, stroke-width 220ms ease',
        }}
      />

      {showLabel && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className={`pointer-events-none absolute rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider backdrop-blur-md ${
              isDecoy
                ? 'border-violet-400/45 bg-[#130d24]/92 text-violet-200'
                : isWatching
                  ? 'border-amber-400/45 bg-[#1f1708]/92 text-amber-200'
                  : 'border-emerald-400/35 bg-[#071815]/92 text-emerald-200'
            }`}
          >
            {data?.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
