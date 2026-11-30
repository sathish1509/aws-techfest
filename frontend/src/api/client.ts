export type IncidentStatus = 'incident' | 'verifying' | 'resolved' | 'escalated';

export interface DriftChange {
  symbol: '~' | '+' | '-';
  summary: string;
  weight: number;
}

export interface DriftReport {
  incident_id: string;
  matched_incident_id: string;
  terraform_path: string;
  base_similarity: number;
  drift_penalty: number;
  final_confidence: number;
  safe_threshold: number;
  is_above_threshold: boolean;
  changes: DriftChange[];
  ast_diff: string;
  safety_verdict: string;
  deepdiff_summary: Record<string, number>;
}

export interface SandboxCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface SandboxRun {
  run_id: string;
  incident_id: string;
  badge: 'VERIFIED_SAFE' | 'UNVERIFIED';
  passed_count: number;
  total_count: number;
  duration_ms: number;
  engine: string;
  checks: SandboxCheck[];
  executed_at: string;
}

export interface RecommendedFix {
  title: string;
  description: string;
  aws_cli_command: string;
  target_service: string;
  action_name: string;
  parameters: Record<string, string | number>;
}

export interface PastMatch {
  incident_id: string;
  title: string;
  age_label: string;
  similarity: number;
  cloudtrail_action: string;
  resolution_summary: string;
}

export interface IncidentKPIs {
  error_rate_pct: number;
  error_threshold_pct: number;
  p95_latency_ms: number;
  latency_baseline_ms: number;
}

export interface Incident {
  id: string;
  title: string;
  service: string;
  alarm_name: string;
  region: string;
  status: IncidentStatus;
  kpis: IncidentKPIs;
  past_match: PastMatch;
  drift_report: DriftReport;
  sandbox_run: SandboxRun;
  recommended_fix: RecommendedFix;
  resolved_by: string | null;
  resolved_at: string | null;
  distillation_note: string | null;
  distillation_mode?: 'bedrock_live' | 'local_fallback' | null;
}

export interface MemoryEntry {
  id: string;
  service: string;
  symptom: string;
  cloudtrail_action: string;
  aws_cli_command: string;
  success_rate: number;
  last_used: string;
  source: 'cloudtrail_mined' | 'causal_distillation';
  distillation_mode?: 'bedrock_live' | 'local_fallback';
}

export interface IntegrationServiceStatus {
  connected: boolean;
  mode: 'aws_live' | 'local_moto' | 'local_fallback';
  label: string;
  resource: string;
}

export interface IntegrationsStatusResponse {
  use_real_aws: boolean;
  region: string;
  bedrock: IntegrationServiceStatus;
  dynamodb: IntegrationServiceStatus;
  s3: IntegrationServiceStatus;
}

export interface AWSAccountOverview {
  account_id: string;
  region: string;
  active_alarms_count: number;
  alarms: Array<{ name: string; state: string; metric: string }>;
  lambda_functions_count: number;
  dynamodb_tables: string[];
  s3_buckets: string[];
  status: 'healthy' | 'incident';
}

export interface MemoryOverview {
  total_indexed_actions: number;
  entries: MemoryEntry[];
}

export interface TelemetryPoint {
  t: string;
  latency_ms: number;
  error_rate_pct: number;
}

export interface TelemetryResponse {
  service: string;
  region: string;
  status: IncidentStatus;
  points: TelemetryPoint[];
  latency_svg_points: string;
  error_svg_points: string;
}

const API_BASE = import.meta.env.VITE_API_URL || '';
const SESSION_STORAGE_KEY = 'mission_control_user_session';

function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { sessionToken?: string };
    return parsed?.sessionToken ?? null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const { headers: customHeaders, ...restInit } = init || {};
  const mergedHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders instanceof Headers
      ? Object.fromEntries(customHeaders.entries())
      : Array.isArray(customHeaders)
      ? Object.fromEntries(customHeaders)
      : customHeaders || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...restInit,
    headers: mergedHeaders,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

export const api = {
  listIncidents: () => request<Incident[]>('/api/incidents'),
  getActiveIncident: () => request<Incident>('/api/incidents/active'),
  selectIncident: (incidentId: string) =>
    request<Incident>(`/api/incidents/${encodeURIComponent(incidentId)}/select`, {
      method: 'POST',
    }),
  triggerIncident: (payload: { service?: string; region?: string; error_rate_pct?: number; p95_latency_ms?: number }) =>
    request<Incident>('/api/incidents/trigger', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  approveIncident: (incidentId: string, operatorName: string) =>
    request<Incident>(`/api/incidents/${encodeURIComponent(incidentId)}/approve`, {
      method: 'POST',
      body: JSON.stringify({ operator_name: operatorName }),
    }),
  rejectIncident: (incidentId: string, operatorName: string, reason?: string) =>
    request<Incident>(`/api/incidents/${encodeURIComponent(incidentId)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ operator_name: operatorName, reason: reason || 'Escalated to Tier 3 on-call SRE' }),
    }),
  getMemory: () => request<MemoryOverview>('/api/memory'),
  getSandboxRuns: () => request<SandboxRun[]>('/api/sandbox/runs'),
  getTelemetry: () => request<TelemetryResponse>('/api/telemetry'),
  getIntegrationsStatus: () => request<IntegrationsStatusResponse>('/api/integrations/status'),
  getAWSOverview: () => request<AWSAccountOverview>('/api/aws/overview'),
  login: (email: string, password: string) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  signup: (name: string, email: string, password: string, company: string) =>
    request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, company }),
    }),
  demoLogin: () =>
    request('/api/auth/demo', {
      method: 'POST',
    }),
  awsIamLogin: (payload: {
    aws_access_key_id: string;
    aws_secret_access_key: string;
    aws_region: string;
  }) =>
    request('/api/auth/aws', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  oauthLogin: (provider: 'github') =>
    request('/api/auth/oauth', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    }),
  sendOTP: (email: string, purpose: 'signin' | 'signup') =>
    request<{
      success: boolean;
      email: string;
      expires_in_seconds: number;
      delivery_mode: 'smtp' | 'aws_ses' | 'dev_preview';
      message: string;
      dev_otp?: string | null;
    }>('/api/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ email, purpose }),
    }),
  verifyOTP: (payload: {
    email: string;
    code: string;
    purpose: 'signin' | 'signup';
    name?: string;
    password?: string;
    company?: string;
  }) =>
    request('/api/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request('/api/auth/me'),
  logout: () =>
    request('/api/auth/logout', {
      method: 'POST',
    }),
  updateRegion: (region: string) =>
    request('/api/auth/region', {
      method: 'PATCH',
      body: JSON.stringify({ region }),
    }),
  connectAWS: (payload: { aws_region: string; aws_access_key_id: string; aws_secret_access_key: string }) =>
    request<{ success: boolean; account_id: string; arn: string; region: string; message: string }>('/api/integrations/aws/connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
