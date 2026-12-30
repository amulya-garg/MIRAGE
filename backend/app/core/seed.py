"""Synthetic initial topology seed for MIRAGE's self-contained simulation.

All IP addresses, hostnames, users, and records are strictly fictional.
"""

from typing import List

from app.core.models import Device, Service


def build_seed_devices() -> List[Device]:
    """Create initial simulated client devices."""
    return [
        Device(
            id="dev-emp-1",
            name="Employee Workstation A",
            ip_address="10.10.0.11",
            role="normal",
            status="normal",
            suspicion_score=0,
            route_mode="real",
        ),
        Device(
            id="dev-emp-2",
            name="Employee Workstation B",
            ip_address="10.10.0.12",
            role="normal",
            status="normal",
            suspicion_score=0,
            route_mode="real",
        ),
        Device(
            id="dev-test-1",
            name="Lab Test Client",
            ip_address="10.10.0.99",
            role="suspicious_test",
            status="normal",
            suspicion_score=0,
            route_mode="real",
        ),
    ]


def build_seed_services() -> List[Service]:
    """Create initial simulated REAL and DECOY services."""
    return [
        # REAL simulated services
        Service(
            id="svc-real-web",
            name="Corp Portal (Real)",
            kind="web",
            environment="real",
            status="online",
            host="portal.internal.demo",
            port=443,
            description="Synthetic internal web portal for legitimate employees.",
        ),
        Service(
            id="svc-real-db",
            name="Operations DB (Real)",
            kind="database",
            environment="real",
            status="online",
            host="db-ops.internal.demo",
            port=5432,
            description="Synthetic operations database holding fictional employee records.",
        ),
        Service(
            id="svc-real-share",
            name="Team File Share (Real)",
            kind="fileshare",
            environment="real",
            status="online",
            host="files.internal.demo",
            port=445,
            description="Synthetic internal file share for legitimate document access.",
        ),
        # DECOY simulated services
        Service(
            id="svc-decoy-web",
            name="Portal Mirror (Decoy)",
            kind="web",
            environment="decoy",
            status="standby",
            host="portal-decoy.mirage.demo",
            port=8443,
            description="High-interaction decoy portal presenting fictional admin pages.",
        ),
        Service(
            id="svc-decoy-db",
            name="Vault DB (Decoy)",
            kind="database",
            environment="decoy",
            status="standby",
            host="db-decoy.mirage.demo",
            port=15432,
            description="Decoy database returning watermarked synthetic records.",
        ),
        Service(
            id="svc-decoy-share",
            name="Archive Share (Decoy)",
            kind="fileshare",
            environment="decoy",
            status="standby",
            host="files-decoy.mirage.demo",
            port=1445,
            description="Decoy file share designed to observe ransomware-like access patterns.",
        ),
    ]
