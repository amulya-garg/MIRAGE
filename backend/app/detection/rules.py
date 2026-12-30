"""Transparent scoring rules aligned with PRD FR-03."""

from dataclasses import dataclass
from typing import Dict


@dataclass(frozen=True)
class DetectionRule:
    """Single explainable scoring rule for simulated network behaviour."""

    rule_id: str
    label: str
    points: int
    description: str


DETECTION_RULES: Dict[str, DetectionRule] = {
    "host_sweep": DetectionRule(
        rule_id="host_sweep",
        label="Rapid multi-host probing",
        points=25,
        description="Device probed multiple virtual hosts in a short window.",
    ),
    "port_scan": DetectionRule(
        rule_id="port_scan",
        label="Multi-port probe on single host",
        points=20,
        description="Device probed numerous virtual ports on a single target host.",
    ),
    "failed_auth": DetectionRule(
        rule_id="failed_auth",
        label="Repeated failed authentication",
        points=15,
        description="Device generated repeated simulated login failures.",
    ),
    "fileshare_spread": DetectionRule(
        rule_id="fileshare_spread",
        label="Cross-host file-share access",
        points=25,
        description="Device accessed file-share services rapidly across multiple virtual hosts.",
    ),
    "sensitive_db_access": DetectionRule(
        rule_id="sensitive_db_access",
        label="Sensitive database access attempt",
        points=15,
        description="Device attempted access to a sensitive internal database service.",
    ),
    "record_enumeration": DetectionRule(
        rule_id="record_enumeration",
        label="Bulk record enumeration",
        points=10,
        description="Device requested broad table enumeration on a database service.",
    ),
    "normal_activity": DetectionRule(
        rule_id="normal_activity",
        label="Expected service access",
        points=0,
        description="Routine simulated request matching normal user baseline.",
    ),
}
