"""In-memory + Moto/AWS-backed state store for Mission Control incidents, memory, sandbox runs, and telemetry."""

from datetime import datetime, timezone
from decimal import Decimal
import random
import threading
from typing import Any

from botocore.exceptions import ClientError

from app.config import get_settings
from app.data.seed import (
    BASE_INDEXED_CLOUDTRAIL_ACTIONS,
    HISTORICAL_INCIDENTS,
    get_current_terraform_snapshot,
    get_terraform_path,
)
from app.models import (
    Incident,
    IncidentKPIs,
    IntegrationServiceStatus,
    IntegrationsStatusResponse,
    MemoryEntry,
    MemoryOverview,
    PastMatch,
    RecommendedFix,
    SandboxRun,
    TelemetryPoint,
    TelemetryResponse,
)
from app.services.aws_clients import build_boto3_client, build_boto3_resource
from app.services.distillation import distill_incident_causality
from app.services.drift import compute_drift_report, is_s3_connected, sync_seed_snapshots_to_s3
from app.services.matcher import build_symptom_vector, find_best_past_match
from app.services.sandbox import run_sandbox_verification


def _to_dynamo(value: Any) -> Any:
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, dict):
        return {k: _to_dynamo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_to_dynamo(v) for v in value]
    return value


def _from_dynamo(value: Any) -> Any:
    if isinstance(value, Decimal):
        return int(value) if value == int(value) else float(value)
    if isinstance(value, dict):
        return {k: _from_dynamo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_from_dynamo(v) for v in value]
    return value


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
        self._dynamodb_connected = False
        self._bedrock_connected = False
        self._matching_records: list[dict[str, Any]] = [
            {**item, "source": "cloudtrail_mined"} for item in HISTORICAL_INCIDENTS
        ]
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
                distillation_mode="local_fallback",
            )
            for item in HISTORICAL_INCIDENTS
        ]
        self._hydrate_real_aws_if_enabled()
        self._sandbox_runs: list[SandboxRun] = []
        self._incidents: list[Incident] = []
        self._active_incident: Incident | None = None

    def _hydrate_real_aws_if_enabled(self) -> None:
        """Initialize DynamoDB table, S3 snapshot bucket, and Bedrock probe when USE_REAL_AWS=true."""
        settings = get_settings()
        if not settings.use_real_aws:
            return

        # 1. DynamoDB memory table
        try:
            ddb_client = build_boto3_client("dynamodb", settings)
            table_name = settings.dynamodb_memory_table
            try:
                ddb_client.describe_table(TableName=table_name)
            except ClientError as exc:
                code = str(exc.response.get("Error", {}).get("Code", ""))
                if code == "ResourceNotFoundException":
                    ddb_client.create_table(
                        TableName=table_name,
                        KeySchema=[{"AttributeName": "id", "KeyType": "HASH"}],
                        AttributeDefinitions=[{"AttributeName": "id", "AttributeType": "S"}],
                        BillingMode="PAY_PER_REQUEST",
                    )
                    ddb_client.get_waiter("table_exists").wait(TableName=table_name)
                else:
                    raise

            ddb_res = build_boto3_resource("dynamodb", settings)
            table = ddb_res.Table(table_name)
            scan_resp = table.scan()
            items = [_from_dynamo(item) for item in scan_resp.get("Items", [])]

            if not items:
                for rec in self._matching_records:
                    item_payload = {
                        **rec,
                        "id": rec["incident_id"],
                        "symptom": rec["title"],
                        "distillation_mode": "local_fallback",
                    }
                    table.put_item(Item=_to_dynamo(item_payload))
            else:
                loaded_records: list[dict[str, Any]] = []
                loaded_entries: list[MemoryEntry] = []
                for item in items:
                    inc_id = str(item.get("incident_id") or item.get("id"))
                    record = {
                        **item,
                        "incident_id": inc_id,
                        "vector": [float(v) for v in item.get("vector", [1.0, 1.0, 0.2, 0.0, 0.2])],
                    }
                    loaded_records.append(record)
                    loaded_entries.append(
                        MemoryEntry(
                            id=inc_id,
                            service=str(item["service"]),
                            symptom=str(item.get("symptom") or item.get("title") or inc_id),
                            cloudtrail_action=str(item["cloudtrail_action"]),
                            aws_cli_command=str(item["aws_cli_command"]),
                            success_rate=float(item.get("success_rate", 1.0)),
                            last_used=str(item.get("last_used", "recently")),
                            source=item.get("source", "cloudtrail_mined"),
                            distillation_mode=item.get("distillation_mode", "local_fallback"),
                        )
                    )
                loaded_entries.sort(key=lambda e: 0 if e.source == "causal_distillation" else 1)
                self._matching_records = loaded_records
                self._memory_entries = loaded_entries
                distilled_count = sum(1 for e in loaded_entries if e.source == "causal_distillation")
                self._total_indexed_actions = BASE_INDEXED_CLOUDTRAIL_ACTIONS + distilled_count

            self._dynamodb_connected = True
        except Exception:
            self._dynamodb_connected = False

        # 2. S3 Terraform snapshots
        sync_seed_snapshots_to_s3()

        # 3. Amazon Bedrock model access probe
        try:
            bedrock = build_boto3_client("bedrock", settings)
            bedrock.get_foundation_model(modelIdentifier=settings.bedrock_model_id)
            self._bedrock_connected = True
        except Exception:
            self._bedrock_connected = False

    def _persist_distilled_record_to_dynamodb(self, record: dict[str, Any], entry: MemoryEntry) -> None:
        settings = get_settings()
        if not settings.use_real_aws:
            return
        try:
            ddb_res = build_boto3_resource("dynamodb", settings)
            table = ddb_res.Table(settings.dynamodb_memory_table)
            item_payload = {
                **record,
                "id": entry.id,
                "symptom": entry.symptom,
                "distillation_mode": entry.distillation_mode,
            }
            table.put_item(Item=_to_dynamo(item_payload))
            self._dynamodb_connected = True
        except Exception:
            self._dynamodb_connected = False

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
            memory_records=self._matching_records,
        )
        drift_report = compute_drift_report(
            incident_id=incident_id,
            matched_incident_id=matched_record["incident_id"],
            base_similarity=similarity,
            historical_snapshot=matched_record["terraform_snapshot"],
            current_snapshot=get_current_terraform_snapshot(service),
            ast_diff=matched_record.get("ast_diff"),
            safety_verdict=matched_record.get("safety_verdict"),
            terraform_path=get_terraform_path(service),
            service=service,
        )
        params = matched_record["parameters"]
        sandbox_run = run_sandbox_verification(
            incident_id=incident_id,
            service=service,
            action_name=matched_record["cloudtrail_action"],
            parameters=params,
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

    def get_active_incident(self) -> Incident | None:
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

        pre_error_rate = target.kpis.error_rate_pct
        pre_latency_ms = target.kpis.p95_latency_ms

        entry, note, dist_mode = distill_incident_causality(target)
        if dist_mode == "bedrock_live":
            self._bedrock_connected = True
        target.status = "resolved"
        target.kpis.error_rate_pct = 0.08
        target.kpis.p95_latency_ms = 210
        target.resolved_by = operator_name
        target.resolved_at = datetime.now(timezone.utc).isoformat()
        target.distillation_note = note
        target.distillation_mode = dist_mode

        if not any(e.id == entry.id for e in self._memory_entries):
            self._memory_entries.insert(0, entry)
            self._total_indexed_actions += 1

        distilled_record = {
            "incident_id": target.id,
            "title": target.title,
            "service": target.service,
            "age_label": "just now",
            "vector": build_symptom_vector(target.service, pre_error_rate, pre_latency_ms),
            "cloudtrail_action": target.recommended_fix.action_name,
            "resolution_summary": target.recommended_fix.title,
            "description": target.recommended_fix.description,
            "aws_cli_command": target.recommended_fix.aws_cli_command,
            "parameters": dict(target.recommended_fix.parameters),
            "terraform_snapshot": get_current_terraform_snapshot(target.service),
            "ast_diff": target.drift_report.ast_diff,
            "safety_verdict": target.drift_report.safety_verdict,
            "success_rate": 1.0,
            "last_used": entry.last_used,
            "source": "causal_distillation",
        }
        if not any(r["incident_id"] == target.id for r in self._matching_records):
            self._matching_records.insert(0, distilled_record)
        self._persist_distilled_record_to_dynamodb(distilled_record, entry)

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

    def get_integrations_status(self) -> IntegrationsStatusResponse:
        settings = get_settings()
        s3_live = settings.use_real_aws and is_s3_connected()
        ddb_live = settings.use_real_aws and self._dynamodb_connected
        bedrock_live = settings.use_real_aws and self._bedrock_connected

        return IntegrationsStatusResponse(
            use_real_aws=settings.use_real_aws,
            region=settings.aws_region,
            bedrock=IntegrationServiceStatus(
                connected=bedrock_live,
                mode="aws_live" if bedrock_live else "local_fallback",
                label="Connected (AWS)" if bedrock_live else "Local Fallback",
                resource=settings.bedrock_model_id,
            ),
            dynamodb=IntegrationServiceStatus(
                connected=ddb_live,
                mode="aws_live" if ddb_live else "local_moto",
                label="Connected (AWS)" if ddb_live else "Local Moto Mode",
                resource=settings.dynamodb_memory_table,
            ),
            s3=IntegrationServiceStatus(
                connected=s3_live,
                mode="aws_live" if s3_live else "local_moto",
                label="Connected (AWS)" if s3_live else "Local Moto Mode",
                resource=settings.s3_terraform_bucket,
            ),
        )

    def get_telemetry(self) -> TelemetryResponse:
        if self._active_incident is None:
            # Baseline normal healthy telemetry
            points = [
                TelemetryPoint(t=t, latency_ms=lat, error_rate_pct=err)
                for t, lat, err in zip(TIME_LABELS, LATENCY_RESOLVED_POINTS, ERROR_RESOLVED_POINTS)
            ]
            return TelemetryResponse(
                service="all-microservices",
                region=get_settings().aws_region,
                status="resolved",
                points=points,
                latency_svg_points=LATENCY_SVG_RESOLVED,
                error_svg_points=ERROR_SVG_RESOLVED,
            )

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
_store_lock = threading.Lock()


def get_store() -> MissionControlStore:
    global _store
    if _store is None:
        with _store_lock:
            if _store is None:
                _store = MissionControlStore()
    return _store


def reset_store() -> MissionControlStore:
    global _store
    with _store_lock:
        _store = MissionControlStore()
        return _store
