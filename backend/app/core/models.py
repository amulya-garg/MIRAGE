"""Typed domain and API schemas for MIRAGE (Python 3.9+ compatible)."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


DeviceRole = Literal["normal", "suspicious_test"]
DeviceStatus = Literal["normal", "watching", "flagged", "released"]
RouteMode = Literal["real", "decoy"]
ServiceKind = Literal["web", "database", "fileshare"]
EnvironmentType = Literal["real", "decoy"]
ServiceStatus = Literal["online", "active_decoy", "standby"]
IntentLabel = Literal["reconnaissance", "data_theft", "ransomware_spread"]
DemoStatus = Literal["idle", "running", "paused", "completed"]
ScenarioId = Literal["recon_db", "ransomware_spread"]
EventCategory = Literal[
    "network",
    "detection",
    "routing",
    "service",
    "analyst",
    "intent",
    "system",
]
EventSeverity = Literal["info", "low", "medium", "high"]
WSMessageType = Literal["snapshot", "event", "demo_status", "error"]


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp string."""
    return datetime.now(timezone.utc).isoformat()


class ScoreReason(BaseModel):
    """Explainable entry describing why a device's suspicion score changed."""

    rule_id: str
    label: str
    points: int
    timestamp: str = Field(default_factory=utc_now_iso)


class Device(BaseModel):
    """Simulated client device inside the isolated virtual network."""

    id: str
    name: str
    ip_address: str
    role: DeviceRole
    status: DeviceStatus = "normal"
    suspicion_score: int = Field(default=0, ge=0, le=100)
    route_mode: RouteMode = "real"
    first_suspicious_at: Optional[str] = None
    redirected_at: Optional[str] = None
    released_at: Optional[str] = None
    last_seen_at: Optional[str] = None
    score_reasons: List[ScoreReason] = Field(default_factory=list)


class Service(BaseModel):
    """Simulated real or decoy service inside the isolated virtual network."""

    id: str
    name: str
    kind: ServiceKind
    environment: EnvironmentType
    status: ServiceStatus = "online"
    host: str
    port: int
    description: str
    interaction_count: int = 0
    last_accessed_at: Optional[str] = None


class ControllerNode(BaseModel):
    """Metadata for the central Mirage controller/detector node."""

    id: str = "mirage-controller"
    name: str = "Mirage Controller & Detector"
    status: str = "active"
    threshold: int = 50


class TopologyLink(BaseModel):
    """Logical edge rendered on the network topology map."""

    id: str
    source: str
    target: str
    route_mode: Optional[RouteMode] = None
    label: str = ""
    active: bool = False


class Event(BaseModel):
    """Immutable audit/simulation event emitted by backend modules."""

    id: str
    sequence: int
    timestamp: str = Field(default_factory=utc_now_iso)
    device_id: Optional[str] = None
    device_name: Optional[str] = None
    event_type: str
    category: EventCategory = "network"
    severity: EventSeverity = "info"
    description: str
    score_delta: int = 0
    score_after: Optional[int] = None
    destination_service: Optional[str] = None
    route_mode: Optional[RouteMode] = None
    session_id: Optional[str] = None
    evidence: Dict[str, Any] = Field(default_factory=dict)
    service_response_preview: Optional[Dict[str, Any]] = None


class IntentEstimate(BaseModel):
    """Normalized Bayesian-inspired prototype intent probabilities (0-100)."""

    reconnaissance_probability: float = 33.33
    data_theft_probability: float = 33.33
    ransomware_probability: float = 33.34
    leading_intent: Optional[IntentLabel] = None
    confidence: float = 0.0
    updated_at: str = Field(default_factory=utc_now_iso)
    is_heuristic: bool = True
    disclaimer: str = ""
    evidence_summary: List[str] = Field(default_factory=list)


class MetricsSnapshot(BaseModel):
    """Live metrics derived strictly from recorded simulation events."""

    time_to_redirect_seconds: Optional[float] = None
    post_detection_decoy_pct: Optional[float] = None
    suspicious_event_count: int = 0
    decoy_interaction_count: int = 0
    real_interaction_count: int = 0
    post_detection_session_count: int = 0
    post_detection_decoy_sessions: int = 0
    normal_false_positive_count: Optional[int] = None
    total_events: int = 0


class ScenarioInfo(BaseModel):
    """Summary metadata for a scripted safe simulation scenario."""

    id: ScenarioId
    name: str
    description: str
    total_steps: int


class DemoState(BaseModel):
    """Execution state of the scripted scenario runner."""

    status: DemoStatus = "idle"
    scenario_id: Optional[ScenarioId] = None
    scenario_name: Optional[str] = None
    current_step: int = 0
    total_steps: int = 0
    interval_seconds: float = 1.6
    started_at: Optional[str] = None
    completed_at: Optional[str] = None


class SystemState(BaseModel):
    """Complete snapshot consumed by REST callers and WebSocket clients."""

    simulation_mode: str
    threshold: int
    controller: ControllerNode
    devices: List[Device]
    services: List[Service]
    topology_links: List[TopologyLink]
    events: List[Event]
    intent: IntentEstimate
    metrics: MetricsSnapshot
    demo: DemoState
    available_scenarios: List[ScenarioInfo]
    updated_at: str = Field(default_factory=utc_now_iso)


class RouteDecision(BaseModel):
    """Deterministic routing outcome produced by the routing controller."""

    session_id: str
    device_id: str
    service_kind: ServiceKind
    target_service_id: str
    target_service_name: str
    route_mode: RouteMode
    reason: str
    switched_due_to_threshold: bool = False
    timestamp: str = Field(default_factory=utc_now_iso)


class ServiceResponse(BaseModel):
    """Synthetic response returned by a real or decoy simulated service."""

    service_id: str
    service_name: str
    environment: EnvironmentType
    kind: ServiceKind
    action: str
    status_code: int = 200
    auth_result: str = "simulated_ok"
    summary: str
    is_decoy: bool
    synthetic_data: Dict[str, Any] = Field(default_factory=dict)
    timestamp: str = Field(default_factory=utc_now_iso)


class DetectionResult(BaseModel):
    """Output returned by the rule-based suspicion detector."""

    rule_id: str
    rule_label: str
    score_delta: int
    previous_score: int
    new_score: int
    threshold: int
    crossed_threshold: bool
    is_suspicious: bool
    reason: str


# --- API Request Models ---


class DemoStartRequest(BaseModel):
    """Optional parameters when starting a predefined simulation scenario."""

    scenario_id: ScenarioId = "recon_db"
    interval_seconds: Optional[float] = Field(default=None, ge=0.0, le=10.0)


class ThresholdUpdateRequest(BaseModel):
    """Request body to update the configurable suspicion threshold."""

    threshold: int = Field(ge=1, le=100)


class NormalRequestBody(BaseModel):
    """Request body to trigger a simulated normal employee request."""

    device_id: str = "dev-emp-1"
    service_kind: ServiceKind = "database"


class DeviceSessionRequest(BaseModel):
    """Request body to simulate a new session from any virtual device."""

    service_kind: ServiceKind = "database"
    action: str = "query_records"
    credentials_label: Optional[str] = None


class ActionResponse(BaseModel):
    """Standard REST response envelope returning updated state details."""

    message: str
    state: SystemState
    detail: Dict[str, Any] = Field(default_factory=dict)


class WSMessage(BaseModel):
    """Envelope sent over WS /ws/events."""

    type: WSMessageType
    timestamp: str = Field(default_factory=utc_now_iso)
    payload: Dict[str, Any] = Field(default_factory=dict)
