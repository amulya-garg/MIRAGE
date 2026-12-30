"""Integration tests for FastAPI REST endpoints, WebSocket stream, scenarios, and reset."""

import time
from fastapi.testclient import TestClient

from app.main import create_app


def _wait_for_demo_completion(client: TestClient, timeout: float = 3.0) -> dict:
    deadline = time.time() + timeout
    while time.time() < deadline:
        state = client.get("/api/state").json()
        if state["demo"]["status"] == "completed":
            return state
        time.sleep(0.05)
    raise AssertionError("Demo scenario did not complete within timeout.")


def test_health_and_initial_state() -> None:
    app = create_app()
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        state = client.get("/api/state")
        assert state.status_code == 200
        data = state.json()
        assert data["threshold"] == 50
        assert len(data["devices"]) == 3
        assert len(data["services"]) == 6
        assert data["metrics"]["time_to_redirect_seconds"] is None
        assert data["metrics"]["post_detection_decoy_pct"] is None
        assert data["metrics"]["normal_false_positive_count"] is None


def test_full_recon_db_scenario_and_reset() -> None:
    app = create_app()
    with TestClient(app) as client:
        start = client.post(
            "/api/demo/start",
            json={"scenario_id": "recon_db", "interval_seconds": 0.0},
        )
        assert start.status_code == 200

        state = _wait_for_demo_completion(client)
        assert state["metrics"]["suspicious_event_count"] >= 4
        assert state["metrics"]["decoy_interaction_count"] >= 2
        assert state["metrics"]["post_detection_decoy_pct"] == 100.0
        assert state["metrics"]["normal_false_positive_count"] == 0
        assert state["metrics"]["time_to_redirect_seconds"] is not None
        assert state["intent"]["leading_intent"] == "data_theft"

        # Confirm event feed captured detection, routing, decoy, and real isolation.
        event_types = [e["event_type"] for e in state["events"]]
        assert "route_switched_decoy" in event_types
        assert "decoy_interaction" in event_types
        assert "normal_request" in event_types

        # Release via REST endpoint.
        rel = client.post("/api/devices/dev-test-1/release")
        assert rel.status_code == 200
        assert rel.json()["detail"]["device"]["route_mode"] == "real"

        # Manual session after release reaches REAL service.
        sess = client.post(
            "/api/devices/dev-test-1/session",
            json={"service_kind": "database", "action": "query_records"},
        )
        assert sess.status_code == 200
        assert sess.json()["detail"]["route_decision"]["route_mode"] == "real"

        # Reset returns everything cleanly to initial state.
        reset = client.post("/api/demo/reset")
        assert reset.status_code == 200
        reset_state = reset.json()["state"]
        assert reset_state["demo"]["status"] == "idle"
        assert reset_state["events"] == []
        assert reset_state["metrics"]["suspicious_event_count"] == 0
        assert reset_state["metrics"]["decoy_interaction_count"] == 0
        assert reset_state["metrics"]["time_to_redirect_seconds"] is None
        assert reset_state["intent"]["leading_intent"] is None
        for device in reset_state["devices"]:
            assert device["suspicion_score"] == 0
            assert device["route_mode"] == "real"
            assert device["status"] == "normal"


def test_ransomware_spread_scenario() -> None:
    app = create_app()
    with TestClient(app) as client:
        start = client.post(
            "/api/demo/start",
            json={"scenario_id": "ransomware_spread", "interval_seconds": 0.0},
        )
        assert start.status_code == 200

        state = _wait_for_demo_completion(client)
        assert state["intent"]["leading_intent"] == "ransomware_spread"
        assert state["metrics"]["decoy_interaction_count"] >= 2
        assert state["metrics"]["normal_false_positive_count"] == 0


def test_websocket_initial_snapshot_and_error_handling() -> None:
    app = create_app()
    with TestClient(app) as client:
        # Unknown device returns 404.
        bad = client.post("/api/devices/does-not-exist/release")
        assert bad.status_code == 404

        # Invalid threshold returns 422.
        bad_thresh = client.post("/api/settings/threshold", json={"threshold": 999})
        assert bad_thresh.status_code == 422

        # Rules endpoint returns transparent weights.
        rules = client.get("/api/rules")
        assert rules.status_code == 200
        assert rules.json()["threshold"] == 50
        assert len(rules.json()["rules"]) >= 5

        # WebSocket sends immediate snapshot.
        with client.websocket_connect("/ws/events") as ws:
            message = ws.receive_json()
            assert message["type"] == "snapshot"
            assert message["payload"]["threshold"] == 50
            assert len(message["payload"]["devices"]) == 3
