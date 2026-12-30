"""Unit tests for Bayesian-inspired intent probability estimation."""

import pytest

from app.intent.estimator import IntentEstimator


def _prob_sum(est) -> float:
    return round(
        est.reconnaissance_probability
        + est.data_theft_probability
        + est.ransomware_probability,
        2,
    )


def test_initial_priors_are_equal_and_normalized() -> None:
    estimator = IntentEstimator()
    est = estimator.get_estimate()

    assert est.is_heuristic is True
    assert "not a trained" in est.disclaimer.lower()
    assert est.leading_intent is None
    assert _prob_sum(est) == pytest.approx(100.0, abs=0.01)
    assert est.reconnaissance_probability == pytest.approx(33.33, abs=0.05)
    assert est.data_theft_probability == pytest.approx(33.33, abs=0.05)


def test_recon_evidence_leads_reconnaissance() -> None:
    estimator = IntentEstimator()
    estimator.update("host_sweep")
    est = estimator.update("port_scan")

    assert est.leading_intent == "reconnaissance"
    assert est.reconnaissance_probability > est.data_theft_probability
    assert est.reconnaissance_probability > est.ransomware_probability
    assert _prob_sum(est) == pytest.approx(100.0, abs=0.01)


def test_db_evidence_shifts_intent_toward_data_theft() -> None:
    estimator = IntentEstimator()
    estimator.update("host_sweep")
    estimator.update("sensitive_db_access")
    estimator.update("record_enumeration")
    est = estimator.update("decoy_db_query")

    assert est.leading_intent == "data_theft"
    assert est.data_theft_probability > 60.0
    assert _prob_sum(est) == pytest.approx(100.0, abs=0.01)


def test_fileshare_evidence_shifts_intent_toward_ransomware() -> None:
    estimator = IntentEstimator()
    estimator.update("fileshare_spread")
    est = estimator.update("rapid_file_write")

    assert est.leading_intent == "ransomware_spread"
    assert est.ransomware_probability > 70.0
    assert _prob_sum(est) == pytest.approx(100.0, abs=0.01)


def test_unknown_evidence_and_reset_keep_normalization() -> None:
    estimator = IntentEstimator()
    estimator.update("host_sweep")
    after_unknown = estimator.update("nonexistent_signal")
    assert _prob_sum(after_unknown) == pytest.approx(100.0, abs=0.01)

    estimator.reset()
    reset_est = estimator.get_estimate()
    assert reset_est.leading_intent is None
    assert reset_est.evidence_summary == []
    assert _prob_sum(reset_est) == pytest.approx(100.0, abs=0.01)
