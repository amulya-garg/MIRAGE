export type DeviceRole = 'normal' | 'suspicious_test';
export type DeviceStatus = 'normal' | 'watching' | 'flagged' | 'released';
export type RouteMode = 'real' | 'decoy';
export type ServiceKind = 'web' | 'database' | 'fileshare';
export type EnvironmentType = 'real' | 'decoy';
export type ServiceStatus = 'online' | 'active_decoy' | 'standby';
export type IntentLabel = 'reconnaissance' | 'data_theft' | 'ransomware_spread';
export type DemoStatus = 'idle' | 'running' | 'paused' | 'completed';
export type ScenarioId = 'recon_db' | 'ransomware_spread';
export type EventCategory =
  | 'network'
  | 'detection'
  | 'routing'
  | 'service'
  | 'analyst'
  | 'intent'
  | 'system';
export type EventSeverity = 'info' | 'low' | 'medium' | 'high';
export type WSMessageType = 'snapshot' | 'event' | 'demo_status' | 'error';

export interface ScoreReason {
  rule_id: string;
  label: string;
  points: number;
  timestamp: string;
}

export interface Device {
  id: string;
  name: string;
  ip_address: string;
  role: DeviceRole;
  status: DeviceStatus;
  suspicion_score: number;
  route_mode: RouteMode;
  first_suspicious_at: string | null;
  redirected_at: string | null;
  released_at: string | null;
  last_seen_at: string | null;
  score_reasons: ScoreReason[];
}

export interface Service {
  id: string;
  name: string;
  kind: ServiceKind;
  environment: EnvironmentType;
  status: ServiceStatus;
  host: string;
  port: number;
  description: string;
  interaction_count: number;
  last_accessed_at: string | null;
}

export interface ControllerNodeData {
  id: string;
  name: string;
  status: string;
  threshold: number;
}

export interface TopologyLink {
  id: string;
  source: string;
  target: string;
  route_mode: RouteMode | null;
  label: string;
  active: boolean;
}

export interface MirageEvent {
  id: string;
  sequence: number;
  timestamp: string;
  device_id: string | null;
  device_name: string | null;
  event_type: string;
  category: EventCategory;
  severity: EventSeverity;
  description: string;
  score_delta: number;
  score_after: number | null;
  destination_service: string | null;
  route_mode: RouteMode | null;
  session_id: string | null;
  evidence: Record<string, unknown>;
  service_response_preview: ServiceResponse | null;
}

export interface ServiceResponse {
  service_id: string;
  service_name: string;
  environment: EnvironmentType;
  kind: ServiceKind;
  action: string;
  status_code: number;
  auth_result: string;
  summary: string;
  is_decoy: boolean;
  synthetic_data: Record<string, unknown>;
  timestamp: string;
}

export interface IntentEstimate {
  reconnaissance_probability: number;
  data_theft_probability: number;
  ransomware_probability: number;
  leading_intent: IntentLabel | null;
  confidence: number;
  updated_at: string;
  is_heuristic: boolean;
  disclaimer: string;
  evidence_summary: string[];
}

export interface MetricsSnapshot {
  time_to_redirect_seconds: number | null;
  post_detection_decoy_pct: number | null;
  suspicious_event_count: number;
  decoy_interaction_count: number;
  real_interaction_count: number;
  post_detection_session_count: number;
  post_detection_decoy_sessions: number;
  normal_false_positive_count: number | null;
  total_events: number;
}

export interface ScenarioInfo {
  id: ScenarioId;
  name: string;
  description: string;
  total_steps: number;
}

export interface DemoState {
  status: DemoStatus;
  scenario_id: ScenarioId | null;
  scenario_name: string | null;
  current_step: number;
  total_steps: number;
  interval_seconds: number;
  started_at: string | null;
  completed_at: string | null;
}

export interface SystemState {
  simulation_mode: string;
  threshold: number;
  controller: ControllerNodeData;
  devices: Device[];
  services: Service[];
  topology_links: TopologyLink[];
  events: MirageEvent[];
  intent: IntentEstimate;
  metrics: MetricsSnapshot;
  demo: DemoState;
  available_scenarios: ScenarioInfo[];
  updated_at: string;
}

export interface ActionResponse {
  message: string;
  state: SystemState;
  detail: Record<string, unknown>;
}

export interface WSMessage {
  type: WSMessageType;
  timestamp: string;
  payload: unknown;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
