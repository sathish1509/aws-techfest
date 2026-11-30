"""Causal Distillation Lambda service: distills resolved incidents into memory via Bedrock or local fallback."""

from datetime import datetime, timezone
from typing import Literal

from app.config import get_settings
from app.models import Incident, MemoryEntry
from app.services.aws_clients import build_boto3_client


def distill_incident_causality(incident: Incident) -> tuple[MemoryEntry, str, Literal["bedrock_live", "local_fallback"]]:
    """Extract cause-and-effect from CloudTrail/CloudWatch data and create a new memory entry."""
    settings = get_settings()
    mode: Literal["bedrock_live", "local_fallback"] = "local_fallback"

    if settings.use_real_aws:
        try:
            bedrock = build_boto3_client("bedrock-runtime", settings)
            prompt = (
                f"Distill root cause and verified recovery for incident {incident.id} "
                f"on service {incident.service}. Fix applied: {incident.recommended_fix.title}. "
                f"Confidence after drift: {incident.drift_report.final_confidence}. "
                f"Return one concise SRE post-incident summary sentence."
            )
            response = bedrock.converse(
                modelId=settings.bedrock_model_id,
                messages=[{"role": "user", "content": [{"text": prompt}]}],
                inferenceConfig={"maxTokens": 120, "temperature": 0.2},
            )
            note = response["output"]["message"]["content"][0]["text"].strip()
            if not note:
                note = _local_distillation_note(incident)
            else:
                mode = "bedrock_live"
        except Exception:
            note = _local_distillation_note(incident)
    else:
        note = _local_distillation_note(incident)

    entry = MemoryEntry(
        id=incident.id,
        service=incident.service,
        symptom=f"{incident.title} (error {incident.kpis.error_rate_pct}%)",
        cloudtrail_action=incident.recommended_fix.action_name,
        aws_cli_command=incident.recommended_fix.aws_cli_command,
        success_rate=1.0,
        last_used=datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        source="causal_distillation",
        distillation_mode=mode,
    )
    return entry, note, mode


def _local_distillation_note(incident: Incident) -> str:
    return (
        f"Causal Distillation updated memory: {incident.service} 5xx spike "
        f"resolved via {incident.recommended_fix.action_name} "
        f"(confidence {incident.drift_report.final_confidence}, sandbox {incident.sandbox_run.passed_count}/{incident.sandbox_run.total_count})."
    )
