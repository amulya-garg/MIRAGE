import { useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import { Network } from 'lucide-react';
import type { ActivePulse } from '../../hooks/useMirage';
import type { Device, Service } from '../../types/mirage';
import {
  ControllerNode,
  DeviceNode,
  ServiceNode,
  ZoneFrameNode,
} from './nodes';
import { TrafficEdge } from './TrafficEdge';

interface NetworkTopologyProps {
  devices: Device[];
  services: Service[];
  threshold: number;
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  activePulse: ActivePulse | null;
}

const nodeTypes = {
  device: DeviceNode,
  controller: ControllerNode,
  service: ServiceNode,
  zoneFrame: ZoneFrameNode,
};

const edgeTypes = {
  traffic: TrafficEdge,
};

export function NetworkTopology({
  devices,
  services,
  threshold,
  selectedDeviceId,
  onSelectDevice,
  activePulse,
}: NetworkTopologyProps) {
  const { nodes, edges } = useMemo(() => {
    const builtNodes: Node[] = [];
    const builtEdges: Edge[] = [];

    const controllerId = 'mirage-controller';
    const flaggedCount = devices.filter((d) => d.status === 'flagged').length;
    const activeDecoyCount = services.filter(
      (s) => s.environment === 'decoy' && s.status === 'active_decoy'
    ).length;

    // Subtle enclosing frames clearly separating Real vs Decoy environments
    builtNodes.push(
      {
        id: 'zone-real-frame',
        type: 'zoneFrame',
        position: { x: 632, y: 12 },
        draggable: false,
        selectable: false,
        zIndex: -1,
        data: {
          label: 'Real Infrastructure',
          sublabel: 'Trusted Zone',
          tone: 'emerald',
          width: 268,
          height: 296,
        },
      },
      {
        id: 'zone-decoy-frame',
        type: 'zoneFrame',
        position: { x: 632, y: 326 },
        draggable: false,
        selectable: false,
        zIndex: -1,
        data: {
          label: 'Decoy Environment',
          sublabel: 'Adaptive Containment',
          tone: 'violet',
          width: 268,
          height: 296,
        },
      }
    );

    // Client endpoints column
    devices.forEach((device, idx) => {
      const y = 58 + idx * 158;
      const isPulsing = activePulse?.deviceId === device.id;
      builtNodes.push({
        id: device.id,
        type: 'device',
        position: { x: 18, y },
        draggable: false,
        data: {
          device,
          threshold,
          selected: device.id === selectedDeviceId,
          pulsing: isPulsing,
        },
      });

      const edgeStatus =
        device.route_mode === 'decoy'
          ? 'decoy'
          : device.status === 'watching'
            ? 'watching'
            : device.status === 'flagged'
              ? 'flagged'
              : device.status === 'released'
                ? 'released'
                : 'normal';

      const edgeActive =
        device.last_seen_at !== null || device.route_mode === 'decoy' || isPulsing;

      builtEdges.push({
        id: `edge-${device.id}-${controllerId}`,
        source: device.id,
        target: controllerId,
        type: 'traffic',
        data: {
          routeMode: device.route_mode,
          status: edgeStatus,
          active: edgeActive,
          burst: isPulsing,
          label:
            device.route_mode === 'decoy'
              ? 'REDIRECT → DECOY'
              : isPulsing
                ? 'REAL'
                : undefined,
        },
      });
    });

    // Center Mirage policy engine
    builtNodes.push({
      id: controllerId,
      type: 'controller',
      position: { x: 334, y: 214 },
      draggable: false,
      data: {
        threshold,
        activeDecoyCount,
        flaggedDeviceCount: flaggedCount,
        pulsing: Boolean(activePulse),
      },
    });

    const realServices = services.filter((s) => s.environment === 'real');
    const decoyServices = services.filter((s) => s.environment === 'decoy');

    realServices.forEach((service, idx) => {
      const y = 50 + idx * 84;
      const isPulsing = activePulse?.serviceId === service.id;
      builtNodes.push({
        id: service.id,
        type: 'service',
        position: { x: 647, y },
        draggable: false,
        data: {
          service,
          pulsing: isPulsing,
          illuminated: service.interaction_count > 0 || isPulsing,
        },
      });

      builtEdges.push({
        id: `edge-${controllerId}-${service.id}`,
        source: controllerId,
        sourceHandle: 'real-out',
        target: service.id,
        type: 'traffic',
        data: {
          routeMode: 'real',
          status: 'normal',
          active: service.interaction_count > 0 || isPulsing,
          burst: isPulsing,
          label: isPulsing ? 'REAL' : undefined,
        },
      });
    });

    decoyServices.forEach((service, idx) => {
      const y = 364 + idx * 84;
      const isPulsing = activePulse?.serviceId === service.id;
      const engaged =
        service.status === 'active_decoy' || service.interaction_count > 0 || isPulsing;

      builtNodes.push({
        id: service.id,
        type: 'service',
        position: { x: 647, y },
        draggable: false,
        data: {
          service,
          pulsing: isPulsing,
          illuminated: engaged,
        },
      });

      builtEdges.push({
        id: `edge-${controllerId}-${service.id}`,
        source: controllerId,
        sourceHandle: 'decoy-out',
        target: service.id,
        type: 'traffic',
        data: {
          routeMode: 'decoy',
          status: engaged ? 'decoy' : 'idle',
          active: engaged,
          burst: isPulsing,
          label: isPulsing
            ? 'DECOY HIT'
            : service.status === 'active_decoy'
              ? 'DECOY'
              : undefined,
        },
      });
    });

    return { nodes: builtNodes, edges: builtEdges };
  }, [activePulse, devices, selectedDeviceId, services, threshold]);

  return (
    <section className="soc-panel flex h-[540px] flex-col overflow-hidden rounded-2xl lg:h-[600px]">
      <div className="soc-panel-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-sky-400" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200">
            Live Network Topology
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 font-mono text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Real
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            Watching
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            Flagged
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            Decoy
          </span>
        </div>
      </div>

      <div className="relative flex-1 bg-[#060a12]/80">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.12 }}
          minZoom={0.45}
          maxZoom={1.5}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_event, node) => {
            if (node.type === 'device') {
              onSelectDevice(node.id);
            }
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color="rgba(148, 163, 184, 0.12)"
          />
          <Controls showInteractive={false} position="bottom-left" />
        </ReactFlow>

        <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-slate-800/80 bg-[#080c14]/88 px-2.5 py-1 font-mono text-[10px] text-slate-500 backdrop-blur-md">
          Click any client node to inspect controls
        </div>
      </div>
    </section>
  );
}
