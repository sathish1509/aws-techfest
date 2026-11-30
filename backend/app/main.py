"""FastAPI entrypoint for Mission Control backend."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.models import (
    ApproveFixRequest,
    DriftReport,
    Incident,
    IntegrationsStatusResponse,
    LoginRequest,
    MemoryOverview,
    OAuthLoginRequest,
    RegionUpdateRequest,
    RejectIncidentRequest,
    SandboxRun,
    SignupRequest,
    TelemetryResponse,
    TriggerIncidentRequest,
    UserSession,
)
from app.services.auth import (
    get_session_user,
    init_auth_db,
    login_demo_user,
    login_oauth_user,
    login_user,
    revoke_session,
    signup_user,
    update_user_region,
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


@app.get("/api/incidents/active", response_model=Incident)
def get_active_incident(_user: UserSession = Depends(require_auth)) -> Incident:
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


@app.post("/api/auth/oauth", response_model=UserSession)
def oauth_login(payload: OAuthLoginRequest) -> UserSession:
    try:
        return login_oauth_user(payload.provider)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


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
