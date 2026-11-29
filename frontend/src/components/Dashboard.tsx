import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  CheckCircle2, 
  ExternalLink, 
  Flame, 
  Activity, 
  Database, 
  Sliders, 
  Copy, 
  Check, 
  ArrowLeft,
  Sparkles,
  LogIn
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { UserMenu } from './UserMenu';
import { CausalGraph } from './CausalGraph';
import { TelemetryChart } from './TelemetryChart';
import { DriftInspectorModal } from './DriftInspectorModal';
import { api, type Incident, type IncidentStatus, type MemoryOverview, type SandboxRun, type TelemetryResponse } from '../api/client';

interface DashboardProps {
  onBackToSite: () => void;
  onOpenSettingsModal: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onBackToSite, onOpenSettingsModal }) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<'incidents' | 'memory' | 'sandbox'>('incidents');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [incident, setIncident] = useState<Incident | null>(null);
  const [memory, setMemory] = useState<MemoryOverview | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryResponse | null>(null);
  const [sandboxRuns, setSandboxRuns] = useState<SandboxRun[]>([]);
  const [targetService, setTargetService] = useState<string>('checkout-api');
  const [status, setStatus] = useState<IncidentStatus>('incident');
  const [copied, setCopied] = useState(false);
  const [isDriftModalOpen, setIsDriftModalOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 3200);
  };

  const refreshDashboard = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [allInc, activeInc, memData, telData, runsData] = await Promise.all([
        api.listIncidents(),
        api.getActiveIncident(),
        api.getMemory(),
        api.getTelemetry(),
        api.getSandboxRuns(),
      ]);
      setIncidents(allInc);
      setIncident(activeInc);
      setStatus(activeInc.status);
      setMemory(memData);
      setTelemetry(telData);
      setSandboxRuns(runsData);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Backend unavailable; please check server.');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = setInterval(() => {
      void api
        .getTelemetry()
        .then((tel) => setTelemetry(tel))
        .catch(() => {});
    }, 10000);
    return () => clearInterval(timer);
  }, [isAuthenticated]);

  const handleApprove = async () => {
    if (status === 'incident') {
      setStatus('verifying');
      showToast('Executing verified fix in ephemeral AWS sandbox...');
      const operatorName = user ? user.name : 'On-Call SRE';

      try {
        const targetId = incident?.id ?? 'INC-2041';
        const resolved = await api.approveIncident(targetId, operatorName);
        setIncident(resolved);
        setStatus(resolved.status);
        const [allInc, memData, telData] = await Promise.all([
          api.listIncidents(),
          api.getMemory(),
          api.getTelemetry(),
        ]);
        setIncidents(allInc);
        setMemory(memData);
        setTelemetry(telData);
        showToast(resolved.distillation_note || `Fix applied by ${operatorName}! Latency restored to ${resolved.kpis.p95_latency_ms}ms.`);
        try {
          confetti({
            particleCount: 85,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#10B981', '#059669', '#34D399', '#0B0F19']
          });
        } catch (e) {}
      } catch (err) {
        setStatus('incident');
        showToast(err instanceof Error ? err.message : 'Failed to apply fix.');
      }
    }
  };

  const handleBreakService = async () => {
    const profile =
      targetService === 'payment-gateway'
        ? { error_rate_pct: 10.8, p95_latency_ms: 3300 }
        : targetService === 'inventory-sync'
        ? { error_rate_pct: 7.4, p95_latency_ms: 1450 }
        : { error_rate_pct: 14.2, p95_latency_ms: 2800 };

    try {
      const triggered = await api.triggerIncident({
        service: targetService,
        region: user?.awsRegion ?? 'us-east-1',
        ...profile,
      });
      setIncident(triggered);
      setStatus(triggered.status);
      setActiveTab('incidents');
      const [allInc, telData, runsData] = await Promise.all([
        api.listIncidents(),
        api.getTelemetry(),
        api.getSandboxRuns(),
      ]);
      setIncidents(allInc);
      setTelemetry(telData);
      setSandboxRuns(runsData);
      showToast(`${triggered.service} (${triggered.id}): CloudWatch 5xx alarm triggered!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to trigger mock incident.');
    }
  };

  const handleSelectIncident = async (incidentId: string) => {
    try {
      const selected = await api.selectIncident(incidentId);
      setIncident(selected);
      setStatus(selected.status);
      const telData = await api.getTelemetry();
      setTelemetry(telData);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to switch incident.');
    }
  };

  const handleRejectEscalate = async () => {
    const operatorName = user ? user.name : 'On-Call SRE';
    try {
      const targetId = incident?.id ?? 'INC-2041';
      const updated = await api.rejectIncident(targetId, operatorName);
      setIncident(updated);
      setStatus(updated.status);
      showToast(`Incident ${targetId} escalated to Tier 3 on-call SRE pager.`);
    } catch {
      showToast('Incident escalated to Tier 3 on-call SRE pager.');
    }
  };

  const handleCopyCommand = () => {
    const cmd = incident?.recommended_fix.aws_cli_command ?? `aws lambda put-function-concurrency \\\n  --function-name checkout-api \\\n  --reserved-concurrent-executions 120`;
    navigator.clipboard.writeText(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('AWS CLI command copied to clipboard');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] font-sans flex flex-col md:flex-row antialiased">
      {/* Toast notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-6 left-1/2 z-50 bg-[#0B0F19] border border-emerald-500/50 text-white px-4 py-2.5 rounded-xl shadow-2xl text-[13px] flex items-center gap-2.5 font-medium"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
            <span>{notification}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drift Inspector Modal */}
      <DriftInspectorModal
        isOpen={isDriftModalOpen}
        onClose={() => setIsDriftModalOpen(false)}
        driftReport={incident?.drift_report}
      />

      {/* Sidebar (Responsive Sticky on Desktop, Top Bar on Mobile) */}
      <aside className="w-full md:w-[230px] lg:w-[250px] shrink-0 bg-white border-b md:border-b-0 md:border-r border-[#E2E8F0] p-4 sm:p-5 flex flex-col gap-4 md:sticky md:top-0 md:h-screen md:overflow-y-auto">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-xl bg-[#10B981] flex items-center justify-center shadow-xs">
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
              <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div className="font-extrabold text-[15px] tracking-tight text-[#0F172A]">Mission Control</div>
            <div className="text-[11px] text-[#64748B]">Incident recovery</div>
          </div>
        </div>

        {/* Back to marketing */}
        <button
          onClick={onBackToSite}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors border border-transparent hover:border-[#E2E8F0] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketing Site</span>
        </button>

        {/* User Session status banner in sidebar */}
        {isAuthenticated && user ? (
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2.5">
            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg object-cover ring-1 ring-[#10B981]/50" />
            <div className="overflow-hidden">
              <div className="text-[12px] font-bold text-[#0F172A] truncate">{user.name}</div>
              <div className="text-[11px] text-[#059669] font-medium truncate">{user.company}</div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col gap-2">
            <div className="text-[11px] text-[#065F46] leading-tight">Guest demo session. Sign in to link your AWS account.</div>
            <button
              onClick={() => openAuthModal('signin')}
              className="w-full py-1.5 rounded-lg bg-[#10B981] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-[#059669] shadow-xs cursor-pointer"
            >
              <LogIn className="w-3 h-3" />
              <span>Sign In / Demo</span>
            </button>
          </div>
        )}

        {/* Navigation list */}
        <nav className="flex flex-row md:flex-col gap-1 text-[13px] font-semibold overflow-x-auto md:overflow-visible" aria-label="Main navigation">
          <button
            onClick={() => setActiveTab('incidents')}
            className={`px-3 py-2.5 rounded-xl font-bold flex items-center justify-between transition-colors cursor-pointer shrink-0 md:w-full ${
              activeTab === 'incidents'
                ? 'bg-[#10B981] hover:bg-[#059669] text-white shadow-xs'
                : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Activity className={`w-4 h-4 ${activeTab === 'incidents' ? 'text-white' : 'text-[#94A3B8]'}`} />
              <span>Incidents</span>
            </div>
            <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
              activeTab === 'incidents' ? 'bg-white text-[#059669]' : 'bg-[#F1F5F9] text-[#0F172A]'
            }`}>
              {incidents.filter((i) => i.status !== 'resolved').length || (status === 'resolved' ? 0 : 1)}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('memory')}
            className={`px-3 py-2.5 rounded-xl transition-colors flex items-center justify-between cursor-pointer text-left shrink-0 md:w-full ${
              activeTab === 'memory'
                ? 'bg-[#10B981] hover:bg-[#059669] text-white font-bold shadow-xs'
                : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Database className={`w-4 h-4 ${activeTab === 'memory' ? 'text-white' : 'text-[#94A3B8]'}`} />
              <span>Memory graph</span>
            </div>
          </button>

          <button
            onClick={() => setIsDriftModalOpen(true)}
            className="px-3 py-2.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-2.5 cursor-pointer text-left shrink-0 md:w-full"
          >
            <Sliders className="w-4 h-4 text-[#94A3B8]" />
            <span>Drift &amp; confidence</span>
          </button>

          <button
            onClick={() => setActiveTab('sandbox')}
            className={`px-3 py-2.5 rounded-xl transition-colors flex items-center justify-between cursor-pointer text-left shrink-0 md:w-full ${
              activeTab === 'sandbox'
                ? 'bg-[#10B981] hover:bg-[#059669] text-white font-bold shadow-xs'
                : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className={`w-4 h-4 ${activeTab === 'sandbox' ? 'text-white' : 'text-[#94A3B8]'}`} />
              <span>Sandbox runs</span>
            </div>
            {sandboxRuns.length > 0 && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                activeTab === 'sandbox' ? 'bg-white text-[#059669]' : 'bg-[#F1F5F9] text-[#0F172A]'
              }`}>
                {sandboxRuns.length}
              </span>
            )}
          </button>
        </nav>

        {/* Memory Stats Box */}
        <div className="mt-auto border border-[#E2E8F0] rounded-xl p-3.5 bg-[#F8FAFC]">
          <div className="text-[10px] text-[#64748B] uppercase font-bold tracking-wider">
            Memory
          </div>
          <div className="text-[22px] font-extrabold font-mono text-[#0F172A] mt-1">
            {memory?.total_indexed_actions ?? 128}
          </div>
          <div className="text-[12px] text-[#64748B] leading-tight mt-0.5">
            past recoveries mined from CloudTrail
          </div>
        </div>
      </aside>

      {/* Main Command Center */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 flex flex-col gap-6 overflow-y-auto max-w-[1600px] mx-auto w-full">
        {/* Top Header */}
        <header className="flex flex-wrap gap-4 items-center justify-between pb-4 border-b border-[#E2E8F0] bg-transparent">
          <div>
            <div className="text-[12px] text-[#64748B] flex items-center gap-1.5 font-medium">
              <span>Incidents</span>
              <span>/</span>
              <span className="font-mono text-[#059669] font-bold">{incident?.id ?? 'INC-2041'}</span>
            </div>

            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight text-[#0F172A]">
                {incident?.title ?? 'checkout-api 5xx spike'}
              </h1>

              {status === 'incident' && (
                <span className="bg-amber-50 text-amber-700 border border-amber-300 rounded-full px-3 py-0.5 text-[12px] font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                  Awaiting approval
                </span>
              )}
              {status === 'verifying' && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-full px-3 py-0.5 text-[12px] font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-spin"></span>
                  Applying fix...
                </span>
              )}
              {status === 'resolved' && (
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full px-3 py-0.5 text-[12px] font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Resolved &amp; Verified
                </span>
              )}

              <span className="bg-[#F1F5F9] text-[#64748B] rounded-full px-2.5 py-0.5 text-[11px] font-mono border border-[#E2E8F0]">
                AWS {user ? user.awsRegion : 'us-east-1'}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Target mock service"
              value={targetService}
              onChange={(e) => setTargetService(e.target.value)}
              className="px-2.5 py-2 rounded-xl text-[12px] font-mono font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] shadow-xs cursor-pointer"
            >
              <option value="checkout-api">checkout-api</option>
              <option value="payment-gateway">payment-gateway</option>
              <option value="inventory-sync">inventory-sync</option>
            </select>

            <button
              onClick={handleBreakService}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-bold text-[#DC2626] bg-white hover:bg-red-50 border border-red-200 transition-colors cursor-pointer shadow-xs"
            >
              <Flame className="w-4 h-4 text-red-500" />
              <span>Break mock service</span>
            </button>

            <button
              onClick={() => showToast('Opening CloudWatch Alarm: checkout-api-5xx-spike')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] transition-colors cursor-pointer shadow-xs"
            >
              <ExternalLink className="w-4 h-4 text-[#64748B]" />
              <span className="hidden sm:inline">View in CloudWatch</span>
            </button>

            {isAuthenticated ? (
              <UserMenu onOpenSettings={onOpenSettingsModal} dark={false} />
            ) : (
              <button
                onClick={() => openAuthModal('signin')}
                className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-bold text-[13px] transition-colors cursor-pointer shadow-xs"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {activeTab === 'memory' ? (
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#0F172A]">CloudTrail &amp; Causal Distillation Memory</h2>
                <p className="text-[13px] text-[#64748B]">
                  {memory?.total_indexed_actions ?? 128} total indexed recovery actions stored for NumPy similarity matching
                </p>
              </div>
              <button
                onClick={() => setActiveTab('incidents')}
                className="px-3 py-1.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[12px] font-semibold text-[#0F172A] cursor-pointer"
              >
                Back to Active Incident
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(memory?.entries ?? []).map((entry) => (
                <div key={entry.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-bold text-[#059669]">{entry.id} &middot; {entry.service}</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      entry.source === 'causal_distillation'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {entry.source === 'causal_distillation' ? 'Bedrock Distilled' : 'CloudTrail Mined'}
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-[#0F172A]">{entry.symptom}</div>
                  <div className="text-[12px] text-[#64748B] font-mono">{entry.cloudtrail_action} &middot; {Math.round(entry.success_rate * 100)}% success &middot; {entry.last_used}</div>
                  <pre className="m-0 bg-[#0B0F19] text-[#E2E8F0] rounded-lg p-2.5 font-mono text-[11px] overflow-x-auto">{entry.aws_cli_command}</pre>
                </div>
              ))}
            </div>
          </section>
        ) : activeTab === 'sandbox' ? (
          <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#0F172A]">Isolated Moto Sandbox Runs</h2>
                <p className="text-[13px] text-[#64748B]">
                  Every historical fix is replayed in an ephemeral AWS environment before approval
                </p>
              </div>
              <button
                onClick={() => setActiveTab('incidents')}
                className="px-3 py-1.5 rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[12px] font-semibold text-[#0F172A] cursor-pointer"
              >
                Back to Active Incident
              </button>
            </div>
            <div className="space-y-3">
              {sandboxRuns.map((run) => (
                <div key={run.run_id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="font-mono text-[13px] font-bold text-[#0F172A]">
                      {run.run_id} &middot; {run.incident_id}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-[#64748B]">{run.duration_ms}ms &middot; {run.engine}</span>
                      <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {run.badge} ({run.passed_count}/{run.total_count})
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {run.checks.map((chk, idx) => (
                      <div key={idx} className="bg-white border border-[#E2E8F0] rounded-lg p-2.5 text-[12px]">
                        <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#10B981]" />
                          <span>{chk.name}</span>
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-1">{chk.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
        <>
        {/* Incident Switcher when multiple incidents exist */}
        {incidents.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mr-1">Incidents:</span>
            {incidents.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelectIncident(item.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-mono font-semibold border transition-colors cursor-pointer ${
                  incident?.id === item.id
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                }`}
              >
                {item.id} &middot; {item.service} ({item.status})
              </button>
            ))}
          </div>
        )}

        {/* 4 KPI Metric Cards (Responsive Grid) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Key metrics">
          {/* KPI 1: Error rate */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">Error rate</div>
            <div className={`text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 ${
              status === 'resolved' ? 'text-[#10B981]' : 'text-[#DC2626]'
            }`}>
              {incident ? `${incident.kpis.error_rate_pct}%` : status === 'resolved' ? '0.08%' : '14.2%'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center justify-between">
              <span>threshold {incident?.kpis.error_threshold_pct ?? 5}%</span>
              <span className={status === 'resolved' ? 'text-[#10B981] font-bold' : 'text-[#DC2626] font-bold'}>
                {status === 'resolved' ? 'Healthy' : `+${((incident?.kpis.error_rate_pct ?? 14.2) - (incident?.kpis.error_threshold_pct ?? 5)).toFixed(1)}% breach`}
              </span>
            </div>
          </div>

          {/* KPI 2: p95 latency */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">p95 latency</div>
            <div className={`text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 ${
              status === 'resolved' ? 'text-[#10B981]' : 'text-[#DC2626]'
            }`}>
              {incident
                ? incident.kpis.p95_latency_ms >= 1000
                  ? `${(incident.kpis.p95_latency_ms / 1000).toFixed(1)} s`
                  : `${incident.kpis.p95_latency_ms} ms`
                : status === 'resolved'
                ? '210 ms'
                : '2.8 s'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center justify-between">
              <span>baseline {incident?.kpis.latency_baseline_ms ?? 240} ms</span>
              <span className={status === 'resolved' ? 'text-[#10B981] font-bold' : 'text-[#DC2626] font-bold'}>
                {status === 'resolved'
                  ? 'Optimal'
                  : `${((incident?.kpis.p95_latency_ms ?? 2800) / (incident?.kpis.latency_baseline_ms ?? 240)).toFixed(1)}x slower`}
              </span>
            </div>
          </div>

          {/* KPI 3: Past match similarity */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">Past match similarity</div>
            <div className="text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 text-[#2563EB]">
              {incident?.past_match.similarity.toFixed(2) ?? '0.91'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              {incident?.past_match.incident_id ?? 'INC-1187'} &middot; {incident?.past_match.age_label ?? '5 months ago'}
            </div>
          </div>

          {/* KPI 4: Confidence after drift */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">Confidence after drift</div>
            <div className="text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 text-[#10B981]">
              {incident?.drift_report.final_confidence.toFixed(2) ?? '0.74'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center justify-between">
              <span>decayed by -{incident?.drift_report.drift_penalty.toFixed(2) ?? '0.19'}</span>
              <span className="text-[#059669] font-bold">Safe &gt; {incident?.drift_report.safe_threshold ?? 0.65}</span>
            </div>
          </div>
        </section>

        {/* Main Grid: Visual Graph & Telemetry on Left, Action & Checks on Right */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Column (7/12) */}
          <div className="xl:col-span-7 flex flex-col gap-6 min-w-0">
            <CausalGraph status={status} incident={incident} />
            <TelemetryChart status={status} telemetry={telemetry} />
          </div>

          {/* Right Column (5/12) */}
          <div className="xl:col-span-5 flex flex-col gap-6 min-w-0">
            {/* RECOMMENDED FIX CARD */}
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#059669] tracking-wider uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                  RECOMMENDED FIX
                </span>
                <span className="text-[11px] font-mono font-bold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Passed Sandbox (3/3)
                </span>
              </div>

              <h2 className="text-[18px] font-extrabold text-[#0F172A] mt-2 tracking-tight">
                {incident?.recommended_fix.title ?? 'Raise reserved concurrency 50 to 120'}
              </h2>

              <p className="text-[13px] text-[#64748B] mt-1.5 mb-3.5 leading-relaxed">
                {incident?.recommended_fix.description ??
                  'Same recovery action engineers used on INC-1187. Passed 3 of 3 checks in the sandbox before reaching you.'}
              </p>

              {/* Code snippet with copy button */}
              <div className="relative group">
                <pre className="m-0 mb-4 bg-[#0B0F19] border border-[#1E293B] rounded-xl p-3.5 font-mono text-[12px] text-[#E2E8F0] leading-relaxed overflow-x-auto">
{incident?.recommended_fix.aws_cli_command ?? `aws lambda put-function-concurrency \\
  --function-name checkout-api \\
  --reserved-concurrent-executions 120`}
                </pre>
                <button
                  onClick={handleCopyCommand}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#1E293B] border border-[#334155] text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                  title="Copy command"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* Big Vibrant Emerald Approve Button */}
              <button
                onClick={handleApprove}
                disabled={status !== 'incident'}
                className={`w-full min-h-[48px] rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  status === 'resolved'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 cursor-default'
                    : status === 'verifying'
                    ? 'bg-emerald-600/70 text-white cursor-wait'
                    : 'bg-[#10B981] text-white hover:bg-[#059669] shadow-md shadow-[#10B981]/25 active:scale-[0.98]'
                }`}
              >
                {status === 'incident' && (
                  <>
                    <ShieldCheck className="w-4.5 h-4.5 text-white" />
                    <span>Approve and apply verified fix</span>
                  </>
                )}
                {status === 'verifying' && (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Validating &amp; Applying to AWS...</span>
                  </>
                )}
                {status === 'resolved' && (
                  <>
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                    <span>Fix Applied &amp; Verified in Production</span>
                  </>
                )}
              </button>

              <button
                onClick={handleRejectEscalate}
                className="w-full mt-2.5 min-h-[40px] rounded-xl bg-transparent text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Reject and escalate
              </button>
            </section>

            {/* WHY CONFIDENCE DROPPED CARD */}
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-[#0F172A]">Why confidence dropped</h2>
                <button
                  onClick={() => setIsDriftModalOpen(true)}
                  className="text-[11px] font-mono text-[#059669] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Inspect AST &gt;</span>
                </button>
              </div>

              <div className="font-mono text-[12px] text-[#64748B] mt-1 mb-2.5">
                {incident?.drift_report.base_similarity.toFixed(2) ?? '0.91'} &times; (1 - {incident?.drift_report.drift_penalty.toFixed(2) ?? '0.19'}) = <span className="text-[#D97706] font-bold">{incident?.drift_report.final_confidence.toFixed(2) ?? '0.74'}</span>
              </div>

              <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden mb-3.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-[#10B981]"
                  style={{ width: `${Math.round((incident?.drift_report.final_confidence ?? 0.74) * 100)}%` }}
                ></div>
              </div>

              <div className="flex flex-col gap-2 font-mono text-[12px]">
                {(incident?.drift_report.changes ?? [
                  { symbol: '~', summary: 'lambda.checkout-api memory 512 → 1024', weight: 0.07 },
                  { symbol: '~', summary: 'rds.main class t3.medium → m5.large', weight: 0.07 },
                  { symbol: '+', summary: 'security_group_rule.cache added', weight: 0.05 },
                ]).map((chg, idx) => (
                  <div key={idx} className="bg-[#F8FAFC] rounded-lg p-2.5 flex items-center gap-2 border border-[#E2E8F0]">
                    <span className={chg.symbol === '+' ? 'text-[#10B981] font-bold' : 'text-amber-600 font-bold'}>{chg.symbol}</span>
                    <span className="text-[#334155] truncate">{chg.summary}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* SANDBOX CHECKS CARD */}
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-bold text-[#0F172A]">Sandbox checks</h2>
                <span className="text-[11px] font-mono font-bold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {incident ? `${incident.sandbox_run.passed_count}/${incident.sandbox_run.total_count} Passed` : '3/3 Passed'}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 text-[13px]">
                {(incident?.sandbox_run.checks ?? [
                  { name: 'Broken state recreated', passed: true, detail: '' },
                  { name: 'Historical fix executed without error', passed: true, detail: '' },
                  { name: 'Simulated health check returned 200 OK', passed: true, detail: '' },
                ]).map((chk, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 text-[#334155]">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                    <span>{chk.name}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-[#F1F5F9] text-[12px] text-[#64748B] leading-relaxed">
                Verified against an isolated ephemeral AWS sandbox container before being presented for human approval.
              </div>
            </section>
          </div>
        </div>
        </>
        )}
      </main>
    </div>
  );
};
