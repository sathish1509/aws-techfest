"""Matcher Lambda service: finds similar past incidents using NumPy cosine similarity."""

from typing import Any
import numpy as np

from app.data.seed import HISTORICAL_INCIDENTS


def build_symptom_vector(service: str, error_rate_pct: float, p95_latency_ms: int) -> list[float]:
    """Convert live incident telemetry into a normalized feature vector list."""
    latency_s = p95_latency_ms / 1000.0
    throttle_ratio = 0.85 if service == "checkout-api" else (0.35 if service == "payment-gateway" else 0.15)
    is_checkout = 1.0 if service == "checkout-api" else 0.0
    is_db_pool = 0.2 if service == "checkout-api" else (0.95 if service == "payment-gateway" else 0.1)
    return [error_rate_pct, latency_s, throttle_ratio, is_checkout, is_db_pool]


def _build_symptom_vector(service: str, error_rate_pct: float, p95_latency_ms: int) -> np.ndarray:
    """Convert live incident telemetry into a NumPy feature vector."""
    return np.array(build_symptom_vector(service, error_rate_pct, p95_latency_ms), dtype=float)


def cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
    """Compute cosine similarity in [0, 1] between two feature vectors."""
    norm_a = np.linalg.norm(vec_a)
    norm_b = np.linalg.norm(vec_b)
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    score = float(np.dot(vec_a, vec_b) / (norm_a * norm_b))
    return max(0.0, min(1.0, score))


def find_best_past_match(
    service: str,
    error_rate_pct: float,
    p95_latency_ms: int,
    memory_records: list[dict[str, Any]] | None = None,
) -> tuple[dict[str, Any], float]:
    """Return the highest-similarity historical incident and its similarity score."""
    candidates = memory_records or HISTORICAL_INCIDENTS
    current_vec = _build_symptom_vector(service, error_rate_pct, p95_latency_ms)

    best_record = candidates[0]
    best_score = -1.0

    for record in candidates:
        hist_vec = np.array(record["vector"], dtype=float)
        raw_sim = cosine_similarity(current_vec, hist_vec)
        service_bonus = 0.0 if record["service"] == service else -0.15
        distilled_bonus = 0.04 if (record.get("source") == "causal_distillation" and record["service"] == service) else 0.0
        adjusted = max(0.0, min(0.99, raw_sim * 0.92 + service_bonus + distilled_bonus))
        if adjusted > best_score:
            best_score = adjusted
            best_record = record

    return best_record, round(best_score, 2)
