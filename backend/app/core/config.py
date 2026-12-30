"""Application configuration defaults for the MIRAGE backend."""

from typing import List


APP_NAME: str = "MIRAGE Cyber-Deception Prototype API"
APP_VERSION: str = "0.1.0"
SIMULATION_MODE: str = "self-contained-synthetic"

DEFAULT_SUSPICION_THRESHOLD: int = 50
MIN_SUSPICION_THRESHOLD: int = 1
MAX_SUSPICION_THRESHOLD: int = 100
DEFAULT_EVENT_INTERVAL_SECONDS: float = 1.6

MAX_STORED_EVENTS: int = 500

INTENT_DISCLAIMER: str = (
    "Bayesian-inspired weighted evidence heuristic for prototype demonstration only; "
    "not a trained or validated machine learning model."
)

DEFAULT_CORS_ORIGINS: List[str] = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
