"""Metrics calculator derived strictly from real simulation events and devices."""

from datetime import datetime
from typing import Dict, List, Optional, Set

from app.core.models import Device, Event, MetricsSnapshot


def _parse_iso(ts: Optional[str]) -> Optional[datetime]:
    if not ts:
        return None
    try:
        # Python 3.9 fromisoformat doesn't accept trailing 'Z' directly.
        normalized = ts[:-1] + "+00:00" if ts.endswith("Z") else ts
        return datetime.fromisoformat(normalized)
    except ValueError:
        return None


class MetricsCalculator:
    """Computes measurable KPIs without hardcoded demo numbers."""

    def calculate(
        self,
        devices: List[Device],
        events: List[Event],
    ) -> MetricsSnapshot:
        """Aggregate metrics from the current device and event state."""
        device_map: Dict[str, Device] = {d.id: d for d in devices}

        suspicious_event_count = 0
        decoy_interaction_count = 0
        real_interaction_count = 0
        normal_event_seen = False
        flagged_normal_devices: Set[str] = set()

        # Track when each device was first redirected to DECOY.
        redirected_times: Dict[str, datetime] = {}
        first_suspicious_times: Dict[str, datetime] = {}

        for device in devices:
            first_dt = _parse_iso(device.first_suspicious_at)
            redir_dt = _parse_iso(device.redirected_at)
            if first_dt is not None:
                first_suspicious_times[device.id] = first_dt
            if redir_dt is not None:
                redirected_times[device.id] = redir_dt
            if device.role == "normal" and (
                device.status == "flagged"
                or device.redirected_at is not None
                or device.suspicion_score > 0
            ):
                flagged_normal_devices.add(device.id)

        # Time from first suspicious event to first redirect.
        time_to_redirect: Optional[float] = None
        for dev_id, redir_dt in redirected_times.items():
            first_dt = first_suspicious_times.get(dev_id)
            if first_dt is not None and redir_dt >= first_dt:
                elapsed = round((redir_dt - first_dt).total_seconds(), 2)
                if time_to_redirect is None or elapsed < time_to_redirect:
                    time_to_redirect = elapsed

        # Count events & post-detection session routing accuracy.
        post_detection_sessions = 0
        post_detection_decoy_sessions = 0
        seen_post_detection_devices: Set[str] = set()
        # Keep track of active post-detection windows from routing/service events.
        for event in events:
            if event.score_delta > 0:
                suspicious_event_count += 1

            dev = device_map.get(event.device_id) if event.device_id else None
            if dev is not None and dev.role == "normal":
                if event.category in ("network", "service", "routing"):
                    normal_event_seen = True
                if event.score_delta > 0 or event.event_type == "route_switched_decoy":
                    flagged_normal_devices.add(dev.id)

            if event.event_type == "route_switched_decoy" and event.device_id:
                seen_post_detection_devices.add(event.device_id)
                continue

            if event.event_type == "analyst_release" and event.device_id:
                seen_post_detection_devices.discard(event.device_id)
                continue

            if event.category == "service":
                if event.route_mode == "decoy":
                    decoy_interaction_count += 1
                elif event.route_mode == "real":
                    real_interaction_count += 1

                if event.device_id and event.device_id in seen_post_detection_devices:
                    post_detection_sessions += 1
                    if event.route_mode == "decoy":
                        post_detection_decoy_sessions += 1

        post_detection_decoy_pct: Optional[float] = None
        if post_detection_sessions > 0:
            post_detection_decoy_pct = round(
                (post_detection_decoy_sessions / float(post_detection_sessions)) * 100.0,
                1,
            )

        normal_false_positive_count: Optional[int] = None
        if normal_event_seen or flagged_normal_devices:
            normal_false_positive_count = len(flagged_normal_devices)

        return MetricsSnapshot(
            time_to_redirect_seconds=time_to_redirect,
            post_detection_decoy_pct=post_detection_decoy_pct,
            suspicious_event_count=suspicious_event_count,
            decoy_interaction_count=decoy_interaction_count,
            real_interaction_count=real_interaction_count,
            post_detection_session_count=post_detection_sessions,
            post_detection_decoy_sessions=post_detection_decoy_sessions,
            normal_false_positive_count=normal_false_positive_count,
            total_events=len(events),
        )
