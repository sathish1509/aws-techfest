"""Pydantic models for incidents, drift, sandbox verification, telemetry, and auth."""

from typing import Literal
from pydantic import BaseModel, Field


IncidentStatus = Literal["incident", "verifying", "resolved", "escalated"]


class DriftChange(BaseModel):
    symbol: Literal["~", "+", "-"]
    summary: str
    weight: float


class DriftReport(BaseModel):
    incident_id: str
    matched_incident_id: str
    terraform_path: str = "modules/checkout/main.tf"
    base_similarity: float
    drift_penalty: float
    final_confidence: float
    safe_threshold: float = 0.65
    is_above_threshold: bool
    changes: list[DriftChange]
    ast_diff: str
    safety_verdict: str
    deepdiff_summary: dict[str, int] = Field(default_factory=dict)


class SandboxCheck(BaseModel):
    name: str
    passed: bool
    detail: str


class SandboxRun(BaseModel):
    run_id: str
    incident_id: str
    badge: Literal["VERIFIED_SAFE", "UNVERIFIED"]
    passed_count: int
    total_count: int
    duration_ms: int
    engine: str
    checks: list[SandboxCheck]
    executed_at: str


class RecommendedFix(BaseModel):
    title: str
    description: str
    aws_cli_command: str
    target_service: str
    action_name: str
    parameters: dict[str, str | int]


class PastMatch(BaseModel):
    incident_id: str
    title: str
    age_label: str
    similarity: float
    cloudtrail_action: str
    resolution_summary: str


class IncidentKPIs(BaseModel):
    error_rate_pct: float
    error_threshold_pct: float = 5.0
    p95_latency_ms: int
    latency_baseline_ms: int = 240


class Incident(BaseModel):
    id: str
    title: str
    service: str
    alarm_name: str
    region: str
    status: IncidentStatus
    kpis: IncidentKPIs
    past_match: PastMatch
    drift_report: DriftReport
    sandbox_run: SandboxRun
    recommended_fix: RecommendedFix
    resolved_by: str | None = None
    resolved_at: str | None = None
    distillation_note: str | None = None
    distillation_mode: Literal["bedrock_live", "local_fallback"] | None = None


class MemoryEntry(BaseModel):
    id: str
    service: str
    symptom: str
    cloudtrail_action: str
    aws_cli_command: str
    success_rate: float
    last_used: str
    source: Literal["cloudtrail_mined", "causal_distillation"] = "cloudtrail_mined"
    distillation_mode: Literal["bedrock_live", "local_fallback"] = "local_fallback"


class IntegrationServiceStatus(BaseModel):
    connected: bool
    mode: Literal["aws_live", "local_moto", "local_fallback"]
    label: str
    resource: str


class IntegrationsStatusResponse(BaseModel):
    use_real_aws: bool
    region: str
    bedrock: IntegrationServiceStatus
    dynamodb: IntegrationServiceStatus
    s3: IntegrationServiceStatus


class MemoryOverview(BaseModel):
    total_indexed_actions: int
    entries: list[MemoryEntry]


class TelemetryPoint(BaseModel):
    t: str
    latency_ms: int
    error_rate_pct: float


class TelemetryResponse(BaseModel):
    service: str
    region: str
    status: IncidentStatus
    points: list[TelemetryPoint]
    latency_svg_points: str
    error_svg_points: str


class TriggerIncidentRequest(BaseModel):
    service: str = "checkout-api"
    region: str = "us-east-1"
    error_rate_pct: float = 14.2
    p95_latency_ms: int = 2800


class ApproveFixRequest(BaseModel):
    operator_name: str = "On-Call SRE"


class RejectIncidentRequest(BaseModel):
    reason: str = "Escalated to Tier 3 on-call SRE"
    operator_name: str = "On-Call SRE"


class LoginRequest(BaseModel):
    email: str
    password: str


class OAuthLoginRequest(BaseModel):
    provider: Literal["github"]


class OTPSendRequest(BaseModel):
    email: str
    purpose: Literal["signin", "signup"] = "signin"


class OTPSendResponse(BaseModel):
    success: bool
    email: str
    expires_in_seconds: int
    delivery_mode: Literal["smtp", "aws_ses", "dev_preview"]
    message: str
    dev_otp: str | None = None


class OTPVerifyRequest(BaseModel):
    email: str
    code: str
    purpose: Literal["signin", "signup"] = "signin"
    name: str | None = None
    password: str | None = None
    company: str | None = None


class SignupRequest(BaseModel):
    name: str
    email: str
    password: str
    company: str = ""


class RegionUpdateRequest(BaseModel):
    region: str


class AWSConnectRequest(BaseModel):
    aws_region: str = "us-east-1"
    aws_access_key_id: str
    aws_secret_access_key: str
    role_arn: str | None = None


class AWSConnectResponse(BaseModel):
    success: bool
    account_id: str
    arn: str
    region: str
    message: str


class AWSAccountOverview(BaseModel):
    account_id: str
    region: str
    active_alarms_count: int
    alarms: list[dict[str, str]]
    lambda_functions_count: int
    dynamodb_tables: list[str]
    s3_buckets: list[str]
    status: Literal["healthy", "incident"]


class UserSession(BaseModel):
    id: str
    name: str
    email: str
    avatar: str
    role: str
    company: str
    awsAccount: str
    awsRegion: str
    authProvider: Literal["aws_iam", "email", "github", "demo"]
    sessionToken: str
    loginTime: str
