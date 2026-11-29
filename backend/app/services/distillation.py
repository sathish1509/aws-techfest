"""Causal Distillation Lambda service: distills resolved incidents into memory via Bedrock or local fallback."""

import json
from datetime import datetime, timezone

import boto3

from app.config import get_settings
from app.models import Incident, MemoryEntry


def distill_incident_causality(incident: Incident) -> tuple[MemoryEntry, str]:
    """Extract cause-and-effect from CloudTrail/CloudWatch data and create a new memory entry."""
    settings = get_settings()

    if settings.use_real_aws and settings.aws_access_key_id and settings.aws_secret_access_key:
        try:
            bedrock = boto3.client("bedrock-runtime", region_name=settings.aws_region)
            prompt = (
                f"Distill root cause and verified recovery for incident {incident.id} "
                f"on service {incident.service}. Fix applied: {incident.recommended_fix.title}. "
                f"Return one concise sentence."
            )
            body = json.dumps(
                {
                    "anthropic_version": "bedrock-2023-05-31",
                    "max_tokens": 120,
                    "messages": [{"role": "user", "content": prompt}],
                }
            )
            response = bedrock.invoke_model(modelId=settings.bedrock_model_id, body=body)
            payload = json.loads(response["body"].read())
            note = payload["content"][0]["text"].strip()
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
    )
    return entry, note


def _local_distillation_note(incident: Incident) -> str:
    return (
        f"Causal Distillation updated DynamoDB memory: {incident.service} 5xx spike "
        f"resolved via {incident.recommended_fix.action_name} "
        f"(confidence {incident.drift_report.final_confidence}, sandbox {incident.sandbox_run.passed_count}/{incident.sandbox_run.total_count})."
    )
