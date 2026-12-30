import type {
  ActionResponse,
  ScenarioId,
  ServiceKind,
  SystemState,
} from '../types/mirage';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // Keep generic message when body isn't JSON.
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function getWebSocketUrl(): string {
  const configured = import.meta.env.VITE_WS_URL as string | undefined;
  if (configured) return configured;

  if (API_BASE) {
    const url = new URL(API_BASE);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = '/ws/events';
    return url.toString();
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/events`;
}

export const mirageApi = {
  getState: () => request<SystemState>('/api/state'),

  startDemo: (scenarioId: ScenarioId = 'recon_db', intervalSeconds = 1.5) =>
    request<ActionResponse>('/api/demo/start', {
      method: 'POST',
      body: JSON.stringify({
        scenario_id: scenarioId,
        interval_seconds: intervalSeconds,
      }),
    }),

  pauseDemo: () =>
    request<ActionResponse>('/api/demo/pause', { method: 'POST' }),

  resumeDemo: () =>
    request<ActionResponse>('/api/demo/resume', { method: 'POST' }),

  resetDemo: () =>
    request<ActionResponse>('/api/demo/reset', { method: 'POST' }),

  releaseDevice: (deviceId: string) =>
    request<ActionResponse>(`/api/devices/${encodeURIComponent(deviceId)}/release`, {
      method: 'POST',
    }),

  openDeviceSession: (deviceId: string, serviceKind: ServiceKind, action = 'query_records') =>
    request<ActionResponse>(`/api/devices/${encodeURIComponent(deviceId)}/session`, {
      method: 'POST',
      body: JSON.stringify({ service_kind: serviceKind, action }),
    }),

  updateThreshold: (threshold: number) =>
    request<ActionResponse>('/api/settings/threshold', {
      method: 'POST',
      body: JSON.stringify({ threshold }),
    }),

  simulateNormalRequest: (deviceId = 'dev-emp-1', serviceKind: ServiceKind = 'database') =>
    request<ActionResponse>('/api/simulate/normal-request', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, service_kind: serviceKind }),
    }),
};
