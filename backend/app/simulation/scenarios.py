"""Deterministic, safe, synthetic demo scenarios aligned with PRD §11."""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional

from app.core.models import ScenarioId, ScenarioInfo, ServiceKind


@dataclass(frozen=True)
class ScenarioStep:
    """Single scripted action executed by the SimulationOrchestrator."""

    step_kind: str  # "normal_request" | "suspicious_event" | "device_session"
    device_id: str
    event_type: str
    description: str
    service_kind: Optional[ServiceKind] = None
    action: str = "query_records"
    intent_evidence: Optional[str] = None
    credentials_label: Optional[str] = None
    evidence: Dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True)
class ScenarioDefinition:
    """Named simulation scenario consisting of ordered steps."""

    id: ScenarioId
    name: str
    description: str
    steps: List[ScenarioStep]


SCENARIOS: Dict[ScenarioId, ScenarioDefinition] = {
    "recon_db": ScenarioDefinition(
        id="recon_db",
        name="Reconnaissance → Database Access",
        description=(
            "Baseline normal user request, followed by synthetic multi-host probing, "
            "port scanning, failed logins, threshold-triggered DECOY switch, decoy DB "
            "interaction, and a final check proving normal users still reach REAL services."
        ),
        steps=[
            ScenarioStep(
                step_kind="normal_request",
                device_id="dev-emp-1",
                event_type="normal_activity",
                service_kind="database",
                action="query_records",
                description="Employee Workstation A queries Operations DB (baseline real traffic).",
                evidence={"protocol": "synthetic-sql", "target": "db-ops.internal.demo"},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="host_sweep",
                intent_evidence="host_sweep",
                description="Lab Test Client rapidly probed 6 virtual hosts across subnet 10.10.0.0/24.",
                evidence={"hosts_probed": 6, "window_seconds": 4, "subnet": "10.10.0.0/24"},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="port_scan",
                intent_evidence="port_scan",
                description="Lab Test Client scanned 18 virtual service ports on db-ops.internal.demo.",
                evidence={"target_host": "db-ops.internal.demo", "ports_probed": 18, "sample_ports": [22, 443, 445, 5432]},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="failed_auth",
                intent_evidence="failed_auth",
                credentials_label="demo_probe_account",
                description="Lab Test Client triggered 5 repeated simulated login failures on the portal.",
                evidence={"failed_attempts": 5, "auth_type": "simulated_only", "target": "portal.internal.demo"},
            ),
            ScenarioStep(
                step_kind="device_session",
                device_id="dev-test-1",
                event_type="web_session",
                service_kind="web",
                action="login_attempt",
                credentials_label="demo_admin_guess",
                description="Lab Test Client opens a new web portal session after threshold redirect.",
                evidence={"session_type": "new_session", "requested_service": "web"},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="sensitive_db_access",
                intent_evidence="sensitive_db_access",
                service_kind="database",
                action="query_records",
                description="Lab Test Client opens a new database session targeting sensitive records.",
                evidence={"requested_service": "database", "query_pattern": "SELECT * FROM demo_vault"},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="record_enumeration",
                intent_evidence="decoy_db_query",
                service_kind="database",
                action="enumerate_tables",
                description="Lab Test Client attempts bulk table enumeration; decoy DB serves canary records.",
                evidence={"tables_requested": 12, "watermark_engaged": True},
            ),
            ScenarioStep(
                step_kind="normal_request",
                device_id="dev-emp-1",
                event_type="normal_activity",
                service_kind="database",
                action="query_records",
                description="Employee Workstation A queries Operations DB again (must remain on REAL DB).",
                evidence={"verification": "legitimate_user_isolation"},
            ),
        ],
    ),
    "ransomware_spread": ScenarioDefinition(
        id="ransomware_spread",
        name="Ransomware-like File-Share Spread",
        description=(
            "Optional scenario demonstrating cross-host file-share probing and simulated "
            "rapid file activity shifting intent toward ransomware spread while routing "
            "new sessions to the decoy file share."
        ),
        steps=[
            ScenarioStep(
                step_kind="normal_request",
                device_id="dev-emp-2",
                event_type="normal_activity",
                service_kind="fileshare",
                action="list_files",
                description="Employee Workstation B lists Team File Share (baseline real traffic).",
                evidence={"protocol": "synthetic-smb", "target": "files.internal.demo"},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="host_sweep",
                intent_evidence="host_sweep",
                description="Lab Test Client sweeps virtual hosts searching for exposed file shares.",
                evidence={"hosts_probed": 5, "ports_checked": [445, 139]},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="fileshare_spread",
                intent_evidence="fileshare_spread",
                service_kind="fileshare",
                action="traverse_shares",
                description="Lab Test Client accesses file-share endpoints rapidly across multiple virtual hosts.",
                evidence={"shares_touched": 4, "window_seconds": 3},
            ),
            ScenarioStep(
                step_kind="suspicious_event",
                device_id="dev-test-1",
                event_type="fileshare_spread",
                intent_evidence="rapid_file_write",
                service_kind="fileshare",
                action="simulated_bulk_rename",
                description="Lab Test Client triggers simulated bulk file write/rename patterns on share.",
                evidence={"files_targeted": 48, "simulation_only": True},
            ),
            ScenarioStep(
                step_kind="device_session",
                device_id="dev-test-1",
                event_type="web_session",
                service_kind="web",
                action="browse_admin",
                description="Lab Test Client opens a new web session; routed to DECOY web portal.",
                evidence={"requested_service": "web"},
            ),
            ScenarioStep(
                step_kind="normal_request",
                device_id="dev-emp-2",
                event_type="normal_activity",
                service_kind="fileshare",
                action="list_files",
                description="Employee Workstation B accesses Team File Share again (must remain on REAL share).",
                evidence={"verification": "legitimate_user_isolation"},
            ),
        ],
    ),
}


def list_scenario_info() -> List[ScenarioInfo]:
    """Return UI-friendly metadata for all available demo scenarios."""
    return [
        ScenarioInfo(
            id=scenario.id,
            name=scenario.name,
            description=scenario.description,
            total_steps=len(scenario.steps),
        )
        for scenario in SCENARIOS.values()
    ]
