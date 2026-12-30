"""Unit tests for the explainable rule-based suspicion detection engine."""

import pytest

from app.detection.engine import DetectionEngine


def test_rule_weights_and_threshold_crossing() -> None:
    engine = DetectionEngine(threshold=50)

    r1 = engine.evaluate("host_sweep", current_score=0)
    assert r1.score_delta == 25
    assert r1.new_score == 25
    assert r1.crossed_threshold is False
    assert r1.is_suspicious is True
    assert r1.reason

    r2 = engine.evaluate("port_scan", current_score=r1.new_score)
    assert r2.score_delta == 20
    assert r2.new_score == 45
    assert r2.crossed_threshold is False

    r3 = engine.evaluate("failed_auth", current_score=r2.new_score)
    assert r3.score_delta == 15
    assert r3.new_score == 60
    assert r3.crossed_threshold is True


def test_score_clamped_to_0_and_100() -> None:
    engine = DetectionEngine(threshold=50)

    high = engine.evaluate("host_sweep", current_score=95)
    assert high.new_score == 100

    low = engine.evaluate("normal_activity", current_score=-10)
    assert low.previous_score == 0
    assert low.new_score == 0
    assert low.score_delta == 0
    assert low.is_suspicious is False


def test_unknown_event_is_unscored() -> None:
    engine = DetectionEngine(threshold=50)
    res = engine.evaluate("completely_unknown_event", current_score=30)
    assert res.score_delta == 0
    assert res.new_score == 30
    assert res.is_suspicious is False
    assert res.crossed_threshold is False


def test_threshold_validation() -> None:
    engine = DetectionEngine(threshold=50)
    assert engine.set_threshold(70) == 70
    with pytest.raises(ValueError):
        engine.set_threshold(0)
    with pytest.raises(ValueError):
        engine.set_threshold(101)
