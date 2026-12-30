"""Async WebSocket connection manager for live dashboard updates."""

from typing import List
from fastapi import WebSocket

from app.core.models import WSMessage


class WebSocketManager:
    """Tracks connected WebSocket clients and broadcasts JSON envelopes."""

    def __init__(self) -> None:
        self._connections: List[WebSocket] = []

    @property
    def connection_count(self) -> int:
        """Number of currently connected WebSocket subscribers."""
        return len(self._connections)

    async def connect(self, websocket: WebSocket) -> None:
        """Accept and register a WebSocket client."""
        await websocket.accept()
        self._connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        """Remove a disconnected WebSocket client safely."""
        if websocket in self._connections:
            self._connections.remove(websocket)

    async def send_personal(self, websocket: WebSocket, message: WSMessage) -> None:
        """Send a typed envelope to one client."""
        await websocket.send_json(message.model_dump())

    async def broadcast(self, message: WSMessage) -> None:
        """Broadcast a typed envelope to all connected clients."""
        if not self._connections:
            return
        payload = message.model_dump()
        stale: List[WebSocket] = []
        for connection in list(self._connections):
            try:
                await connection.send_json(payload)
            except Exception:
                stale.append(connection)
        for connection in stale:
            self.disconnect(connection)
