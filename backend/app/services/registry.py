"""Registry that tracks simulated REAL and DECOY services and dispatches requests."""

from typing import Dict, List, Optional, Tuple

from app.core.models import EnvironmentType, Service, ServiceKind, ServiceResponse, utc_now_iso
from app.core.seed import build_seed_services
from app.services.decoy_services import handle_decoy_service
from app.services.real_services import handle_real_service


class ServiceRegistry:
    """Manages simulated service inventory, health status, and interaction counts."""

    def __init__(self) -> None:
        self._services: Dict[str, Service] = {}
        self.reset()

    def reset(self) -> None:
        """Restore all simulated services to initial counts and statuses."""
        self._services = {svc.id: svc for svc in build_seed_services()}

    def list_services(self) -> List[Service]:
        """Return defensive copies of all simulated services."""
        return [svc.model_copy(deep=True) for svc in self._services.values()]

    def get_by_env_and_kind(
        self,
        environment: EnvironmentType,
        kind: ServiceKind,
    ) -> Service:
        """Find the service matching an environment ('real'/'decoy') and kind."""
        for svc in self._services.values():
            if svc.environment == environment and svc.kind == kind:
                return svc.model_copy(deep=True)
        raise KeyError("No service found for environment={0}, kind={1}".format(environment, kind))

    def activate_decoy(self, kind: ServiceKind) -> Service:
        """Mark a decoy service as actively engaged."""
        for svc in self._services.values():
            if svc.environment == "decoy" and svc.kind == kind:
                svc.status = "active_decoy"
                return svc.model_copy(deep=True)
        raise KeyError("No decoy service found for kind={0}".format(kind))

    def reset_decoys_to_standby(self) -> None:
        """Return all decoy services to standby when no device is routed to them."""
        for svc in self._services.values():
            if svc.environment == "decoy":
                svc.status = "standby"

    def invoke(
        self,
        service_id: str,
        action: str,
        credentials_label: Optional[str] = None,
    ) -> Tuple[Service, ServiceResponse]:
        """Execute a synthetic request against the exact target service id."""
        if service_id not in self._services:
            raise KeyError("Unknown service id: {0}".format(service_id))

        service = self._services[service_id]
        now = utc_now_iso()
        service.interaction_count += 1
        service.last_accessed_at = now
        if service.environment == "decoy":
            service.status = "active_decoy"

        if service.environment == "real":
            response = handle_real_service(service, action, credentials_label)
        else:
            response = handle_decoy_service(service, action, credentials_label)

        return service.model_copy(deep=True), response
