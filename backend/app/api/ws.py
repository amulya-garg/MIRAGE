"""WebSocket endpoint streaming live events, scores, routes, intent, and metrics."""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.models import WSMessage
from app.simulation.orchestrator import SimulationOrchestrator

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/events")
async def websocket_events(websocket: WebSocket) -> None:
    """Stream real-time MIRAGE state snapshots and simulation events."""
    orchestrator: SimulationOrchestrator = websocket.app.state.orchestrator
    await orchestrator.ws_manager.connect(websocket)

    try:
        # Send immediate initial state snapshot on connection.
        snapshot = orchestrator.get_state()
        await orchestrator.ws_manager.send_personal(
            websocket,
            WSMessage(type="snapshot", payload=snapshot.model_dump()),
        )
        # Keep the connection open; respond cleanly to simple ping text messages.
        while True:
            incoming = await websocket.receive_text()
            if incoming.strip().lower() == "ping":
                await websocket.send_json(
                    WSMessage(type="demo_status", payload=orchestrator.get_state().demo.model_dump()).model_dump()
                )
    except WebSocketDisconnect:
        orchestrator.ws_manager.disconnect(websocket)
    except Exception:
        orchestrator.ws_manager.disconnect(websocket)
