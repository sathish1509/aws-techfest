"""In-memory + Moto-backed state store for Mission Control incidents, memory, sandbox runs, and telemetry."""

from datetime import datetime, timezone
import random

from app.data.seed import BASE_INDEXED_CLOUDTRAIL_ACTIONS, HISTORICAL_INCIDENTS
from app.models import (
    Incident,
    IncidentKPIs,
    MemoryEntry,
    MemoryOverview,
    PastMatch,
    RecommendedFix,
    SandboxRun,
    TelemetryPoint,
    TelemetryResponse,
)
from app.services.distillation import distill_incident_causality
from app.services.drift import compute_drift_report
from app.services.matcher import find_best_past_match
from app.services.sandbox import run_sandbox_verification


LATENCY_INCIDENT_POINTS = [
    220, 235, 215, 228, 1950, 2800, 2450, 2720, 2380, 2480, 2610, 2700, 2820, 2790
]
LATENCY_RESOLVED_POINTS = [
    220, 235, 215, 228, 1950, 2800, 2450, 2720, 2380, 2310, 880, 260, 215, 210
]
ERROR_INCIDENT_POINTS = [
    0.1, 0.12, 0.08, 0.1, 11.4, 14.2, 12.6, 14.5, 13.1, 13.6, 14.1, 14.3, 14.6, 14.2
]
ERROR_RESOLVED_POINTS = [
    0.1, 0.12, 0.08, 0.1, 11.4, 14.2, 12.6, 14.5, 13.1, 12.5, 4.2, 0.5, 0.09, 0.08
]
TIME_LABELS = [
    "-10m", "-9m", "-8m", "-7m", "-6m", "-5m", "-4m", "-3m", "-2m", "-1m", "-45s", "-30s", "-15s", "now"
]

LATENCY_SVG_INCIDENT = (
    "0,128 60,126 120,129 170,127 195,50 230,34 280,42 330,36 380,44 400,42 425,38 455,36 500,34 560,35"
)
LATENCY_SVG_RESOLVED = (
    "0,128 60,126 120,129 170,127 195,50 230,34 280,42 330,36 380,44 400,46 425,98 455,124 500,128 560,126"
)
ERROR_SVG_INCIDENT = (
    "0,140 60,139 120,141 170,140 195,70 230,58 280,64 330,56 380,62 400,60 425,56 455,54 500,52 560,53"
)
ERROR_SVG_RESOLVED = (
    "0,140 60,139 120,141 170,140 195,70 230,58 280,64 330,56 380,62 400,64 425,110 455,136 500,140 560,139"
)


class MissionControlStore:
    """Central state coordinator for the prototype."""

    def __init__(self) -> None:
        self._incident_counter = 2041
        self._total_indexed_actions = BASE_INDEXED_CLOUDTRAIL_ACTIONS
        self._memory_entries: list[MemoryEntry] = [
            MemoryEntry(
                id=item["incident_id"],
                service=item["service"],
                symptom=item["title"],
                cloudtrail_action=item["cloudtrail_action"],
                aws_cli_command=item["aws_cli_command"],
                success_rate=item["success_rate"],
                last_used=item["last_used"],
                source="cloudtrail_mined",
            )
            for item in HISTORICAL_INCIDENTS
        ]
        self._sandbox_runs: list[SandboxRun] = []
        initial_incident = self._build_incident(
            incident_id="INC-2041",
            service="checkout-api",
            region="us-east-1",
            error_rate_pct=14.2,
            p95_latency_ms=2800,
        )
        self._incidents: list[Incident] = [initial_incident]
        self._active_incident: Incident = initial_incident

    def _build_incident(
        self,
        incident_id: str,
        service: str,
        region: str,
        error_rate_pct: float,
        p95_latency_ms: int,
    ) -> Incident:
        matched_record, similarity = find_best_past_match(
            service=service,
            error_rate_pct=error_rate_pct,
            p95_latency_ms=p95_latency_ms,
        )
        drift_report = compute_drift_report(
            incident_id=incident_id,
            matched_incident_id=matched_record["incident_id"],
            base_similarity=similarity,
            historical_snapshot=matched_record["terraform_snapshot"],
        )
        params = matched_record["parameters"]
        sandbox_run = run_sandbox_verification(
            incident_id=incident_id,
            function_name=str(params.get("function_name", service)),
            broken_concurrency=int(params.get("broken_concurrency", 50)),
            target_concurrency=int(params.get("reserved_concurrent_executions", 120)),
            region=region,
        )
        self._sandbox_runs.insert(0, sandbox_run)
        self._sandbox_runs = self._sandbox_runs[:20]

        return Incident(
            id=incident_id,
            title=f"{service} 5xx spike",
            service=service,
            alarm_name=f"{service}-5xx-spike",
            region=region,
            status="incident",
            kpis=IncidentKPIs(
                error_rate_pct=error_rate_pct,
                error_threshold_pct=5.0,
                p95_latency_ms=p95_latency_ms,
                latency_baseline_ms=240,
            ),
            past_match=PastMatch(
                incident_id=matched_record["incident_id"],
                title=matched_record["title"],
                age_label=matched_record["age_label"],
                similarity=similarity,
                cloudtrail_action=matched_record["cloudtrail_action"],
                resolution_summary=matched_record["resolution_summary"],
            ),
            drift_report=drift_report,
            sandbox_run=sandbox_run,
            recommended_fix=RecommendedFix(
                title=matched_record["resolution_summary"],
                description=matched_record["description"],
                aws_cli_command=matched_record["aws_cli_command"],
                target_service=service,
                action_name=matched_record["cloudtrail_action"],
                parameters=params,
            ),
        )

    def list_incidents(self) -> list[Incident]:
        return self._incidents

    def get_active_incident(self) -> Incident:
        return self._active_incident

    def select_incident(self, incident_id: str) -> Incident:
        for inc in self._incidents:
            if inc.id == incident_id:
                self._active_incident = inc
                return inc
        raise KeyError(f"Incident {incident_id} not found")

    def trigger_incident(
        self,
        service: str = "checkout-api",
        region: str = "us-east-1",
        error_rate_pct: float = 14.2,
        p95_latency_ms: int = 2800,
    ) -> Incident:
        self._incident_counter += 1
        new_id = f"INC-{self._incident_counter}"
        new_inc = self._build_incident(
            incident_id=new_id,
            service=service,
            region=region,
            error_rate_pct=error_rate_pct,
            p95_latency_ms=p95_latency_ms,
        )
        self._incidents.insert(0, new_inc)
        self._incidents = self._incidents[:25]
        self._active_incident = new_inc
        return self._active_incident

    def approve_incident(self, incident_id: str, operator_name: str) -> Incident:
        target = next((inc for inc in self._incidents if inc.id == incident_id), None)
        if target is None:
            raise KeyError(f"Incident {incident_id} not found")

        self._active_incident = target
        if target.status == "resolved":
            return target

        target.status = "resolved"
        target.kpis.error_rate_pct = 0.08
        target.kpis.p95_latency_ms = 210
        target.resolved_by = operator_name
        target.resolved_at = datetime.now(timezone.utc).isoformat()

        entry, note = distill_incident_causality(target)
        target.distillation_note = note
        if not any(e.id == entry.id for e in self._memory_entries):
            self._memory_entries.insert(0, entry)
            self._total_indexed_actions += 1

        return target

    def reject_incident(self, incident_id: str, operator_name: str, reason: str) -> Incident:
        target = next((inc for inc in self._incidents if inc.id == incident_id), None)
        if target is None:
            raise KeyError(f"Incident {incident_id} not found")
        self._active_incident = target
        target.status = "escalated"
        target.distillation_note = f"Escalated by {operator_name}: {reason}"
        return target

    def get_memory_overview(self) -> MemoryOverview:
        return MemoryOverview(
            total_indexed_actions=self._total_indexed_actions,
            entries=self._memory_entries,
        )

    def get_sandbox_runs(self) -> list[SandboxRun]:
        return self._sandbox_runs

    def get_telemetry(self) -> TelemetryResponse:
        resolved = self._active_incident.status == "resolved"
        base_latencies = LATENCY_RESOLVED_POINTS if resolved else LATENCY_INCIDENT_POINTS
        base_errors = ERROR_RESOLVED_POINTS if resolved else ERROR_INCIDENT_POINTS
        # Subtle live variance on the tail when an incident is active
        latencies = list(base_latencies)
        errors = list(base_errors)
        if not resolved:
            latencies[-1] = max(1200, latencies[-1] + random.randint(-90, 90))
            errors[-1] = round(max(6.0, errors[-1] + random.uniform(-0.4, 0.4)), 2)

        points = [
            TelemetryPoint(t=t, latency_ms=lat, error_rate_pct=err)
            for t, lat, err in zip(TIME_LABELS, latencies, errors)
        ]
        return TelemetryResponse(
            service=self._active_incident.service,
            region=self._active_incident.region,
            status=self._active_incident.status,
            points=points,
            latency_svg_points=LATENCY_SVG_RESOLVED if resolved else LATENCY_SVG_INCIDENT,
            error_svg_points=ERROR_SVG_RESOLVED if resolved else ERROR_SVG_INCIDENT,
        )


_store: MissionControlStore | None = None


def get_store() -> MissionControlStore:
    global _store
    if _store is None:
        _store = MissionControlStore()
    return _store


def reset_store() -> MissionControlStore:
    global _store
    _store = MissionControlStore()
    return _store
