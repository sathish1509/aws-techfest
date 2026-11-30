# Mission Control — Verified, Memory-Driven Incident Recovery on AWS

Mission Control is an AWS Techfest prototype that automates cloud incident recovery with safety guarantees. When a service alarm fires, the system mines real recovery actions from **AWS CloudTrail**, discounts historical confidence based on **Terraform infrastructure drift** (*Confidence Decay Score*), verifies the fix in an isolated **AWS sandbox (`moto`)**, and presents it for **one-click human approval** before distilling the outcome back into memory.

---

## Introduction Video

<video src="./Video%20Project%20with%20Audio.mp4" autoplay muted loop playsinline controls width="100%">
  Your browser does not support embedded videos.
</video>

> If the embedded player does not render in your viewer, [watch or download the introduction video](./Video%20Project%20with%20Audio.mp4).

---

## Project Structure

```text
TechFest-Campus_to_Cloud/
├── frontend/                         # React 19 + Vite + Tailwind CSS ("Mission Control" UI)
├── backend/                          # Python FastAPI backend (Matcher, Drift, Sandbox, Distillation, Auth)
├── infra/                            # Sample Terraform configurations & historical state snapshots
├── docker-compose.yml                # One-command containerized setup for frontend & backend
└── AWS_Techfest_Project_Brief.docx   # Original project specification & judge Q&A brief
```

---

## Getting Started

Choose **Option A** if you want zero local language/dependency setup, or **Option B** if you prefer running the frontend and backend natively for active development.

---

### Option A: Docker Compose (Recommended for Teammates)

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

1. **Clone the repository and start both services:**

   ```bash
   git clone <your-repo-url>
   cd TechFest-Campus_to_Cloud
   docker compose up --build
   ```

2. **Access the application:**
   - **Mission Control UI:** `http://localhost:3000`
   - **Backend API Docs (Swagger):** `http://localhost:8000/docs`

3. **Stop the containers:**

   ```bash
   docker compose down
   ```

---

### Option B: Local Development Setup (`uv` + `pnpm`)

**Prerequisites:**
- [Node.js](https://nodejs.org/) (v20+) and `pnpm` (`npm install -g pnpm`)
- [`uv`](https://docs.astral.sh/uv/) (automatically manages Python 3.12 and backend packages)

#### 1. Configure Environment Variables

Copy the example environment file before starting the backend:

- **macOS / Linux:**
  ```bash
  cp backend/.env.example backend/.env
  ```
- **Windows (PowerShell):**
  ```powershell
  Copy-Item backend\.env.example backend\.env
  ```

> By default, `USE_REAL_AWS=false`, so the backend runs **100% locally** using `moto` (in-memory AWS mock) and deterministic Causal Distillation.

---

#### 2. Start the Backend (`backend/`)

- **macOS / Linux:**
  ```bash
  cd backend
  uv sync
  PYTHONPATH=. uv run uvicorn app.main:app --reload --port 8000
  ```

- **Windows (PowerShell):**
  ```powershell
  cd backend
  uv sync
  $env:PYTHONPATH = "."
  uv run uvicorn app.main:app --reload --port 8000
  ```

- **Windows Workaround (if Smart App Control blocks `.venv\Scripts\python.exe` with `os error 4551`):**
  ```powershell
  cd backend
  $env:PYTHONPATH = "."
  uv run --no-project --with fastapi --with "uvicorn[standard]" --with pydantic-settings --with numpy --with deepdiff --with boto3 --with moto --with python-dotenv python -m uvicorn app.main:app --reload --port 8000
  ```

Backend runs at `http://localhost:8000` (API docs at `http://localhost:8000/docs`).

---

#### 3. Start the Frontend (`frontend/`)

Open a second terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

Frontend runs at `http://localhost:3000` (Vite proxies all `/api/*` requests to `http://127.0.0.1:8000`).

---

## Running Tests & Builds

### Backend Test Suite (`pytest`)

- **Standard (`uv sync` environment):**
  ```bash
  cd backend
  PYTHONPATH=. uv run pytest -v
  ```

- **Windows Smart App Control Workaround:**
  ```powershell
  cd backend
  $env:PYTHONPATH = "."
  uv run --no-project --with pytest --with httpx --with fastapi --with pydantic-settings --with numpy --with deepdiff --with boto3 --with moto --with python-dotenv python -m pytest -v
  ```

### Frontend Production Build

```bash
cd frontend
pnpm build
```

---

## Connecting Real AWS Credentials (Optional)

To connect **Amazon Bedrock**, **DynamoDB**, and **S3** instead of the local `moto` sandbox and fallback:

1. Open `backend/.env` (never commit this file; it is ignored by `.gitignore`).
2. Update the following values:

   ```env
   USE_REAL_AWS=true
   AWS_REGION=us-east-1
   AWS_ACCESS_KEY_ID=<your-access-key>
   AWS_SECRET_ACCESS_KEY=<your-secret-key>
   ```

3. Restart the backend server.

---

## Architecture Workflow

1. **Trigger:** Select a service (`checkout-api`, `payment-gateway`, `inventory-sync`) and click **Break mock service** to simulate a CloudWatch 5xx alarm.
2. **Match & Drift Check:** The backend matches the incident against CloudTrail recovery history using **NumPy** cosine similarity and diffs Terraform snapshots to compute the **Confidence Decay Score**.
3. **Sandbox Proof:** An isolated **`moto`** AWS environment recreates the broken state, applies the historical fix, and issues a **`VERIFIED_SAFE` (`3/3`)** badge if health checks pass.
4. **Heal & Evolve:** Click **Approve and apply verified fix** to restore service telemetry and record the distilled causality back into **Memory**.
