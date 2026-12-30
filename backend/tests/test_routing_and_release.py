"""Tests for dynamic REAL vs DECOY routing, isolation, release, and threshold updates."""

import asyncio

from app.simulation.orchestrator import SimulationOrchestrator


def test_normal_client_routes_to_real_and_stays_isolated() -> None:
    async def run() -> None:
        orch = SimulationOrchestrator(threshold=50)

        # Baseline normal request reaches REAL DB.
        dec_before, resp_before = await orch.simulate_normal_request("dev-emp-1", "database")
        assert dec_before.route_mode == "real"
        assert resp_before.is_decoy is False
        assert resp_before.synthetic_data["environment_tag"] == "REAL_SYNTHETIC"

        # Drive suspicious client past threshold (25 + 20 + 15 = 60 >= 50).
        await orch.process_suspicious_event("dev-test-1", "host_sweep", "Host sweep")
        await orch.process_suspicious_event("dev-test-1", "port_scan", "Port scan")
        res = await orch.process_suspicious_event("dev-test-1", "failed_auth", "Failed auth")
        assert res["route_switched"] is True
        assert res["device"].route_mode == "decoy"
        assert res["device"].status == "flagged"

        # Suspicious client's next session MUST actually hit the DECOY DB.
        att_dec, att_resp = await orch.execute_device_session("dev-test-1", "database")
        assert att_dec.route_mode == "decoy"
        assert att_dec.target_service_id == "svc-decoy-db"
        assert att_resp.is_decoy is True
        assert att_resp.synthetic_data["environment_tag"] == "DECOY_HONEYPOT"
        assert att_resp.synthetic_data["watermark"] == "MRG-DECOY-DB-99"

        # Normal client MUST still hit the REAL DB.
        dec_after, resp_after = await orch.simulate_normal_request("dev-emp-1", "database")
        assert dec_after.route_mode == "real"
        assert dec_after.target_service_id == "svc-real-db"
        assert resp_after.is_decoy is False
        assert resp_after.synthetic_data["environment_tag"] == "REAL_SYNTHETIC"

        # Verify normal device score stayed 0 and false positives == 0.
        state = orch.get_state()
        emp1 = next(d for d in state.devices if d.id == "dev-emp-1")
        assert emp1.suspicion_score == 0
        assert state.metrics.normal_false_positive_count == 0
        assert state.metrics.post_detection_decoy_pct == 100.0
        assert state.metrics.time_to_redirect_seconds is not None

    asyncio.run(run())


def test_analyst_release_restores_real_routing_for_new_sessions() -> None:
    async def run() -> None:
        orch = SimulationOrchestrator(threshold=50)

        await orch.process_suspicious_event("dev-test-1", "host_sweep", "Host sweep")
        await orch.process_suspicious_event("dev-test-1", "fileshare_spread", "Share probe")

        flagged = orch.device_manager.get_device("dev-test-1")
        assert flagged.route_mode == "decoy"

        released = await orch.release_device("dev-test-1")
        assert released.status == "released"
        assert released.route_mode == "real"
        assert released.released_at is not None

        # Next session from released device must route back to REAL.
        dec, resp = await orch.execute_device_session("dev-test-1", "database")
        assert dec.route_mode == "real"
        assert resp.is_decoy is False

        # Audit event must be recorded.
        event_types = [e.event_type for e in orch.event_store.list_events()]
        assert "analyst_release" in event_types

    asyncio.run(run())


def test_lowering_threshold_triggers_redirect_but_respects_release() -> None:
    async def run() -> None:
        orch = SimulationOrchestrator(threshold=60)
        await orch.process_suspicious_event("dev-test-1", "host_sweep", "Host sweep")
        assert orch.device_manager.get_device("dev-test-1").route_mode == "real"

        await orch.update_threshold(25)
        assert orch.device_manager.get_device("dev-test-1").route_mode == "decoy"

        # Release and lower threshold further — should stay released.
        await orch.release_device("dev-test-1")
        await orch.update_threshold(10)
        dev = orch.device_manager.get_device("dev-test-1")
        assert dev.status == "released"
        assert dev.route_mode == "real"

    asyncio.run(run())
