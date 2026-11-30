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
    assert inc["drift_report"]["terraform_path"] == "modules/checkout/main.tf"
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


def test_oauth_login_issues_valid_backend_session() -> None:
    for provider in ("google", "github"):
        resp = client.post("/api/auth/oauth", json={"provider": provider})
        assert resp.status_code == 200
        data = resp.json()
        assert data["authProvider"] == provider
        token = data["sessionToken"]
        active = client.get("/api/incidents/active", headers={"Authorization": f"Bearer {token}"})
        assert active.status_code == 200


def test_concurrent_dashboard_load_after_oauth_login() -> None:
    import concurrent.futures
    import app.services.store as store_module

    # Simulate cold-start server where Dashboard fires all 5 fetches in Promise.all
    store_module._store = None

    oauth_resp = client.post("/api/auth/oauth", json={"provider": "google"})
    assert oauth_resp.status_code == 200
    token = oauth_resp.json()["sessionToken"]
    headers = {"Authorization": f"Bearer {token}"}

    endpoints = [
        "/api/incidents",
        "/api/incidents/active",
        "/api/memory",
        "/api/sandbox/runs",
        "/api/telemetry",
    ]
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        responses = list(executor.map(lambda ep: client.get(ep, headers=headers), endpoints))

    for ep, resp in zip(endpoints, responses):
        assert resp.status_code == 200, f"{ep} failed with {resp.status_code}: {resp.text}"


def test_service_specific_sandbox_and_drift_reports() -> None:
    headers = _auth_headers()

    pg_resp = client.post(
        "/api/incidents/trigger",
        json={
            "service": "payment-gateway",
            "region": "us-east-1",
            "error_rate_pct": 10.8,
            "p95_latency_ms": 3300,
        },
        headers=headers,
    ).json()
    assert pg_resp["past_match"]["incident_id"] == "INC-1042"
    assert pg_resp["drift_report"]["terraform_path"] == "modules/payment/main.tf"
    assert pg_resp["sandbox_run"]["badge"] == "VERIFIED_SAFE"
    assert "max_connections" in pg_resp["sandbox_run"]["checks"][1]["detail"]
    assert "payment_db" in pg_resp["drift_report"]["ast_diff"]

    inv_resp = client.post(
        "/api/incidents/trigger",
        json={
            "service": "inventory-sync",
            "region": "us-east-1",
            "error_rate_pct": 7.4,
            "p95_latency_ms": 1450,
        },
        headers=headers,
    ).json()
    assert inv_resp["past_match"]["incident_id"] == "INC-0985"
    assert inv_resp["drift_report"]["terraform_path"] == "modules/inventory/main.tf"
    assert inv_resp["sandbox_run"]["badge"] == "VERIFIED_SAFE"
    assert "SQS DLQ redrive" in inv_resp["sandbox_run"]["checks"][1]["detail"]
    assert "inventory_dlq" in inv_resp["drift_report"]["ast_diff"]


def test_causal_distillation_self_learning_loop_and_reject() -> None:
    headers = _auth_headers()

    approve_resp = client.post(
        "/api/incidents/INC-2041/approve",
        json={"operator_name": "Alex Rivers"},
        headers=headers,
    )
    assert approve_resp.status_code == 200

    # Repeat checkout-api outage should match newly distilled INC-2041 with zero drift
    repeat_inc = client.post(
        "/api/incidents/trigger",
        json={
            "service": "checkout-api",
            "region": "us-east-1",
            "error_rate_pct": 14.2,
            "p95_latency_ms": 2800,
        },
        headers=headers,
    ).json()
    assert repeat_inc["past_match"]["incident_id"] == "INC-2041"
    assert repeat_inc["drift_report"]["drift_penalty"] == 0.0

    # Escalate the new incident
    rej_resp = client.post(
        f"/api/incidents/{repeat_inc['id']}/reject",
        json={"operator_name": "Alex Rivers", "reason": "Needs manual review"},
        headers=headers,
    )
    assert rej_resp.status_code == 200
    assert rej_resp.json()["status"] == "escalated"


def test_integrations_status_local_mode() -> None:
    headers = _auth_headers()
    resp = client.get("/api/integrations/status", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["use_real_aws"] is False
    assert data["bedrock"]["connected"] is False
    assert data["bedrock"]["label"] == "Local Fallback"
    assert data["dynamodb"]["connected"] is False
    assert data["dynamodb"]["label"] == "Local Moto Mode"
    assert data["s3"]["connected"] is False
    assert data["s3"]["label"] == "Local Moto Mode"


def test_real_aws_mode_dynamodb_s3_and_bedrock_with_moto(monkeypatch) -> None:
    import boto3
    from moto import mock_aws
    from app.config import get_settings
    from app.services.store import MissionControlStore

    settings = get_settings()
    monkeypatch.setattr(settings, "use_real_aws", True)
    monkeypatch.setattr(settings, "aws_access_key_id", "test-key")
    monkeypatch.setattr(settings, "aws_secret_access_key", "test-secret")

    with mock_aws():
        # Stub bedrock-runtime & bedrock control plane on build_boto3_client
        import app.services.distillation as dist_mod
        import app.services.store as store_mod
        from app.services.aws_clients import build_boto3_client as orig_client

        class FakeBedrock:
            def get_foundation_model(self, **_kwargs):
                return {"modelDetails": {"modelId": settings.bedrock_model_id}}

            def converse(self, **_kwargs):
                return {
                    "output": {
                        "message": {
                            "content": [{"text": "Bedrock live summary: concurrency raised to 120."}]
                        }
                    }
                }

        def fake_client(service_name, cfg):
            if service_name in ("bedrock", "bedrock-runtime"):
                return FakeBedrock()
            return orig_client(service_name, cfg)

        monkeypatch.setattr(dist_mod, "build_boto3_client", fake_client)
        monkeypatch.setattr(store_mod, "build_boto3_client", fake_client)

        store = MissionControlStore()
        status = store.get_integrations_status()
        assert status.dynamodb.connected is True
        assert status.s3.connected is True
        assert status.bedrock.connected is True

        # Verify S3 seeded snapshots
        s3 = boto3.client("s3", region_name=settings.aws_region)
        obj = s3.get_object(Bucket=settings.s3_terraform_bucket, Key="snapshots/current/checkout-api.json")
        assert b"checkout_api" in obj["Body"].read()

        # Approve INC-2041 -> persists to DynamoDB & uses Bedrock Live
        resolved = store.approve_incident("INC-2041", "Sarah Chen")
        assert resolved.distillation_mode == "bedrock_live"
        assert "Bedrock live summary" in (resolved.distillation_note or "")

        # Re-hydrate fresh store from DynamoDB -> INC-2041 should be restored
        rehydrated = MissionControlStore()
        ids = [e.id for e in rehydrated.get_memory_overview().entries]
        assert "INC-2041" in ids
