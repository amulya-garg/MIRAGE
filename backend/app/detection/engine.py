"""Rule-based suspicion detection engine."""

from typing import Dict, Optional

from app.core.config import (
    DEFAULT_SUSPICION_THRESHOLD,
    MAX_SUSPICION_THRESHOLD,
    MIN_SUSPICION_THRESHOLD,
)
from app.core.models import DetectionResult, ScoreReason, utc_now_iso
from app.detection.rules import DETECTION_RULES, DetectionRule


class DetectionEngine:
    """Evaluates simulated network events using transparent rule weights."""

    def __init__(self, threshold: int = DEFAULT_SUSPICION_THRESHOLD) -> None:
        self._threshold: int = self._validate_threshold(threshold)

    @property
    def threshold(self) -> int:
        """Current configurable suspicion threshold (1-100)."""
        return self._threshold

    def set_threshold(self, threshold: int) -> int:
        """Update and validate the suspicion threshold."""
        self._threshold = self._validate_threshold(threshold)
        return self._threshold

    def list_rules(self) -> Dict[str, DetectionRule]:
        """Return available scoring rules for transparency."""
        return dict(DETECTION_RULES)

    def evaluate(
        self,
        event_type: str,
        current_score: int,
        detail: Optional[str] = None,
    ) -> DetectionResult:
        """Score an event against the rules and report threshold crossing."""
        rule = DETECTION_RULES.get(event_type)
        previous_score = max(0, min(100, int(current_score)))

        if rule is None:
            return DetectionResult(
                rule_id=event_type,
                rule_label="Unscored event",
                score_delta=0,
                previous_score=previous_score,
                new_score=previous_score,
                threshold=self._threshold,
                crossed_threshold=False,
                is_suspicious=False,
                reason=detail or "No suspicion rule matched event '{0}'.".format(event_type),
            )

        new_score = max(0, min(100, previous_score + rule.points))
        crossed_threshold = previous_score < self._threshold <= new_score
        reason = detail if detail else rule.description

        return DetectionResult(
            rule_id=rule.rule_id,
            rule_label=rule.label,
            score_delta=rule.points,
            previous_score=previous_score,
            new_score=new_score,
            threshold=self._threshold,
            crossed_threshold=crossed_threshold,
            is_suspicious=rule.points > 0,
            reason=reason,
        )

    def build_score_reason(
        self,
        result: DetectionResult,
        timestamp: Optional[str] = None,
    ) -> Optional[ScoreReason]:
        """Convert a positive-delta DetectionResult into a ScoreReason entry."""
        if result.score_delta <= 0:
            return None
        return ScoreReason(
            rule_id=result.rule_id,
            label=result.reason,
            points=result.score_delta,
            timestamp=timestamp or utc_now_iso(),
        )

    def _validate_threshold(self, threshold: int) -> int:
        value = int(threshold)
        if value < MIN_SUSPICION_THRESHOLD or value > MAX_SUSPICION_THRESHOLD:
            raise ValueError(
                "Suspicion threshold must be between {0} and {1}.".format(
                    MIN_SUSPICION_THRESHOLD, MAX_SUSPICION_THRESHOLD
                )
            )
        return value
