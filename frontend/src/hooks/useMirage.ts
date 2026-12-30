import { useCallback, useEffect, useRef, useState } from 'react';
import { getWebSocketUrl, mirageApi } from '../api/client';
import type {
  ConnectionStatus,
  DemoState,
  IntentEstimate,
  MetricsSnapshot,
  MirageEvent,
  ScenarioId,
  ServiceKind,
  SystemState,
  WSMessage,
} from '../types/mirage';

export interface ActivePulse {
  eventId: string;
  deviceId: string | null;
  serviceId: string | null;
  routeMode: 'real' | 'decoy' | null;
  isAlert: boolean;
  timestamp: number;
}

export interface FeedbackBanner {
  id: number;
  kind: 'success' | 'error' | 'info';
  message: string;
}

interface EventPayload {
  event: MirageEvent;
  metrics: MetricsSnapshot;
  intent: IntentEstimate;
}

const PULSE_DURATION_MS = 2600;
const RECONNECT_DELAY_MS = 2500;

export function useMirage() {
  const [state, setState] = useState<SystemState | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('dev-test-1');
  const [activePulse, setActivePulse] = useState<ActivePulse | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const feedbackIdRef = useRef<number>(0);
  const unmountedRef = useRef<boolean>(false);

  const showFeedback = useCallback((kind: FeedbackBanner['kind'], message: string) => {
    feedbackIdRef.current += 1;
    const id = feedbackIdRef.current;
    setFeedback({ id, kind, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev && prev.id === id ? null : prev));
    }, 3800);
  }, []);

  const triggerPulse = useCallback((event: MirageEvent) => {
    const isAlert =
      event.severity === 'high' ||
      event.event_type === 'route_switched_decoy' ||
      event.event_type === 'decoy_interaction';
    setActivePulse({
      eventId: event.id,
      deviceId: event.device_id,
      serviceId: event.destination_service,
      routeMode: event.route_mode,
      isAlert,
      timestamp: Date.now(),
    });
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setActivePulse(null);
    }, PULSE_DURATION_MS);
  }, []);

  const fetchInitialState = useCallback(async () => {
    try {
      const snapshot = await mirageApi.getState();
      if (unmountedRef.current) return;
      setState(snapshot);
      setError(null);
    } catch (err) {
      if (unmountedRef.current) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach MIRAGE backend API.'
      );
      setConnectionStatus('disconnected');
    } finally {
      if (!unmountedRef.current) setLoading(false);
    }
  }, []);

  const connectWebSocket = useCallback(() => {
    if (unmountedRef.current) return;
    if (wsRef.current) {
      const oldWs = wsRef.current;
      wsRef.current = null;
      oldWs.close();
    }

    const ws = new WebSocket(getWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      if (unmountedRef.current || wsRef.current !== ws) return;
      setConnectionStatus('connected');
      setError(null);
    };

    ws.onmessage = (raw) => {
      if (unmountedRef.current || wsRef.current !== ws) return;
      try {
        const message = JSON.parse(raw.data as string) as WSMessage;
        if (message.type === 'snapshot') {
          const snapshot = message.payload as SystemState;
          setState(snapshot);
          setLoading(false);
          setError(null);
        } else if (message.type === 'event') {
          const payload = message.payload as EventPayload;
          triggerPulse(payload.event);
          setState((prev) => {
            if (!prev) return prev;
            const exists = prev.events.some((e) => e.id === payload.event.id);
            const events = exists ? prev.events : [...prev.events, payload.event];
            return {
              ...prev,
              events,
              metrics: payload.metrics,
              intent: payload.intent,
              updated_at: message.timestamp,
            };
          });
        } else if (message.type === 'demo_status') {
          const demo = message.payload as DemoState;
          setState((prev) => (prev ? { ...prev, demo } : prev));
        } else if (message.type === 'error') {
          const errPayload = message.payload as { message?: string };
          showFeedback('error', errPayload.message ?? 'Simulation error reported by backend.');
        }
      } catch {
        // Ignore malformed non-JSON frames safely.
      }
    };

    ws.onclose = () => {
      // Ignore close events from superseded sockets (e.g. React StrictMode double-mount).
      if (unmountedRef.current || wsRef.current !== ws) return;
      wsRef.current = null;
      setConnectionStatus('reconnecting');
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        if (!unmountedRef.current) {
          void fetchInitialState();
          connectWebSocket();
        }
      }, RECONNECT_DELAY_MS);
    };

    ws.onerror = () => {
      if (unmountedRef.current || wsRef.current !== ws) return;
      setConnectionStatus('disconnected');
    };
  }, [fetchInitialState, showFeedback, triggerPulse]);

  useEffect(() => {
    unmountedRef.current = false;
    void fetchInitialState();
    connectWebSocket();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      if (wsRef.current) {
        const closing = wsRef.current;
        wsRef.current = null;
        closing.close();
      }
    };
  }, [connectWebSocket, fetchInitialState]);

  const runAction = useCallback(
    async (actionKey: string, fn: () => Promise<{ message: string; state: SystemState }>) => {
      setBusyAction(actionKey);
      try {
        const res = await fn();
        setState(res.state);
        setError(null);
        showFeedback('success', res.message);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Action failed.';
        setError(msg);
        showFeedback('error', msg);
      } finally {
        setBusyAction(null);
      }
    },
    [showFeedback]
  );

  const retryConnection = useCallback(() => {
    setConnectionStatus('connecting');
    void fetchInitialState();
    connectWebSocket();
  }, [connectWebSocket, fetchInitialState]);

  return {
    state,
    loading,
    connectionStatus,
    error,
    busyAction,
    selectedDeviceId,
    setSelectedDeviceId,
    activePulse,
    feedback,
    retryConnection,
    startDemo: (scenarioId: ScenarioId) =>
      runAction('start', () => mirageApi.startDemo(scenarioId, 1.5)),
    pauseDemo: () => runAction('pause', () => mirageApi.pauseDemo()),
    resumeDemo: () => runAction('resume', () => mirageApi.resumeDemo()),
    resetDemo: () => runAction('reset', () => mirageApi.resetDemo()),
    releaseDevice: (deviceId: string) =>
      runAction('release', () => mirageApi.releaseDevice(deviceId)),
    openSession: (deviceId: string, kind: ServiceKind) =>
      runAction(`session-${kind}`, () => mirageApi.openDeviceSession(deviceId, kind)),
    updateThreshold: (threshold: number) =>
      runAction('threshold', () => mirageApi.updateThreshold(threshold)),
    sendNormalRequest: (kind: ServiceKind = 'database') =>
      runAction('normal', () => mirageApi.simulateNormalRequest('dev-emp-1', kind)),
  };
}
