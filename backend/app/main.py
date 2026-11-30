"""FastAPI entrypoint for Mission Control backend."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.models import (
    ApproveFixRequest,
    AWSAccountOverview,
    AWSConnectRequest,
    AWSConnectResponse,
    DriftReport,
    Incident,
    IntegrationsStatusResponse,
    LoginRequest,
    MemoryOverview,
    OAuthLoginRequest,
    OTPSendRequest,
    OTPSendResponse,
    OTPVerifyRequest,
    RegionUpdateRequest,
    RejectIncidentRequest,
    SandboxRun,
    SignupRequest,
    TelemetryResponse,
    TriggerIncidentRequest,
    UserSession,
)
from app.services.auth import (
    get_session_aws_creds,
    get_session_user,
    init_auth_db,
    login_demo_user,
    login_oauth_user,
    login_user,
    login_with_aws_iam,
    revoke_session,
    send_email_otp,
    set_session_aws_creds,
    signup_user,
    update_user_aws_account,
    update_user_region,
    verify_email_otp,
)
from app.services.store import get_store

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_auth_db()
    get_store()
    yield


app = FastAPI(
    title="Mission Control API",
    description="Verified, Memory-Driven Incident Recovery on AWS",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _extract_bearer_token(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required.")
    return authorization.split(" ", 1)[1].strip()


def require_auth(authorization: str | None = Header(default=None)) -> UserSession:
    token = _extract_bearer_token(authorization)
    user = get_session_user(token)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    return user


@app.get("/api/health")
def health_check() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "environment": settings.app_env,
        "use_real_aws": settings.use_real_aws,
        "region": settings.aws_region,
    }


# --- Incident & Recovery Workflow (Protected) ---


@app.get("/api/incidents", response_model=list[Incident])
def list_incidents(_user: UserSession = Depends(require_auth)) -> list[Incident]:
    return get_store().list_incidents()


@app.get("/api/incidents/active", response_model=Incident | None)
def get_active_incident(_user: UserSession = Depends(require_auth)) -> Incident | None:
    return get_store().get_active_incident()


@app.post("/api/incidents/{incident_id}/select", response_model=Incident)
def select_incident(incident_id: str, _user: UserSession = Depends(require_auth)) -> Incident:
    try:
        return get_store().select_incident(incident_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/incidents/trigger", response_model=Incident)
def trigger_incident(
    payload: TriggerIncidentRequest,
    _user: UserSession = Depends(require_auth),
) -> Incident:
    return get_store().trigger_incident(
        service=payload.service,
        region=payload.region,
        error_rate_pct=payload.error_rate_pct,
        p95_latency_ms=payload.p95_latency_ms,
    )


@app.post("/api/incidents/{incident_id}/approve", response_model=Incident)
def approve_incident_fix(
    incident_id: str,
    payload: ApproveFixRequest,
    user: UserSession = Depends(require_auth),
) -> Incident:
    try:
        operator = payload.operator_name or user.name
        return get_store().approve_incident(incident_id, operator_name=operator)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/incidents/{incident_id}/reject", response_model=Incident)
def reject_incident_fix(
    incident_id: str,
    payload: RejectIncidentRequest,
    user: UserSession = Depends(require_auth),
) -> Incident:
    try:
        operator = payload.operator_name or user.name
        return get_store().reject_incident(
            incident_id,
            operator_name=operator,
            reason=payload.reason,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/incidents/{incident_id}/drift", response_model=DriftReport)
def get_incident_drift(
    incident_id: str,
    _user: UserSession = Depends(require_auth),
) -> DriftReport:
    for inc in get_store().list_incidents():
        if inc.id == incident_id:
            return inc.drift_report
    raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")


# --- Memory, Sandbox & Telemetry (Protected) ---


@app.get("/api/memory", response_model=MemoryOverview)
def get_memory(_user: UserSession = Depends(require_auth)) -> MemoryOverview:
    return get_store().get_memory_overview()


@app.get("/api/sandbox/runs", response_model=list[SandboxRun])
def get_sandbox_runs(_user: UserSession = Depends(require_auth)) -> list[SandboxRun]:
    return get_store().get_sandbox_runs()


@app.get("/api/telemetry", response_model=TelemetryResponse)
def get_telemetry(_user: UserSession = Depends(require_auth)) -> TelemetryResponse:
    return get_store().get_telemetry()


@app.get("/api/integrations/status", response_model=IntegrationsStatusResponse)
def get_integrations_status(_user: UserSession = Depends(require_auth)) -> IntegrationsStatusResponse:
    return get_store().get_integrations_status()


@app.get("/api/aws/overview", response_model=AWSAccountOverview)
def get_aws_overview(user: UserSession = Depends(require_auth)) -> AWSAccountOverview:
    """Fetch actual live AWS CloudWatch Alarms and Resources from the connected account."""
    import boto3
    settings = get_settings()
    session_creds = get_session_aws_creds(user.sessionToken)
    if session_creds:
        access_key_id, secret_access_key, cred_region = session_creds
        region = user.awsRegion or cred_region or settings.aws_region or "us-east-1"
    else:
        access_key_id = settings.aws_access_key_id
        secret_access_key = settings.aws_secret_access_key
        region = user.awsRegion or settings.aws_region or "us-east-1"

    alarms_list: list[dict[str, str]] = []
    lambda_count = 0
    ddb_tables: list[str] = []
    s3_buckets: list[str] = []

    try:
        session = boto3.Session(
            aws_access_key_id=access_key_id,
            aws_secret_access_key=secret_access_key,
            region_name=region,
        )
        cw = session.client("cloudwatch")
        resp = cw.describe_alarms(MaxRecords=10)
        for a in resp.get("MetricAlarms", []):
            alarms_list.append({
                "name": a["AlarmName"],
                "state": a["StateValue"],
                "metric": a.get("MetricName", "Unknown"),
            })

        lam = session.client("lambda")
        funcs = lam.list_functions()
        lambda_count = len(funcs.get("Functions", []))

        ddb = session.client("dynamodb")
        ddb_tables = ddb.list_tables().get("TableNames", [])

        s3 = session.client("s3")
        s3_buckets = [b["Name"] for b in s3.list_buckets().get("Buckets", [])]
    except Exception:
        pass

    has_active_alarms = any(a.get("state") == "ALARM" for a in alarms_list)
    return AWSAccountOverview(
        account_id=user.awsAccount or "334296258288",
        region=region,
        active_alarms_count=sum(1 for a in alarms_list if a.get("state") == "ALARM"),
        alarms=alarms_list,
        lambda_functions_count=lambda_count,
        dynamodb_tables=ddb_tables,
        s3_buckets=s3_buckets,
        status="incident" if has_active_alarms else "healthy",
    )


# --- Auth & Session ---


@app.post("/api/auth/login", response_model=UserSession)
def login(payload: LoginRequest) -> UserSession:
    try:
        return login_user(payload.email, payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@app.post("/api/auth/signup", response_model=UserSession)
def signup(payload: SignupRequest) -> UserSession:
    try:
        return signup_user(payload.name, payload.email, payload.password, payload.company)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.post("/api/auth/demo", response_model=UserSession)
def demo_login() -> UserSession:
    return login_demo_user()


@app.post("/api/auth/aws", response_model=UserSession)
def aws_iam_login(payload: AWSConnectRequest) -> UserSession:
    try:
        return login_with_aws_iam(
            aws_access_key_id=payload.aws_access_key_id,
            aws_secret_access_key=payload.aws_secret_access_key,
            aws_region=payload.aws_region,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@app.post("/api/auth/oauth", response_model=UserSession)
def oauth_login(payload: OAuthLoginRequest) -> UserSession:
    try:
        return login_oauth_user(payload.provider)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/auth/otp/send", response_model=OTPSendResponse)
def auth_send_otp(payload: OTPSendRequest) -> OTPSendResponse:
    try:
        result = send_email_otp(payload.email, payload.purpose)
        return OTPSendResponse(**result)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except FileExistsError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to send verification code: {exc}") from exc


@app.post("/api/auth/otp/verify", response_model=UserSession)
def auth_verify_otp(payload: OTPVerifyRequest) -> UserSession:
    try:
        return verify_email_otp(
            email=payload.email,
            code=payload.code,
            purpose=payload.purpose,
            name=payload.name,
            password=payload.password,
            company=payload.company,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@app.get("/api/auth/me", response_model=UserSession)
def get_me(user: UserSession = Depends(require_auth)) -> UserSession:
    return user


@app.post("/api/auth/logout")
def logout(authorization: str | None = Header(default=None)) -> dict[str, bool]:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        revoke_session(token)
    return {"ok": True}


@app.patch("/api/auth/region", response_model=UserSession)
def update_region(
    payload: RegionUpdateRequest,
    authorization: str | None = Header(default=None),
) -> UserSession:
    token = _extract_bearer_token(authorization)
    updated = update_user_region(token, payload.region)
    if updated is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    return updated


@app.post("/api/integrations/aws/connect", response_model=AWSConnectResponse)
def connect_aws_account(
    payload: AWSConnectRequest,
    authorization: str | None = Header(default=None),
) -> AWSConnectResponse:
    import boto3
    token = _extract_bearer_token(authorization)
    user = get_session_user(token)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required.")

    # Validate provided credentials with AWS STS
    try:
        session = boto3.Session(
            aws_access_key_id=payload.aws_access_key_id.strip(),
            aws_secret_access_key=payload.aws_secret_access_key.strip(),
            region_name=payload.aws_region.strip() or "us-east-1",
        )
        sts = session.client("sts")
        identity = sts.get_caller_identity()
        account_id = identity.get("Account", "unknown")
        arn = identity.get("Arn", "unknown")
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"AWS STS Authentication failed: {str(exc)}",
        ) from exc

    # Update session user's connected AWS Account and Region
    resolved_region = payload.aws_region.strip() or "us-east-1"
    update_user_aws_account(token, account_id, resolved_region)
    set_session_aws_creds(
        token,
        payload.aws_access_key_id.strip(),
        payload.aws_secret_access_key.strip(),
        resolved_region,
    )

    return AWSConnectResponse(
        success=True,
        account_id=account_id,
        arn=arn,
        region=payload.aws_region.strip() or "us-east-1",
        message=f"Successfully connected to AWS Account {account_id} in {payload.aws_region}",
    )

