"""API and service integration tests for Mission Control backend."""

from fastapi.testclient import TestClient

from app.main import app
from app.services.auth import init_auth_db
from app.services.store import reset_store


def setup_function() -> None:
    init_auth_db()
    reset_store()


client = TestClient(app)


def _auth_headers() -> dict[str, str]:
    demo_resp = client.post("/api/auth/demo")
    assert demo_resp.status_code == 200
    token = demo_resp.json()["sessionToken"]
    return {"Authorization": f"Bearer {token}"}


def test_health_check() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["use_real_aws"] is False


def test_protected_routes_require_auth() -> None:
    assert client.get("/api/incidents/active").status_code == 401
    assert client.get("/api/memory").status_code == 401
    assert client.get("/api/auth/me").status_code == 401


def test_signup_login_me_and_logout_flow() -> None:
    import uuid

    unique_email = f"sre_{uuid.uuid4().hex[:6]}@acme.io"
    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "name": "Jane Doe",
            "email": unique_email,
            "password": "StrongPassword123!",
            "company": "Acme Cloud",
        },
    )
    assert signup_resp.status_code == 200
    token = signup_resp.json()["sessionToken"]

    # Duplicate email rejected
    dup_resp = client.post(
        "/api/auth/signup",
        json={
            "name": "Jane Doe",
            "email": unique_email,
            "password": "StrongPassword123!",
            "company": "Acme Cloud",
        },
    )
    assert dup_resp.status_code == 409

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": unique_email, "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Valid /api/auth/me
    me_resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == unique_email

    # Logout revokes token
    client.post("/api/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_active_incident_and_drift_and_sandbox() -> None:
    headers = _auth_headers()
    resp = client.get("/api/incidents/active", headers=headers)
    assert resp.status_code == 200
    inc = resp.json()
    assert inc["id"] == "INC-2041"
    assert inc["status"] == "incident"
    assert inc["past_match"]["incident_id"] == "INC-1187"
    assert 0.8 <= inc["past_match"]["similarity"] <= 0.99
    assert inc["drift_report"]["drift_penalty"] > 0
    assert inc["drift_report"]["final_confidence"] < inc["past_match"]["similarity"]
    assert inc["sandbox_run"]["badge"] == "VERIFIED_SAFE"
    assert inc["sandbox_run"]["passed_count"] == 3
    assert inc["sandbox_run"]["total_count"] == 3


def test_approve_incident_resolves_and_updates_memory_and_telemetry() -> None:
    headers = _auth_headers()
    mem_before = client.get("/api/memory", headers=headers).json()
    count_before = mem_before["total_indexed_actions"]

    approve_resp = client.post(
        "/api/incidents/INC-2041/approve",
        json={"operator_name": "Alex Rivers"},
        headers=headers,
    )
    assert approve_resp.status_code == 200
    resolved = approve_resp.json()
    assert resolved["status"] == "resolved"
    assert resolved["resolved_by"] == "Alex Rivers"
    assert resolved["kpis"]["error_rate_pct"] == 0.08
    assert resolved["kpis"]["p95_latency_ms"] == 210
    assert "Causal Distillation" in resolved["distillation_note"]

    mem_after = client.get("/api/memory", headers=headers).json()
    assert mem_after["total_indexed_actions"] == count_before + 1

    telemetry = client.get("/api/telemetry", headers=headers).json()
    assert telemetry["status"] == "resolved"
    assert telemetry["points"][-1]["latency_ms"] == 210


def test_trigger_new_incident_creates_fresh_id_and_sandbox_run() -> None:
    headers = _auth_headers()
    resp = client.post(
        "/api/incidents/trigger",
        json={
            "service": "payment-gateway",
            "region": "us-west-2",
            "error_rate_pct": 11.8,
            "p95_latency_ms": 3400,
        },
        headers=headers,
    )
    assert resp.status_code == 200
    inc = resp.json()
    assert inc["id"] == "INC-2042"
    assert inc["service"] == "payment-gateway"
    assert inc["region"] == "us-west-2"
    assert inc["status"] == "incident"
    assert inc["sandbox_run"]["badge"] == "VERIFIED_SAFE"

    all_inc = client.get("/api/incidents", headers=headers).json()
    assert len(all_inc) == 2

    runs = client.get("/api/sandbox/runs", headers=headers).json()
    assert len(runs) >= 2
