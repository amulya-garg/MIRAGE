"""Central SimulationOrchestrator coordinating all MIRAGE backend engines."""

import asyncio
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import (
    DEFAULT_EVENT_INTERVAL_SECONDS,
    DEFAULT_SUSPICION_THRESHOLD,
    SIMULATION_MODE,
)
from app.core.models import (
    ControllerNode,
    DemoState,
    Device,
    Event,
    RouteDecision,
    ScenarioId,
    ServiceKind,
    ServiceResponse,
    SystemState,
    TopologyLink,
    WSMessage,
    utc_now_iso,
)
from app.detection.engine import DetectionEngine
from app.devices.manager import DeviceManager
from app.events.store import EventStore
from app.events.ws_manager import WebSocketManager
from app.intent.estimator import IntentEstimator
from app.metrics.calculator import MetricsCalculator
from app.routing.controller import RoutingController
from app.services.registry import ServiceRegistry
from app.simulation.scenarios import SCENARIOS, ScenarioStep, list_scenario_info


class SimulationOrchestrator:
    """Owns the live simulation state and coordinates every backend engine."""

    def __init__(self, threshold: int = DEFAULT_SUSPICION_THRESHOLD) -> None:
        self.device_manager = DeviceManager()
        self.detection_engine = DetectionEngine(threshold=threshold)
        self.intent_estimator = IntentEstimator()
        self.service_registry = ServiceRegistry()
        self.routing_controller = RoutingController()
        self.event_store = EventStore()
        self.metrics_calculator = MetricsCalculator()
        self.ws_manager = WebSocketManager()

        self._demo_state = DemoState(interval_seconds=DEFAULT_EVENT_INTERVAL_SECONDS)
        self._runner_task: Optional[asyncio.Task] = None
        self._pause_event = asyncio.Event()
        self._pause_event.set()  # set == not paused
        self._lock = asyncio.Lock()

    # ------------------------------------------------------------------
    # State snapshot & topology helpers
    # ------------------------------------------------------------------

    def get_state(self) -> SystemState:
        """Build a consistent, complete snapshot of the virtual network."""
        devices = self.device_manager.list_devices()
        services = self.service_registry.list_services()
        events = self.event_store.list_events()
        intent = self.intent_estimator.get_estimate()
        metrics = self.metrics_calculator.calculate(devices, events)
        links = self._build_topology_links(devices, services)

        return SystemState(
            simulation_mode=SIMULATION_MODE,
            threshold=self.detection_engine.threshold,
            controller=ControllerNode(threshold=self.detection_engine.threshold),
            devices=devices,
            services=services,
            topology_links=links,
            events=events,
            intent=intent,
            metrics=metrics,
            demo=self._demo_state.model_copy(deep=True),
            available_scenarios=list_scenario_info(),
            updated_at=utc_now_iso(),
        )

    def _build_topology_links(
        self,
        devices: List[Device],
        services: List[Any],
    ) -> List[TopologyLink]:
        links: List[TopologyLink] = []
        controller_id = "mirage-controller"
        any_decoy_device = any(d.route_mode == "decoy" for d in devices)

        for device in devices:
            links.append(
                TopologyLink(
                    id="link-{0}-{1}".format(device.id, controller_id),
                    source=device.id,
                    target=controller_id,
                    route_mode=device.route_mode,
                    label=device.route_mode.upper(),
                    active=device.last_seen_at is not None,
                )
            )

        for service in services:
            is_active = service.interaction_count > 0 or (
                service.environment == "decoy" and any_decoy_device
            )
            links.append(
                TopologyLink(
                    id="link-{0}-{1}".format(controller_id, service.id),
                    source=controller_id,
                    target=service.id,
                    route_mode=service.environment,
                    label="DECOY" if service.environment == "decoy" else "REAL",
                    active=is_active,
                )
            )
        return links

    async def _broadcast_snapshot(self) -> None:
        state = self.get_state()
        await self.ws_manager.broadcast(
            WSMessage(type="snapshot", payload=state.model_dump())
        )

    async def _broadcast_event(self, event: Event) -> None:
        await self.ws_manager.broadcast(
            WSMessage(
                type="event",
                payload={
                    "event": event.model_dump(),
                    "metrics": self.metrics_calculator.calculate(
                        self.device_manager.list_devices(),
                        self.event_store.list_events(),
                    ).model_dump(),
                    "intent": self.intent_estimator.get_estimate().model_dump(),
                },
            )
        )

    async def _broadcast_demo_status(self) -> None:
        await self.ws_manager.broadcast(
            WSMessage(type="demo_status", payload=self._demo_state.model_dump())
        )

    async def _emit_event(self, **kwargs: Any) -> Event:
        event = self.event_store.add(**kwargs)
        await self._broadcast_event(event)
        return event

    # ------------------------------------------------------------------
    # Core simulation operations (all callable directly in pytest!)
    # ------------------------------------------------------------------

    async def simulate_normal_request(
        self,
        device_id: str = "dev-emp-1",
        service_kind: ServiceKind = "database",
        description: Optional[str] = None,
        evidence: Optional[Dict[str, Any]] = None,
    ) -> Tuple[RouteDecision, ServiceResponse]:
        """Execute a benign client request routed through the real routing controller."""
        async with self._lock:
            device = self.device_manager.get_device(device_id)
            now = utc_now_iso()
            self.device_manager.touch(device_id, timestamp=now)

            # Evaluate against detector (normal_activity adds +0, keeping score unchanged).
            detection = self.detection_engine.evaluate("normal_activity", device.suspicion_score)
            decision = self.routing_controller.decide_route(
                device=device,
                service_kind=service_kind,
                service_registry=self.service_registry,
                threshold=self.detection_engine.threshold,
                timestamp=now,
            )
            target_service, response = self.service_registry.invoke(
                service_id=decision.target_service_id,
                action="query_records" if service_kind == "database" else "browse",
            )

            event_desc = description or (
                "{0} requested {1} service; routed to {2}."
            ).format(device.name, service_kind, target_service.name)

            event = await self._emit_event(
                event_type="normal_request",
                category="service",
                severity="info",
                device_id=device.id,
                device_name=device.name,
                description=event_desc,
                score_delta=detection.score_delta,
                score_after=detection.new_score,
                destination_service=target_service.id,
                route_mode=decision.route_mode,
                session_id=decision.session_id,
                evidence={
                    **(evidence or {}),
                    "route_reason": decision.reason,
                    "service_environment": target_service.environment,
                },
                service_response_preview=response.model_dump(),
                timestamp=now,
            )
            _ = event
            await self._broadcast_snapshot()
            return decision, response

    async def process_suspicious_event(
        self,
        device_id: str,
        event_type: str,
        description: str,
        intent_evidence: Optional[str] = None,
        service_kind: Optional[ServiceKind] = None,
        action: str = "probe",
        credentials_label: Optional[str] = None,
        evidence: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Run detector -> intent -> dynamic routing -> service responder pipeline."""
        async with self._lock:
            now = utc_now_iso()
            device = self.device_manager.get_device(device_id)
            detection = self.detection_engine.evaluate(
                event_type=event_type,
                current_score=device.suspicion_score,
                detail=description,
            )
            score_reason = self.detection_engine.build_score_reason(detection, timestamp=now)
            device = self.device_manager.apply_score_update(
                device_id=device_id,
                new_score=detection.new_score,
                reason=score_reason,
                threshold=self.detection_engine.threshold,
                timestamp=now,
            )

            # Update Bayesian-inspired intent estimate when relevant evidence exists.
            evidence_key = intent_evidence or event_type
            intent_before = self.intent_estimator.get_estimate()
            intent_after = self.intent_estimator.update(evidence_key, timestamp=now)

            severity = "high" if detection.new_score >= self.detection_engine.threshold else (
                "medium" if detection.score_delta >= 20 else "low"
            )
            await self._emit_event(
                event_type=event_type,
                category="detection",
                severity=severity,
                device_id=device.id,
                device_name=device.name,
                description=description,
                score_delta=detection.score_delta,
                score_after=detection.new_score,
                route_mode=device.route_mode,
                evidence={
                    **(evidence or {}),
                    "rule_id": detection.rule_id,
                    "rule_label": detection.rule_label,
                    "threshold": detection.threshold,
                    "intent_before": intent_before.leading_intent,
                    "intent_after": intent_after.leading_intent,
                },
                timestamp=now,
            )

            route_switched = False
            if self.routing_controller.should_redirect_on_threshold(
                device=device,
                threshold=self.detection_engine.threshold,
            ):
                route_switched = True
                device = self.device_manager.set_route_mode(
                    device_id=device.id,
                    route_mode="decoy",
                    status="flagged",
                    timestamp=now,
                    mark_redirected=True,
                )
                # Mark decoy services as active/ready for redirected sessions.
                for kind in ("web", "database", "fileshare"):
                    self.service_registry.activate_decoy(kind)  # type: ignore[arg-type]

                await self._emit_event(
                    event_type="route_switched_decoy",
                    category="routing",
                    severity="high",
                    device_id=device.id,
                    device_name=device.name,
                    description=(
                        "Suspicion threshold ({0}) reached for {1}. "
                        "New sessions are now routed to DECOY services."
                    ).format(self.detection_engine.threshold, device.name),
                    score_delta=0,
                    score_after=device.suspicion_score,
                    route_mode="decoy",
                    evidence={
                        "threshold": self.detection_engine.threshold,
                        "previous_route": "real",
                        "new_route": "decoy",
                        "session_policy": "new_sessions_only",
                    },
                    timestamp=now,
                )

            decision: Optional[RouteDecision] = None
            service_response: Optional[ServiceResponse] = None
            if service_kind is not None:
                decision, service_response = await self._execute_routed_session(
                    device=device,
                    service_kind=service_kind,
                    action=action,
                    credentials_label=credentials_label,
                    evidence=evidence,
                    timestamp=now,
                )

            await self._broadcast_snapshot()
            return {
                "detection": detection,
                "device": self.device_manager.get_device(device_id),
                "intent": intent_after,
                "route_switched": route_switched,
                "route_decision": decision,
                "service_response": service_response,
            }

    async def execute_device_session(
        self,
        device_id: str,
        service_kind: ServiceKind,
        action: str = "query_records",
        credentials_label: Optional[str] = None,
        description: Optional[str] = None,
        evidence: Optional[Dict[str, Any]] = None,
    ) -> Tuple[RouteDecision, ServiceResponse]:
        """Open a new simulated session for any device using the dynamic router."""
        async with self._lock:
            now = utc_now_iso()
            device = self.device_manager.get_device(device_id)
            self.device_manager.touch(device_id, timestamp=now)
            decision, response = await self._execute_routed_session(
                device=device,
                service_kind=service_kind,
                action=action,
                credentials_label=credentials_label,
                description=description,
                evidence=evidence,
                timestamp=now,
            )
            await self._broadcast_snapshot()
            return decision, response

    async def _execute_routed_session(
        self,
        device: Device,
        service_kind: ServiceKind,
        action: str,
        credentials_label: Optional[str] = None,
        description: Optional[str] = None,
        evidence: Optional[Dict[str, Any]] = None,
        timestamp: Optional[str] = None,
    ) -> Tuple[RouteDecision, ServiceResponse]:
        now = timestamp or utc_now_iso()
        decision = self.routing_controller.decide_route(
            device=device,
            service_kind=service_kind,
            service_registry=self.service_registry,
            threshold=self.detection_engine.threshold,
            timestamp=now,
        )
        # Keep device route_mode synchronized if threshold triggered route choice.
        if decision.switched_due_to_threshold and device.route_mode != "decoy":
            device = self.device_manager.set_route_mode(
                device_id=device.id,
                route_mode="decoy",
                status="flagged",
                timestamp=now,
                mark_redirected=True,
            )
            await self._emit_event(
                event_type="route_switched_decoy",
                category="routing",
                severity="high",
                device_id=device.id,
                device_name=device.name,
                description=decision.reason,
                score_delta=0,
                score_after=device.suspicion_score,
                route_mode="decoy",
                session_id=decision.session_id,
                timestamp=now,
            )

        target_service, response = self.service_registry.invoke(
            service_id=decision.target_service_id,
            action=action,
            credentials_label=credentials_label,
        )

        severity = "high" if response.is_decoy else "info"
        event_desc = description or (
            "{0} new {1} session routed to {2} ({3})."
        ).format(
            device.name,
            service_kind,
            target_service.name,
            decision.route_mode.upper(),
        )
        await self._emit_event(
            event_type="decoy_interaction" if response.is_decoy else "real_service_access",
            category="service",
            severity=severity,
            device_id=device.id,
            device_name=device.name,
            description=event_desc,
            score_delta=0,
            score_after=device.suspicion_score,
            destination_service=target_service.id,
            route_mode=decision.route_mode,
            session_id=decision.session_id,
            evidence={
                **(evidence or {}),
                "route_reason": decision.reason,
                "service_environment": target_service.environment,
                "watermark": response.synthetic_data.get("watermark"),
                "auth_result": response.auth_result,
            },
            service_response_preview=response.model_dump(),
            timestamp=now,
        )
        return decision, response

    # ------------------------------------------------------------------
    # Analyst controls
    # ------------------------------------------------------------------

    async def release_device(self, device_id: str) -> Device:
        """Analyst releases a flagged device back to REAL routing for new sessions."""
        async with self._lock:
            now = utc_now_iso()
            previous = self.device_manager.get_device(device_id)
            released = self.device_manager.release_device(device_id, timestamp=now)

            # If no devices remain routed to DECOY, return decoys to standby.
            still_redirected = any(
                d.route_mode == "decoy" for d in self.device_manager.list_devices()
            )
            if not still_redirected:
                self.service_registry.reset_decoys_to_standby()

            await self._emit_event(
                event_type="analyst_release",
                category="analyst",
                severity="info",
                device_id=released.id,
                device_name=released.name,
                description=(
                    "Analyst released {0}. Route restored from {1} to REAL for new sessions."
                ).format(released.name, previous.route_mode.upper()),
                score_delta=0,
                score_after=released.suspicion_score,
                route_mode="real",
                evidence={
                    "previous_status": previous.status,
                    "previous_route": previous.route_mode,
                    "new_status": released.status,
                    "new_route": released.route_mode,
                },
                timestamp=now,
            )
            await self._broadcast_snapshot()
            return released

    async def update_threshold(self, threshold: int) -> int:
        """Update configurable suspicion threshold and re-evaluate active devices."""
        async with self._lock:
            now = utc_now_iso()
            previous = self.detection_engine.threshold
            new_threshold = self.detection_engine.set_threshold(threshold)
            changed_devices = self.device_manager.reevaluate_for_threshold(
                threshold=new_threshold,
                timestamp=now,
            )

            for device in changed_devices:
                if self.routing_controller.should_redirect_on_threshold(device, new_threshold):
                    updated = self.device_manager.set_route_mode(
                        device_id=device.id,
                        route_mode="decoy",
                        status="flagged",
                        timestamp=now,
                        mark_redirected=True,
                    )
                    for kind in ("web", "database", "fileshare"):
                        self.service_registry.activate_decoy(kind)  # type: ignore[arg-type]
                    await self._emit_event(
                        event_type="route_switched_decoy",
                        category="routing",
                        severity="high",
                        device_id=updated.id,
                        device_name=updated.name,
                        description=(
                            "Lowered threshold ({0}) triggered DECOY routing for {1}."
                        ).format(new_threshold, updated.name),
                        score_delta=0,
                        score_after=updated.suspicion_score,
                        route_mode="decoy",
                        timestamp=now,
                    )

            await self._emit_event(
                event_type="threshold_updated",
                category="analyst",
                severity="info",
                description="Suspicion threshold updated from {0} to {1}.".format(
                    previous, new_threshold
                ),
                evidence={"previous_threshold": previous, "new_threshold": new_threshold},
                timestamp=now,
            )
            await self._broadcast_snapshot()
            return new_threshold

    # ------------------------------------------------------------------
    # Demo runner lifecycle
    # ------------------------------------------------------------------

    async def start_demo(
        self,
        scenario_id: ScenarioId = "recon_db",
        interval_seconds: Optional[float] = None,
    ) -> DemoState:
        """Start executing a scripted, deterministic demo scenario."""
        if scenario_id not in SCENARIOS:
            raise KeyError("Unknown scenario id: {0}".format(scenario_id))

        await self.stop_demo_task()
        scenario = SCENARIOS[scenario_id]
        interval = (
            DEFAULT_EVENT_INTERVAL_SECONDS
            if interval_seconds is None
            else float(interval_seconds)
        )

        # Reset prior run state cleanly before starting a fresh scenario.
        self._reset_components()
        self._pause_event.set()
        self._demo_state = DemoState(
            status="running",
            scenario_id=scenario.id,
            scenario_name=scenario.name,
            current_step=0,
            total_steps=len(scenario.steps),
            interval_seconds=interval,
            started_at=utc_now_iso(),
            completed_at=None,
        )

        await self._emit_event(
            event_type="demo_started",
            category="system",
            severity="info",
            description="Started scenario '{0}' ({1} simulated steps).".format(
                scenario.name, len(scenario.steps)
            ),
            evidence={"scenario_id": scenario.id, "interval_seconds": interval},
        )
        await self._broadcast_demo_status()
        await self._broadcast_snapshot()

        self._runner_task = asyncio.create_task(
            self._run_scenario_loop(scenario.id, interval)
        )
        return self._demo_state.model_copy(deep=True)

    async def pause_demo(self) -> DemoState:
        """Pause a running scenario."""
        if self._demo_state.status != "running":
            return self._demo_state.model_copy(deep=True)
        self._pause_event.clear()
        self._demo_state.status = "paused"
        await self._emit_event(
            event_type="demo_paused",
            category="system",
            severity="info",
            description="Demo simulation paused at step {0}/{1}.".format(
                self._demo_state.current_step, self._demo_state.total_steps
            ),
        )
        await self._broadcast_demo_status()
        await self._broadcast_snapshot()
        return self._demo_state.model_copy(deep=True)

    async def resume_demo(self) -> DemoState:
        """Resume a paused scenario."""
        if self._demo_state.status != "paused":
            return self._demo_state.model_copy(deep=True)
        self._demo_state.status = "running"
        self._pause_event.set()
        await self._emit_event(
            event_type="demo_resumed",
            category="system",
            severity="info",
            description="Demo simulation resumed from step {0}/{1}.".format(
                self._demo_state.current_step, self._demo_state.total_steps
            ),
        )
        await self._broadcast_demo_status()
        await self._broadcast_snapshot()
        return self._demo_state.model_copy(deep=True)

    async def reset(self) -> SystemState:
        """Stop any running simulation and reset all modules to clean initial state."""
        await self.stop_demo_task()
        async with self._lock:
            self._reset_components()
            self._pause_event.set()
            self._demo_state = DemoState(
                status="idle",
                interval_seconds=DEFAULT_EVENT_INTERVAL_SECONDS,
            )
            await self._broadcast_demo_status()
            await self._broadcast_snapshot()
            return self.get_state()

    async def stop_demo_task(self) -> None:
        """Cancel and await the active background scenario task if running."""
        if self._runner_task is not None and not self._runner_task.done():
            self._runner_task.cancel()
            try:
                await self._runner_task
            except asyncio.CancelledError:
                pass
        self._runner_task = None

    def _reset_components(self) -> None:
        self.device_manager.reset()
        self.service_registry.reset()
        self.intent_estimator.reset()
        self.event_store.reset()

    async def _run_scenario_loop(
        self,
        scenario_id: ScenarioId,
        interval_seconds: float,
    ) -> None:
        scenario = SCENARIOS[scenario_id]
        try:
            for idx, step in enumerate(scenario.steps, start=1):
                await self._pause_event.wait()
                await self._execute_step(step)
                self._demo_state.current_step = idx
                await self._broadcast_demo_status()
                if idx < len(scenario.steps) and interval_seconds > 0:
                    await asyncio.sleep(interval_seconds)

            self._demo_state.status = "completed"
            self._demo_state.completed_at = utc_now_iso()
            await self._emit_event(
                event_type="demo_completed",
                category="system",
                severity="info",
                description="Scenario '{0}' completed.".format(scenario.name),
                evidence={"scenario_id": scenario.id, "steps_run": len(scenario.steps)},
            )
            await self._broadcast_demo_status()
            await self._broadcast_snapshot()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            self._demo_state.status = "idle"
            await self.ws_manager.broadcast(
                WSMessage(
                    type="error",
                    payload={"message": "Simulation error: {0}".format(str(exc))},
                )
            )
            await self._broadcast_demo_status()

    async def _execute_step(self, step: ScenarioStep) -> None:
        if step.step_kind == "normal_request":
            await self.simulate_normal_request(
                device_id=step.device_id,
                service_kind=step.service_kind or "database",
                description=step.description,
                evidence=step.evidence,
            )
        elif step.step_kind == "suspicious_event":
            await self.process_suspicious_event(
                device_id=step.device_id,
                event_type=step.event_type,
                description=step.description,
                intent_evidence=step.intent_evidence,
                service_kind=step.service_kind,
                action=step.action,
                credentials_label=step.credentials_label,
                evidence=step.evidence,
            )
        elif step.step_kind == "device_session":
            await self.execute_device_session(
                device_id=step.device_id,
                service_kind=step.service_kind or "database",
                action=step.action,
                credentials_label=step.credentials_label,
                description=step.description,
                evidence=step.evidence,
            )
