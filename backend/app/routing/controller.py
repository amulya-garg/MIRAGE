"""Central dynamic routing controller for MIRAGE's self-contained simulation.

Important boundary:
- This controller never touches real OS routes, DNS, sockets, or external hosts.
- It deterministically maps new simulated sessions to either the REAL or DECOY
  service registry entry based strictly on backend device state and threshold.
- Existing sessions are not migrated; only new sessions switch route mode.
"""

from typing import Optional
import uuid

from app.core.models import Device, RouteDecision, RouteMode, ServiceKind, utc_now_iso
from app.services.registry import ServiceRegistry


class RoutingController:
    """Decides REAL vs DECOY service targets for new simulated sessions."""

    def decide_route(
        self,
        device: Device,
        service_kind: ServiceKind,
        service_registry: ServiceRegistry,
        threshold: int,
        timestamp: Optional[str] = None,
    ) -> RouteDecision:
        """Determine the exact target service (REAL or DECOY) for a new session."""
        now = timestamp or utc_now_iso()
        session_id = "sess-{0}".format(uuid.uuid4().hex[:8])

        route_mode: RouteMode
        switched_due_to_threshold = False
        reason: str

        if device.status == "released":
            route_mode = "real"
            reason = (
                "Device '{0}' was released by an analyst; routing new session to REAL {1}."
            ).format(device.name, service_kind)
        elif device.route_mode == "decoy":
            route_mode = "decoy"
            switched_due_to_threshold = False
            reason = (
                "Device '{0}' is in active DECOY route mode; routing new session to DECOY {1}."
            ).format(device.name, service_kind)
        elif device.suspicion_score >= threshold:
            route_mode = "decoy"
            switched_due_to_threshold = True
            reason = (
                "Device '{0}' score ({1}) meets/exceeds threshold ({2}); switching new session to DECOY {3}."
            ).format(device.name, device.suspicion_score, threshold, service_kind)
        else:
            route_mode = "real"
            reason = (
                "Device '{0}' score ({1}) is below threshold ({2}); routing new session to REAL {3}."
            ).format(device.name, device.suspicion_score, threshold, service_kind)

        target_service = service_registry.get_by_env_and_kind(
            environment=route_mode,
            kind=service_kind,
        )

        return RouteDecision(
            session_id=session_id,
            device_id=device.id,
            service_kind=service_kind,
            target_service_id=target_service.id,
            target_service_name=target_service.name,
            route_mode=route_mode,
            reason=reason,
            switched_due_to_threshold=switched_due_to_threshold,
            timestamp=now,
        )

    def should_redirect_on_threshold(
        self,
        device: Device,
        threshold: int,
    ) -> bool:
        """Return True if a device should switch to DECOY routing now."""
        if device.status == "released":
            return False
        return device.suspicion_score >= threshold and device.route_mode != "decoy"
