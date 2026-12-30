"""Bayesian-inspired intent probability estimator for Mirage.

This module uses equal priors and transparent likelihood weights to shift
probabilities across three hypotheses:
  - reconnaissance
  - data_theft
  - ransomware_spread

It is a prototype heuristic for explainable demo visualisation, NOT a
trained or validated machine learning model.
"""

from typing import Dict, List, Optional, Tuple

from app.core.config import INTENT_DISCLAIMER
from app.core.models import IntentEstimate, IntentLabel, utc_now_iso


# Likelihood multipliers L(evidence | hypothesis) for each observed event type.
EVIDENCE_LIKELIHOODS: Dict[str, Tuple[Dict[IntentLabel, float], str]] = {
    "host_sweep": (
        {"reconnaissance": 3.4, "data_theft": 1.0, "ransomware_spread": 1.4},
        "Multi-host probing strongly supports reconnaissance.",
    ),
    "port_scan": (
        {"reconnaissance": 3.1, "data_theft": 1.1, "ransomware_spread": 0.9},
        "Multi-port scanning strongly supports reconnaissance.",
    ),
    "failed_auth": (
        {"reconnaissance": 1.5, "data_theft": 2.3, "ransomware_spread": 1.1},
        "Repeated authentication attempts lean toward credentialed data access.",
    ),
    "sensitive_db_access": (
        {"reconnaissance": 0.9, "data_theft": 3.8, "ransomware_spread": 0.8},
        "Sensitive database access shifts weight toward data theft.",
    ),
    "record_enumeration": (
        {"reconnaissance": 0.6, "data_theft": 4.4, "ransomware_spread": 0.7},
        "Database record enumeration strongly supports data theft.",
    ),
    "decoy_db_query": (
        {"reconnaissance": 0.5, "data_theft": 4.6, "ransomware_spread": 0.6},
        "Interaction with the decoy database supports data theft intent.",
    ),
    "fileshare_spread": (
        {"reconnaissance": 0.8, "data_theft": 1.0, "ransomware_spread": 4.8},
        "Cross-host file-share traversal strongly supports ransomware spread.",
    ),
    "rapid_file_write": (
        {"reconnaissance": 0.4, "data_theft": 0.8, "ransomware_spread": 5.2},
        "Simulated mass file modification strongly supports ransomware spread.",
    ),
}

HYPOTHESES: Tuple[IntentLabel, ...] = (
    "reconnaissance",
    "data_theft",
    "ransomware_spread",
)


class IntentEstimator:
    """Maintains normalized Bayesian-inspired probabilities across 3 intents."""

    def __init__(self) -> None:
        self._probs: Dict[IntentLabel, float] = {}
        self._evidence_summary: List[str] = []
        self._updated_at: str = utc_now_iso()
        self._has_evidence: bool = False
        self.reset()

    def reset(self) -> None:
        """Reset beliefs to equal prior probabilities."""
        prior = 1.0 / len(HYPOTHESES)
        self._probs = {label: prior for label in HYPOTHESES}
        self._evidence_summary = []
        self._has_evidence = False
        self._updated_at = utc_now_iso()

    def update(
        self,
        evidence_type: str,
        note: Optional[str] = None,
        timestamp: Optional[str] = None,
    ) -> IntentEstimate:
        """Apply a Bayes-style posterior update for a single evidence event."""
        entry = EVIDENCE_LIKELIHOODS.get(evidence_type)
        if entry is None:
            return self.get_estimate()

        likelihoods, default_note = entry
        unnormalized: Dict[IntentLabel, float] = {}
        for label in HYPOTHESES:
            # Keep a tiny floor to avoid zero-locking any hypothesis forever.
            prior = max(self._probs[label], 1e-6)
            unnormalized[label] = prior * likelihoods[label]

        total = sum(unnormalized.values())
        if total <= 0:
            return self.get_estimate()

        self._probs = {label: unnormalized[label] / total for label in HYPOTHESES}
        self._has_evidence = True
        self._updated_at = timestamp or utc_now_iso()
        summary = note or default_note
        self._evidence_summary.append(summary)
        # Keep the summary list compact for display.
        if len(self._evidence_summary) > 12:
            self._evidence_summary = self._evidence_summary[-12:]

        return self.get_estimate()

    def get_estimate(self) -> IntentEstimate:
        """Return normalized percentages summing exactly to 100.0."""
        recon = round(self._probs["reconnaissance"] * 100.0, 2)
        theft = round(self._probs["data_theft"] * 100.0, 2)
        # Adjust the last component by rounding residual so total == 100.00.
        ransom = round(100.0 - recon - theft, 2)

        leading_intent: Optional[IntentLabel] = None
        confidence = 0.0
        if self._has_evidence:
            leading_intent = max(HYPOTHESES, key=lambda label: self._probs[label])
            confidence = round(self._probs[leading_intent] * 100.0, 2)

        return IntentEstimate(
            reconnaissance_probability=recon,
            data_theft_probability=theft,
            ransomware_probability=ransom,
            leading_intent=leading_intent,
            confidence=confidence,
            updated_at=self._updated_at,
            is_heuristic=True,
            disclaimer=INTENT_DISCLAIMER,
            evidence_summary=list(self._evidence_summary),
        )
