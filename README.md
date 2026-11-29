# Mission Control — Client Application

A modern SaaS web application implementing **Verified Incident Recovery on AWS** with real-world enterprise session workflows, authentication (Google Sign-In, GitHub SSO, Email & Password, Demo SRE), multi-region AWS management, and interactive incident simulation.

## 🚀 Key SaaS Features

### 1. Real-World Authentication & Session Management
- **Auth Provider (`src/context/AuthContext.tsx`)**:
  - Full session persistence in `localStorage` across page reloads.
  - User profile with avatar, name, work email, role (e.g., `Lead Platform SRE`), organization, and active AWS Account ID.
- **Sign In & Sign Up Modals (`src/components/AuthModal.tsx`)**:
  - **Continue with Google**: Realistic OAuth 2.0 handshake animation and instant profile creation.
  - **Continue with GitHub / SSO**: Enterprise developer identity provider.
  - **Work Email & Password**: Real-time password strength meter (Weak, Fair, Strong, Enterprise Grade).
  - **1-Click SRE Demo Login**: Instant access as Alex Rivers (Lead Platform SRE) for quick stakeholder evaluation.
- **User Profile Dropdown (`src/components/UserMenu.tsx`)**:
  - Displays user avatar, name, company, and connected AWS Account.
  - **AWS Region Switcher**: Toggle dynamically between `us-east-1`, `us-west-2`, `eu-west-1`, and `ap-southeast-1`.
  - Links to Console Settings, IAM Keys, and Sign Out action.
- **Console Settings & Credentials (`src/components/SettingsModal.tsx`)**:
  - Inspect active session token with copy button.
  - View IAM Role ARNs, CloudTrail Lake status (128 actions indexed), and Amazon Bedrock model endpoint.
- **Book a Demo Flow (`src/components/DemoModal.tsx`)**:
  - Tailored scheduling modal with team size and automated confirmation.

### 2. Marketing SaaS Landing Page
- **Hero & Interactive Incident Preview Card**:
  - Displays live incident `INC-2041` with the 4-stage pipeline: **ALERT**, **PAST MATCH**, **DRIFT DECAY**, and **SANDBOX**.
  - Interactive SVG telemetry chart with real-time error rate and p95 latency curves.
  - Live **"Approve and apply"** button directly in the hero that runs the synthetic sandbox verification and updates telemetry curves in real-time.
- **AWS Integration Stack Badges**:
  - Interactive badges for AWS CloudTrail, CloudWatch, EventBridge, Lambda, Amazon Bedrock, and Terraform with category tags and role descriptions.
- **4-Step Architecture Workflow ("How it works")**:
  - Interactive step cards with a live code trace inspector demonstrating CloudTrail matching, Terraform drift calculations, and Bedrock feedback loops.
- **Product Deep-Dive**:
  - **Recovery Memory**: Searchable CloudTrail actions with dynamic filter search.
  - **Confidence Decay**: Interactive slider where you can drag Terraform drift from 0% to 60% and watch the formula recalculate live: `Base Match * (1 - Drift) = Score`.
  - **Sandbox Verification**: Interactive synthetic test runner with real-time pass/fail checks.
- **Comparison Table**:
  - Side-by-side comparison matrix contrasting static runbooks and AI chatbots against Mission Control.

### 3. Live Incident Recovery Dashboard
- **Dark Mode Command Center (`#0B0D12` / `#12151C`)**:
  - Sidebar with active incident badges, Memory Graph, Drift & Confidence, and CloudTrail memory counter.
  - Header with breadcrumbs, incident status pills, AWS region indicator, and user menu.
  - 4 Key Metrics: Error rate, p95 latency, Past match similarity, Confidence after drift.
  - Causal incident DAG graph with animated SVG signal pulses.
  - Live service health telemetry chart with fault-injection and recovery markers.
  - **"Break mock service"**: Simulates a live CloudWatch 5xx alarm breach, spikes latency to 2.8s and error rate to 14.2%.
  - **"Approve and apply verified fix"**: Validates the fix in an isolated sandbox, applies `aws lambda put-function-concurrency 120`, returns telemetry back to healthy baselines (0.08% errors, 210ms latency), and marks the incident resolved with operator audit attribution.
  - **"Inspect AST Diff"**: Opens a modal showing the exact Terraform HCL diffs and confidence decay math.

## 🛠️ Getting Started

```bash
cd client

# 1. Start the interactive local development server (http://localhost:3000)
npm run dev

# 2. Build the production bundle
npm run build

# 3. Preview the production build locally
npm run preview
```
