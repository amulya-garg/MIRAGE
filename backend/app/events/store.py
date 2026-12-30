"""In-memory ordered event store (replaceable by SQLite in a future phase)."""

from typing import Any, Dict, List, Optional
import uuid

from app.core.config import MAX_STORED_EVENTS
from app.core.models import (
    Event,
    EventCategory,
    EventSeverity,
    RouteMode,
    utc_now_iso,
)


class EventStore:
    """Stores immutable simulation events in chronological order."""

    def __init__(self, max_events: int = MAX_STORED_EVENTS) -> None:
        self._max_events = max_events
        self._events: List[Event] = []
        self._sequence: int = 0

    def reset(self) -> None:
        """Clear all stored events and reset the sequence counter."""
        self._events = []
        self._sequence = 0

    def add(
        self,
        event_type: str,
        description: str,
        category: EventCategory = "network",
        severity: EventSeverity = "info",
        device_id: Optional[str] = None,
        device_name: Optional[str] = None,
        score_delta: int = 0,
        score_after: Optional[int] = None,
        destination_service: Optional[str] = None,
        route_mode: Optional[RouteMode] = None,
        session_id: Optional[str] = None,
        evidence: Optional[Dict[str, Any]] = None,
        service_response_preview: Optional[Dict[str, Any]] = None,
        timestamp: Optional[str] = None,
    ) -> Event:
        """Append and return a new structured Event."""
        self._sequence += 1
        event = Event(
            id="evt-{0}".format(uuid.uuid4().hex[:10]),
            sequence=self._sequence,
            timestamp=timestamp or utc_now_iso(),
            device_id=device_id,
            device_name=device_name,
            event_type=event_type,
            category=category,
            severity=severity,
            description=description,
            score_delta=score_delta,
            score_after=score_after,
            destination_service=destination_service,
            route_mode=route_mode,
            session_id=session_id,
            evidence=evidence or {},
            service_response_preview=service_response_preview,
        )
        self._events.append(event)
        if len(self._events) > self._max_events:
            self._events = self._events[-self._max_events :]
        return event.model_copy(deep=True)

    def list_events(self) -> List[Event]:
        """Return defensive copies of all stored events."""
        return [event.model_copy(deep=True) for event in self._events]

    def count(self) -> int:
        """Return total number of currently stored events."""
        return len(self._events)
