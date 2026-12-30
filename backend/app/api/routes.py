"""REST API routes matching PRD §8."""

from typing import Optional
from fastapi import APIRouter, HTTPException, Request

from app.core.models import (
    ActionResponse,
    DemoStartRequest,
    DeviceSessionRequest,
    NormalRequestBody,
    SystemState,
    ThresholdUpdateRequest,
)
from app.simulation.orchestrator import SimulationOrchestrator

router = APIRouter(prefix="/api", tags=["mirage"])


def _get_orchestrator(request: Request) -> SimulationOrchestrator:
    return request.app.state.orchestrator


@router.get("/state", response_model=SystemState)
async def get_state(request: Request) -> SystemState:
    """Return full virtual network topology, devices, scores, routes, intent, and metrics."""
    return _get_orchestrator(request).get_state()


@router.get("/rules")
async def get_detection_rules(request: Request) -> dict:
    """Expose transparent detection rules and weights for explainability."""
    orchestrator = _get_orchestrator(request)
    rules = orchestrator.detection_engine.list_rules()
    return {
        "threshold": orchestrator.detection_engine.threshold,
        "rules": [
            {
                "rule_id": r.rule_id,
                "label": r.label,
                "points": r.points,
                "description": r.description,
            }
            for r in rules.values()
        ],
    }


@router.post("/demo/start", response_model=ActionResponse)
async def start_demo(
    request: Request,
    body: Optional[DemoStartRequest] = None,
) -> ActionResponse:
    """Start a predefined safe simulation scenario."""
    orchestrator = _get_orchestrator(request)
    payload = body or DemoStartRequest()
    try:
        demo_state = await orchestrator.start_demo(
            scenario_id=payload.scenario_id,
            interval_seconds=payload.interval_seconds,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return ActionResponse(
        message="Started scenario '{0}'.".format(demo_state.scenario_name),
        state=orchestrator.get_state(),
        detail={"demo": demo_state.model_dump()},
    )


@router.post("/demo/pause", response_model=ActionResponse)
async def pause_demo(request: Request) -> ActionResponse:
    """Pause the running simulation scenario."""
    orchestrator = _get_orchestrator(request)
    demo_state = await orchestrator.pause_demo()
    return ActionResponse(
        message="Simulation status: {0}.".format(demo_state.status),
        state=orchestrator.get_state(),
        detail={"demo": demo_state.model_dump()},
    )


@router.post("/demo/resume", response_model=ActionResponse)
async def resume_demo(request: Request) -> ActionResponse:
    """Resume a paused simulation scenario."""
    orchestrator = _get_orchestrator(request)
    demo_state = await orchestrator.resume_demo()
    return ActionResponse(
        message="Simulation status: {0}.".format(demo_state.status),
        state=orchestrator.get_state(),
        detail={"demo": demo_state.model_dump()},
    )


@router.post("/demo/reset", response_model=ActionResponse)
async def reset_demo(request: Request) -> ActionResponse:
    """Reset all devices, services, events, intent, and metrics to initial state."""
    orchestrator = _get_orchestrator(request)
    state = await orchestrator.reset()
    return ActionResponse(
        message="Simulation reset to initial state.",
        state=state,
    )


@router.post("/devices/{device_id}/release", response_model=ActionResponse)
async def release_device(device_id: str, request: Request) -> ActionResponse:
    """Release a flagged simulated device back to REAL routing for new sessions."""
    orchestrator = _get_orchestrator(request)
    try:
        device = await orchestrator.release_device(device_id)
    except KeyError:
        raise HTTPException(
            status_code=404,
            detail="Device '{0}' not found.".format(device_id),
        )
    return ActionResponse(
        message="Released '{0}' back to REAL routing for new sessions.".format(device.name),
        state=orchestrator.get_state(),
        detail={"device": device.model_dump()},
    )


@router.post("/devices/{device_id}/session", response_model=ActionResponse)
async def simulate_device_session(
    device_id: str,
    body: DeviceSessionRequest,
    request: Request,
) -> ActionResponse:
    """Trigger a new simulated session from a specific device via the routing controller."""
    orchestrator = _get_orchestrator(request)
    try:
        decision, response = await orchestrator.execute_device_session(
            device_id=device_id,
            service_kind=body.service_kind,
            action=body.action,
            credentials_label=body.credentials_label,
        )
    except KeyError:
        raise HTTPException(
            status_code=404,
            detail="Device '{0}' not found.".format(device_id),
        )
    return ActionResponse(
        message="Session routed to {0} ({1}).".format(
            decision.target_service_name, decision.route_mode.upper()
        ),
        state=orchestrator.get_state(),
        detail={
            "route_decision": decision.model_dump(),
            "service_response": response.model_dump(),
        },
    )


@router.post("/settings/threshold", response_model=ActionResponse)
async def update_threshold(
    body: ThresholdUpdateRequest,
    request: Request,
) -> ActionResponse:
    """Update the configurable suspicion threshold (1-100)."""
    orchestrator = _get_orchestrator(request)
    try:
        new_threshold = await orchestrator.update_threshold(body.threshold)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return ActionResponse(
        message="Suspicion threshold updated to {0}.".format(new_threshold),
        state=orchestrator.get_state(),
        detail={"threshold": new_threshold},
    )


@router.post("/simulate/normal-request", response_model=ActionResponse)
async def simulate_normal_request(
    request: Request,
    body: Optional[NormalRequestBody] = None,
) -> ActionResponse:
    """Generate a legitimate employee request and route it via the backend router."""
    orchestrator = _get_orchestrator(request)
    payload = body or NormalRequestBody()
    try:
        decision, response = await orchestrator.simulate_normal_request(
            device_id=payload.device_id,
            service_kind=payload.service_kind,
        )
    except KeyError:
        raise HTTPException(
            status_code=404,
            detail="Device '{0}' not found.".format(payload.device_id),
        )
    return ActionResponse(
        message="Normal request served by {0} ({1}).".format(
            decision.target_service_name, decision.route_mode.upper()
        ),
        state=orchestrator.get_state(),
        detail={
            "route_decision": decision.model_dump(),
            "service_response": response.model_dump(),
        },
    )
