"""Device registry managing virtual clients, scores, statuses, and routes."""

from typing import Dict, List, Optional

from app.core.models import Device, DeviceStatus, RouteMode, ScoreReason, utc_now_iso
from app.core.seed import build_seed_devices


class DeviceManager:
    """In-memory manager for all simulated client devices."""

    def __init__(self) -> None:
        self._devices: Dict[str, Device] = {}
        self.reset()

    def reset(self) -> None:
        """Restore all simulated devices to a clean initial state."""
        self._devices = {device.id: device for device in build_seed_devices()}

    def list_devices(self) -> List[Device]:
        """Return defensive copies of all devices in deterministic order."""
        return [device.model_copy(deep=True) for device in self._devices.values()]

    def get_device(self, device_id: str) -> Device:
        """Fetch a device copy by id, raising KeyError if unknown."""
        if device_id not in self._devices:
            raise KeyError("Unknown device id: {0}".format(device_id))
        return self._devices[device_id].model_copy(deep=True)

    def exists(self, device_id: str) -> bool:
        """Return True if the device id is registered."""
        return device_id in self._devices

    def touch(self, device_id: str, timestamp: Optional[str] = None) -> Device:
        """Update the last_seen_at timestamp for a device."""
        device = self._require_mutable(device_id)
        device.last_seen_at = timestamp or utc_now_iso()
        return device.model_copy(deep=True)

    def apply_score_update(
        self,
        device_id: str,
        new_score: int,
        reason: Optional[ScoreReason],
        threshold: int,
        timestamp: Optional[str] = None,
    ) -> Device:
        """Persist a score update and derive non-destructive status transitions.

        Devices are labelled 'watching' or 'flagged' — never 'malicious'.
        """
        device = self._require_mutable(device_id)
        now = timestamp or utc_now_iso()
        clamped = max(0, min(100, int(new_score)))
        device.suspicion_score = clamped
        device.last_seen_at = now

        if reason is not None and reason.points > 0:
            device.score_reasons.append(reason)
            if device.first_suspicious_at is None:
                device.first_suspicious_at = now

        if clamped >= threshold:
            device.status = "flagged"
        elif clamped > 0:
            if device.status != "released":
                device.status = "watching"
        else:
            if device.status != "released":
                device.status = "normal"

        return device.model_copy(deep=True)

    def set_route_mode(
        self,
        device_id: str,
        route_mode: RouteMode,
        status: Optional[DeviceStatus] = None,
        timestamp: Optional[str] = None,
        mark_redirected: bool = False,
    ) -> Device:
        """Update a device's active routing mode for new sessions."""
        device = self._require_mutable(device_id)
        now = timestamp or utc_now_iso()
        device.route_mode = route_mode
        device.last_seen_at = now

        if status is not None:
            device.status = status
        if mark_redirected and device.redirected_at is None:
            device.redirected_at = now

        return device.model_copy(deep=True)

    def release_device(
        self,
        device_id: str,
        timestamp: Optional[str] = None,
    ) -> Device:
        """Analyst release: return device to REAL routing and mark as released."""
        device = self._require_mutable(device_id)
        now = timestamp or utc_now_iso()
        device.route_mode = "real"
        device.status = "released"
        device.released_at = now
        device.last_seen_at = now
        return device.model_copy(deep=True)

    def reevaluate_for_threshold(
        self,
        threshold: int,
        timestamp: Optional[str] = None,
    ) -> List[Device]:
        """Recompute statuses for devices when the suspicion threshold changes.

        Does not re-flag a device that was explicitly released by an analyst.
        """
        updated: List[Device] = []
        now = timestamp or utc_now_iso()
        for device in self._devices.values():
            if device.status == "released":
                continue
            previous_status = device.status
            if device.suspicion_score >= threshold:
                device.status = "flagged"
            elif device.suspicion_score > 0:
                device.status = "watching"
            else:
                device.status = "normal"
            if device.status != previous_status:
                device.last_seen_at = now
                updated.append(device.model_copy(deep=True))
        return updated

    def _require_mutable(self, device_id: str) -> Device:
        if device_id not in self._devices:
            raise KeyError("Unknown device id: {0}".format(device_id))
        return self._devices[device_id]
