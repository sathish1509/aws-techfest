# Mission Control — Verified, Memory-Driven Incident Recovery on AWS

Prototype for AWS Techfest: mines real recovery actions from CloudTrail, discounts confidence based on Terraform infrastructure drift (`Confidence Decay Score`), verifies fixes in an isolated AWS sandbox (`moto`), and distills resolved incidents back into memory.

## Project Structure

```text
TechFest-Campus_to_Cloud/
├── frontend/          # React 19 + Vite + Tailwind CSS "Mission Control" UI
├── backend/           # Python FastAPI backend (Matcher, Drift, Moto Sandbox, Distillation)
├── infra/             # Sample Terraform modules & historical state snapshots
└── AWS_Techfest_Project_Brief.docx
```

## Quick Start

### 1. Start the Backend (`uv`)
```powershell
cd backend
$env:PYTHONPATH = "."
uv run --no-project --with fastapi --with "uvicorn[standard]" --with pydantic-settings --with numpy --with boto3 --with moto --with python-dotenv python -m uvicorn app.main:app --reload --port 8000
```
API docs: `http://localhost:8000/docs`

### 2. Start the Frontend (`pnpm`)
```powershell
cd frontend
pnpm dev
```
App URL: `http://localhost:3000` (Vite proxies `/api/*` to `http://127.0.0.1:8000`).

### 3. Run Backend Tests
```powershell
cd backend
$env:PYTHONPATH = "."
uv run --no-project --with pytest --with httpx --with fastapi --with pydantic-settings --with numpy --with boto3 --with moto --with python-dotenv python -m pytest -v
```

### 4. Connecting Real AWS Credentials (Optional)
Copy `backend/.env.example` to `backend/.env`, set `USE_REAL_AWS=true`, and provide `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_REGION`. Without credentials, the backend runs 100% locally using `moto` (in-memory AWS) and deterministic Causal Distillation.
