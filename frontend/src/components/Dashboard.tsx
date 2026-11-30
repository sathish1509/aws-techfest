import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  LogIn,
  AlertTriangle,
  Terminal,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { UserMenu } from './UserMenu';
import { CausalGraph, type CausalNodeId } from './CausalGraph';
import { TelemetryChart } from './TelemetryChart';
import { DriftInspectorModal } from './DriftInspectorModal';
import { CloudWatchModal } from './CloudWatchModal';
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDriftModalOpen, setIsDriftModalOpen] = useState(false);
  const [isCloudWatchModalOpen, setIsCloudWatchModalOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [highlightedPanel, setHighlightedPanel] = useState<CausalNodeId | null>(null);

  const alertPanelRef = useRef<HTMLDivElement>(null);
  const matchPanelRef = useRef<HTMLElement>(null);
  const driftPanelRef = useRef<HTMLElement>(null);
  const sandboxPanelRef = useRef<HTMLElement>(null);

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
      setStatus(activeInc ? activeInc.status : 'resolved');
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

  const handleFocusPanel = (node: CausalNodeId) => {
    setHighlightedPanel(node);
    const refMap: Record<CausalNodeId, React.RefObject<HTMLElement | HTMLDivElement | null>> = {
      alert: alertPanelRef,
      match: matchPanelRef,
      drift: driftPanelRef,
      sandbox: sandboxPanelRef,
    };
    refMap[node].current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => {
      setHighlightedPanel((prev) => (prev === node ? null : prev));
    }, 1800);
  };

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
        const modeTag = resolved.distillation_mode === 'bedrock_live' ? 'Bedrock Live' : 'Local Fallback';
        showToast(
          `[${modeTag}] ${resolved.distillation_note || `Fix applied by ${operatorName}! Latency restored to ${resolved.kpis.p95_latency_ms}ms.`}`
        );
        try {
          confetti({
            particleCount: 85,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#10B981', '#059669', '#34D399', '#F59E0B']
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
    if (status !== 'incident') return;
    const operatorName = user ? user.name : 'On-Call SRE';
    try {
      const targetId = incident?.id ?? 'INC-2041';
      const updated = await api.rejectIncident(targetId, operatorName);
      setIncident(updated);
      setStatus(updated.status);
      const [allInc, telData] = await Promise.all([
        api.listIncidents(),
        api.getTelemetry(),
      ]);
      setIncidents(allInc);
      setTelemetry(telData);
      showToast(`Incident ${targetId} escalated to Tier 3 on-call SRE pager.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to escalate incident.');
    }
  };

  const handleCopyText = (text: string, id: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    showToast(label);
  };

  const recommendedCli =
    incident?.recommended_fix.aws_cli_command ??
    `aws lambda put-function-concurrency \\\n  --function-name checkout-api \\\n  --reserved-concurrent-executions 120`;

  return (
    <div className="min-h-screen bg-[#0B0F17] text-[#F1F5F9] font-sans flex flex-col md:flex-row antialiased">
      {/* Toast notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-6 left-1/2 z-50 bg-[#06090F] border border-emerald-500/50 text-white px-4 py-2.5 rounded-xl shadow-[0_0_25px_rgba(16,185,129,0.25)] text-[13px] flex items-center gap-2.5 font-medium"
          >
            <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981] animate-pulse"></span>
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

      {/* CloudWatch Alarm & Live Logs Modal */}
      <CloudWatchModal
        isOpen={isCloudWatchModalOpen}
        onClose={() => setIsCloudWatchModalOpen(false)}
        incident={incident}
        status={status}
        fallbackRegion={user?.awsRegion ?? 'us-east-1'}
      />

      {/* Sidebar */}
      <aside className="w-full md:w-[240px] lg:w-[260px] shrink-0 bg-[#070B12] border-b md:border-b-0 md:border-r border-[#1E293B] p-4 sm:p-5 flex flex-col gap-4 md:sticky md:top-0 md:h-screen md:overflow-y-auto">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center shadow-[0_0_16px_rgba(16,185,129,0.35)]">
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
              <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div className="font-extrabold text-[15px] tracking-tight text-white">Mission Control</div>
            <div className="text-[11px] font-mono text-[#64748B]">AWS Command Center</div>
          </div>
        </div>

        {/* Back to marketing */}
        <button
          type="button"
          onClick={onBackToSite}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#94A3B8] hover:text-white hover:bg-[#111827] transition-colors border border-transparent hover:border-[#1E293B] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Overview</span>
        </button>

        {/* User Session status banner */}
        {isAuthenticated && user ? (
          <div className="p-3 rounded-xl bg-[#0F1623] border border-[#1E293B] flex items-center gap-2.5">
            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg object-cover ring-1 ring-[#10B981]/50" />
            <div className="overflow-hidden">
              <div className="text-[12px] font-bold text-white truncate">{user.name}</div>
              <div className="text-[11px] font-mono text-[#34D399] font-medium truncate">{user.company}</div>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col gap-2">
            <div className="text-[11px] text-[#A7F3D0] leading-tight">Guest demo session. Sign in to link your AWS account.</div>
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="w-full py-1.5 rounded-lg bg-[#10B981] text-[#04201B] font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-[#34D399] cursor-pointer"
            >
              <LogIn className="w-3 h-3" />
              <span>Sign In / Demo</span>
            </button>
          </div>
        )}

        {/* Navigation list */}
        <nav className="flex flex-row md:flex-col gap-1.5 text-[13px] font-semibold overflow-x-auto md:overflow-visible" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => setActiveTab('incidents')}
            className={`px-3 py-2.5 rounded-xl font-bold flex items-center justify-between transition-all cursor-pointer shrink-0 md:w-full border ${
              activeTab === 'incidents'
                ? 'bg-[#10B981]/15 text-[#34D399] border-emerald-500/40 shadow-[0_0_18px_rgba(16,185,129,0.12)]'
                : 'text-[#94A3B8] border-transparent hover:text-white hover:bg-[#111827]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Activity className={`w-4 h-4 ${activeTab === 'incidents' ? 'text-[#34D399]' : 'text-[#64748B]'}`} />
              <span>Incidents</span>
            </div>
            <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-mono font-bold ${
              activeTab === 'incidents'
                ? 'bg-[#10B981] text-[#04201B]'
                : 'bg-[#111827] text-[#CBD5E1] border border-[#1E293B]'
            }`}>
              {incidents.filter((i) => i.status !== 'resolved').length || (status === 'resolved' ? 0 : 1)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('memory')}
            className={`px-3 py-2.5 rounded-xl transition-all flex items-center justify-between cursor-pointer text-left shrink-0 md:w-full border ${
              activeTab === 'memory'
                ? 'bg-[#10B981]/15 text-[#34D399] border-emerald-500/40 font-bold shadow-[0_0_18px_rgba(16,185,129,0.12)]'
                : 'text-[#94A3B8] border-transparent hover:text-white hover:bg-[#111827]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Database className={`w-4 h-4 ${activeTab === 'memory' ? 'text-[#34D399]' : 'text-[#64748B]'}`} />
              <span>Memory graph</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setIsDriftModalOpen(true)}
            className="px-3 py-2.5 rounded-xl text-[#94A3B8] border border-transparent hover:text-white hover:bg-[#111827] transition-colors flex items-center gap-2.5 cursor-pointer text-left shrink-0 md:w-full"
          >
            <Sliders className="w-4 h-4 text-[#F59E0B]" />
            <span>Drift &amp; confidence</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sandbox')}
            className={`px-3 py-2.5 rounded-xl transition-all flex items-center justify-between cursor-pointer text-left shrink-0 md:w-full border ${
              activeTab === 'sandbox'
                ? 'bg-[#10B981]/15 text-[#34D399] border-emerald-500/40 font-bold shadow-[0_0_18px_rgba(16,185,129,0.12)]'
                : 'text-[#94A3B8] border-transparent hover:text-white hover:bg-[#111827]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className={`w-4 h-4 ${activeTab === 'sandbox' ? 'text-[#34D399]' : 'text-[#64748B]'}`} />
              <span>Sandbox runs</span>
            </div>
            {sandboxRuns.length > 0 && (
              <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-mono font-bold ${
                activeTab === 'sandbox'
                  ? 'bg-[#10B981] text-[#04201B]'
                  : 'bg-[#111827] text-[#CBD5E1] border border-[#1E293B]'
              }`}>
                {sandboxRuns.length}
              </span>
            )}
          </button>
        </nav>

        {/* Memory Stats Box */}
        <div className="mt-auto border border-[#1E293B] rounded-xl p-3.5 bg-[#0F1623]">
          <div className="text-[10px] font-mono text-[#64748B] uppercase font-bold tracking-wider">
            CloudTrail Memory
          </div>
          <div className="text-[24px] font-extrabold font-mono text-[#34D399] mt-1">
            {memory?.total_indexed_actions ?? 128}
          </div>
          <div className="text-[12px] text-[#94A3B8] leading-tight mt-0.5">
            verified actions indexed for similarity matching
          </div>
        </div>
      </aside>

      {/* Main Command Center */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 flex flex-col gap-6 overflow-y-auto max-w-[1600px] mx-auto w-full">
        {/* Top Header */}
        <header className="flex flex-wrap gap-4 items-center justify-between pb-4 border-b border-[#1E293B]">
          <div>
            <div className="text-[12px] text-[#64748B] flex items-center gap-1.5 font-mono font-medium">
              <span>{incident ? 'ACTIVE INCIDENT' : 'AWS CLOUDWATCH'}</span>
              <span>/</span>
              <span className="text-[#34D399] font-bold">{incident ? incident.id : 'ALL SYSTEMS HEALTHY'}</span>
            </div>

            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight text-white">
                {incident ? incident.title : 'AWS Environment Normal (0 Active Alarms)'}
              </h1>

              {!incident && (
                <span className="bg-emerald-500/15 text-[#34D399] border border-emerald-500/40 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-[0_0_14px_rgba(16,185,129,0.2)]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                  NO INCIDENTS DETECTED
                </span>
              )}

              {incident && status === 'incident' && (
                <span className="bg-amber-500/15 text-[#FBBF24] border border-amber-500/40 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-[0_0_14px_rgba(245,158,11,0.2)]">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
                  </span>
                  AWAITING APPROVAL
                </span>
              )}
              {incident && status === 'verifying' && (
                <span className="bg-emerald-500/15 text-[#34D399] border border-emerald-500/40 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-[0_0_14px_rgba(16,185,129,0.25)]">
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-spin"></span>
                  APPLYING FIX...
                </span>
              )}
              {incident && status === 'resolved' && (
                <span className="bg-emerald-500/15 text-[#34D399] border border-emerald-500/40 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-[0_0_14px_rgba(16,185,129,0.2)]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399]" />
                  RESOLVED &amp; VERIFIED
                </span>
              )}
              {incident && status === 'escalated' && (
                <span className="bg-red-500/15 text-red-400 border border-red-500/40 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-[0_0_14px_rgba(239,68,68,0.2)]">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                  ESCALATED TO TIER 3
                </span>
              )}

              <span className="bg-[#111827] text-[#94A3B8] rounded-full px-2.5 py-0.5 text-[11px] font-mono border border-[#1E293B]">
                AWS {incident?.region ?? user?.awsRegion ?? 'us-east-1'}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Target mock service"
              value={targetService}
              onChange={(e) => setTargetService(e.target.value)}
              className="px-3 py-2 rounded-xl text-[12px] font-mono font-semibold text-[#E2E8F0] bg-[#0F1623] border border-[#1E293B] focus:border-emerald-500/50 outline-none cursor-pointer"
            >
              <option value="checkout-api">checkout-api</option>
              <option value="payment-gateway">payment-gateway</option>
              <option value="inventory-sync">inventory-sync</option>
            </select>

            <button
              type="button"
              onClick={handleBreakService}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-bold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/35 transition-colors cursor-pointer"
            >
              <Flame className="w-4 h-4 text-red-400" />
              <span>Break mock service</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCloudWatchModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold text-[#E2E8F0] bg-[#0F1623] hover:bg-[#111827] border border-[#1E293B] hover:border-[#334155] transition-colors cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[#38BDF8]" />
              <span className="hidden sm:inline">View in CloudWatch</span>
            </button>

            {isAuthenticated ? (
              <UserMenu onOpenSettings={onOpenSettingsModal} dark={true} />
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#04201B] font-bold text-[13px] transition-colors cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {activeTab === 'memory' ? (
          <section className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 sm:p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[18px] font-extrabold text-white">CloudTrail &amp; Causal Distillation Memory</h2>
                <p className="text-[13px] text-[#94A3B8]">
                  <span className="font-mono text-[#34D399] font-bold">{memory?.total_indexed_actions ?? 128}</span> total indexed recovery actions stored for NumPy cosine matching
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('incidents')}
                className="px-3.5 py-1.5 rounded-xl bg-[#111827] hover:bg-[#1E293B] border border-[#1E293B] text-[12px] font-semibold text-[#E2E8F0] cursor-pointer"
              >
                Back to Active Incident
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(memory?.entries ?? []).map((entry) => (
                <div key={entry.id} className="p-4 rounded-xl border border-[#1E293B] bg-[#0B0F17] flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono text-[12px] font-bold text-[#34D399]">{entry.id} &middot; {entry.service}</span>
                    <div className="flex items-center gap-1.5">
                      {entry.source === 'causal_distillation' && (
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                          entry.distillation_mode === 'bedrock_live'
                            ? 'bg-emerald-500/15 text-[#34D399] border-emerald-500/40'
                            : 'bg-amber-500/10 text-[#FBBF24] border-amber-500/30'
                        }`}>
                          {entry.distillation_mode === 'bedrock_live' ? 'Bedrock Live' : 'Local Fallback'}
                        </span>
                      )}
                      <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full border ${
                        entry.source === 'causal_distillation'
                          ? 'bg-emerald-500/10 text-[#34D399] border-emerald-500/30'
                          : 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                      }`}>
                        {entry.source === 'causal_distillation' ? 'Causal Distilled' : 'CloudTrail Mined'}
                      </span>
                    </div>
                  </div>
                  <div className="text-[13px] font-semibold text-white">{entry.symptom}</div>
                  <div className="text-[11px] text-[#94A3B8] font-mono">{entry.cloudtrail_action} &middot; {Math.round(entry.success_rate * 100)}% success &middot; {entry.last_used}</div>
                  <div className="relative rounded-lg bg-[#06090F] border border-[#1E293B] overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1E293B] bg-[#0B0F17] text-[10px] font-mono text-[#64748B]">
                      <span className="flex items-center gap-1.5">
                        <Terminal className="w-3 h-3 text-[#34D399]" />
                        <span>aws-cli</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(entry.aws_cli_command, `mem-${entry.id}`, `Copied ${entry.id} AWS CLI command`)}
                        className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-white cursor-pointer"
                      >
                        {copiedId === `mem-${entry.id}` ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === `mem-${entry.id}` ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="m-0 p-3 font-mono text-[11px] text-[#CBD5E1] overflow-x-auto">{entry.aws_cli_command}</pre>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : activeTab === 'sandbox' ? (
          <section className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 sm:p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[18px] font-extrabold text-white">Isolated Moto Sandbox Runs</h2>
                <p className="text-[13px] text-[#94A3B8]">
                  Every historical fix is replayed in an ephemeral AWS environment before human approval
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('incidents')}
                className="px-3.5 py-1.5 rounded-xl bg-[#111827] hover:bg-[#1E293B] border border-[#1E293B] text-[12px] font-semibold text-[#E2E8F0] cursor-pointer"
              >
                Back to Active Incident
              </button>
            </div>
            <div className="space-y-3">
              {sandboxRuns.map((run) => (
                <div key={run.run_id} className="p-4 rounded-xl border border-[#1E293B] bg-[#0B0F17]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="font-mono text-[13px] font-bold text-white">
                      {run.run_id} &middot; <span className="text-[#34D399]">{run.incident_id}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] font-mono text-[#94A3B8]">{run.duration_ms}ms &middot; {run.engine}</span>
                      <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                        run.badge === 'VERIFIED_SAFE'
                          ? 'bg-emerald-500/10 text-[#34D399] border-emerald-500/30'
                          : 'bg-red-500/10 text-red-400 border-red-500/30'
                      }`}>
                        {run.badge} ({run.passed_count}/{run.total_count})
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {run.checks.map((chk, idx) => (
                      <div key={idx} className="bg-[#06090F] border border-[#1E293B] rounded-lg p-3 text-[12px]">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          {chk.passed ? (
                            <Check className="w-3.5 h-3.5 text-[#34D399]" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                          )}
                          <span>{chk.name}</span>
                        </div>
                        <div className="text-[11px] font-mono text-[#94A3B8] mt-1">{chk.detail}</div>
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
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#64748B] mr-1">Incidents:</span>
            {incidents.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => handleSelectIncident(item.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-mono font-semibold border transition-all cursor-pointer ${
                  incident?.id === item.id
                    ? 'bg-[#10B981]/15 text-[#34D399] border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.15)]'
                    : 'bg-[#0F1623] text-[#94A3B8] border-[#1E293B] hover:text-white hover:border-[#334155]'
                }`}
              >
                {item.id} &middot; {item.service} ({item.status})
              </button>
            ))}
          </div>
        )}

        {/* 4 KPI Metric Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Key metrics">
          {/* KPI 1: Error rate */}
          <div className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-4.5 transition-all hover:border-[#334155]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] font-semibold">Error rate (5xx)</div>
            <div className={`text-[28px] sm:text-[32px] font-extrabold font-mono mt-1 ${
              incident ? (status === 'resolved' ? 'text-[#34D399]' : 'text-red-400') : 'text-[#34D399]'
            }`}>
              {incident ? `${incident.kpis.error_rate_pct}%` : '0.00%'}
            </div>
            <div className="text-[11px] font-mono text-[#64748B] mt-1 flex items-center justify-between">
              <span>threshold {incident?.kpis.error_threshold_pct ?? 5}%</span>
              <span className={incident ? (status === 'resolved' ? 'text-[#34D399] font-bold' : 'text-red-400 font-bold') : 'text-[#34D399] font-bold'}>
                {incident ? (status === 'resolved' ? 'HEALTHY' : `+${((incident.kpis.error_rate_pct) - (incident.kpis.error_threshold_pct)).toFixed(1)}% BREACH`) : 'NORMAL (0 ALARMS)'}
              </span>
            </div>
          </div>

          {/* KPI 2: p95 latency */}
          <div className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-4.5 transition-all hover:border-[#334155]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] font-semibold">p95 latency</div>
            <div className={`text-[28px] sm:text-[32px] font-extrabold font-mono mt-1 ${
              incident ? (status === 'resolved' ? 'text-[#34D399]' : 'text-[#FBBF24]') : 'text-[#34D399]'
            }`}>
              {incident
                ? incident.kpis.p95_latency_ms >= 1000
                  ? `${(incident.kpis.p95_latency_ms / 1000).toFixed(1)} s`
                  : `${incident.kpis.p95_latency_ms} ms`
                : '180 ms'}
            </div>
            <div className="text-[11px] font-mono text-[#64748B] mt-1 flex items-center justify-between">
              <span>baseline {incident?.kpis.latency_baseline_ms ?? 240} ms</span>
              <span className={incident ? (status === 'resolved' ? 'text-[#34D399] font-bold' : 'text-[#FBBF24] font-bold') : 'text-[#34D399] font-bold'}>
                {incident ? (status === 'resolved' ? 'OPTIMAL' : `${((incident.kpis.p95_latency_ms) / (incident.kpis.latency_baseline_ms)).toFixed(1)}x SLOWER`) : 'OPTIMAL'}
              </span>
            </div>
          </div>

          {/* KPI 3: CloudWatch Status */}
          <div className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-4.5 transition-all hover:border-[#334155]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] font-semibold">CloudWatch Alarm Status</div>
            <div className="text-[28px] sm:text-[32px] font-extrabold font-mono mt-1 text-[#34D399]">
              {incident ? '1 IN ALARM' : '0 IN ALARM'}
            </div>
            <div className="text-[11px] font-mono text-[#64748B] mt-1 truncate">
              {incident ? `${incident.alarm_name}` : 'All CloudWatch alarms OK in ' + (user?.awsRegion ?? 'us-east-1')}
            </div>
          </div>

          {/* KPI 4: Infrastructure State */}
          <div className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-4.5 transition-all hover:border-[#334155]">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] font-semibold">Infrastructure Drift</div>
            <div className={`text-[28px] sm:text-[32px] font-extrabold font-mono mt-1 ${
              incident ? ((incident.drift_report.is_above_threshold ?? true) ? 'text-[#34D399]' : 'text-[#FBBF24]') : 'text-[#34D399]'
            }`}>
              {incident ? `${incident.drift_report.final_confidence.toFixed(2)}` : '0 DRIFT'}
            </div>
            <div className="text-[11px] font-mono text-[#64748B] mt-1 flex items-center justify-between">
              <span>{incident ? `decay -${incident.drift_report.drift_penalty.toFixed(2)}` : 'Terraform state synced'}</span>
              <span className="text-[#34D399] font-bold">
                {incident ? (incident.drift_report.is_above_threshold ? `SAFE >= 0.65` : `BELOW 0.65`) : 'MATCHED'}
              </span>
            </div>
          </div>
        </section>

        {/* Main Grid: Visual Graph & Telemetry on Left, Action & Checks on Right */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Column (7/12) */}
          <div className="xl:col-span-7 flex flex-col gap-6 min-w-0">
            <CausalGraph status={status} incident={incident} onNodeSelect={handleFocusPanel} />
            <div
              ref={alertPanelRef}
              className={`rounded-2xl transition-all ${
                highlightedPanel === 'alert' ? 'ring-2 ring-red-500/70 shadow-[0_0_24px_rgba(239,68,68,0.25)]' : ''
              }`}
            >
              <TelemetryChart status={status} telemetry={telemetry} />
            </div>
          </div>

          {/* Right Column (5/12) */}
          <div className="xl:col-span-5 flex flex-col gap-6 min-w-0">
            {/* RECOMMENDED FIX CARD */}
            <section
              ref={matchPanelRef}
              className={`bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 shadow-xl relative overflow-hidden transition-all ${
                highlightedPanel === 'match' ? 'ring-2 ring-sky-400/75 shadow-[0_0_24px_rgba(56,189,248,0.25)]' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-[#34D399] tracking-wider uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                  RECOMMENDED FIX
                </span>
                <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  (incident?.sandbox_run.badge ?? 'VERIFIED_SAFE') === 'VERIFIED_SAFE'
                    ? 'text-[#34D399] bg-emerald-500/10 border-emerald-500/30'
                    : 'text-red-400 bg-red-500/10 border-red-500/30'
                }`}>
                  {(incident?.sandbox_run.badge ?? 'VERIFIED_SAFE') === 'VERIFIED_SAFE'
                    ? `Passed Sandbox (${incident?.sandbox_run.passed_count ?? 3}/${incident?.sandbox_run.total_count ?? 3})`
                    : `Unverified (${incident?.sandbox_run.passed_count ?? 0}/${incident?.sandbox_run.total_count ?? 3})`}
                </span>
              </div>

              <h2 className="text-[18px] font-extrabold text-white mt-2.5 tracking-tight">
                {incident?.recommended_fix.title ?? 'Raise reserved concurrency 50 to 120'}
              </h2>

              <p className="text-[13px] text-[#94A3B8] mt-1.5 mb-3.5 leading-relaxed">
                {incident?.recommended_fix.description ??
                  'Same recovery action engineers used on INC-1187. Passed 3 of 3 checks in the sandbox before reaching you.'}
              </p>

              {/* Terminal CLI snippet with header & copy button */}
              <div className="mb-4 bg-[#06090F] border border-[#1E293B] rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#1E293B] bg-[#0B0F17]">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#94A3B8]">
                    <Terminal className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>aws-cli &middot; {incident?.recommended_fix.action_name ?? 'lambda:PutFunctionConcurrency'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(recommendedCli, 'recommended-cli', 'AWS CLI command copied to clipboard')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#111827] border border-[#1E293B] text-[11px] font-mono text-[#CBD5E1] hover:text-white hover:border-[#334155] transition-colors cursor-pointer"
                    title="Copy command"
                  >
                    {copiedId === 'recommended-cli' ? (
                      <>
                        <Check className="w-3 h-3 text-[#34D399]" />
                        <span className="text-[#34D399]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="m-0 p-3.5 font-mono text-[12px] text-[#E2E8F0] leading-relaxed overflow-x-auto">
{recommendedCli}
                </pre>
              </div>

              {/* Approve Button */}
              <button
                type="button"
                onClick={handleApprove}
                disabled={status !== 'incident'}
                className={`w-full min-h-[48px] rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 transition-all ${
                  status === 'resolved'
                    ? 'bg-emerald-500/15 text-[#34D399] border border-emerald-500/40 cursor-default'
                    : status === 'escalated'
                    ? 'bg-red-500/10 text-red-400 border border-red-500/30 cursor-not-allowed'
                    : status === 'verifying'
                    ? 'bg-[#10B981]/70 text-[#04201B] cursor-wait'
                    : 'bg-[#10B981] text-[#04201B] hover:bg-[#34D399] shadow-[0_0_24px_rgba(16,185,129,0.3)] active:scale-[0.98] cursor-pointer'
                }`}
              >
                {status === 'incident' && (
                  <>
                    <ShieldCheck className="w-4.5 h-4.5" />
                    <span>Approve and apply verified fix</span>
                  </>
                )}
                {status === 'verifying' && (
                  <>
                    <span className="w-4 h-4 border-2 border-[#04201B] border-t-transparent rounded-full animate-spin"></span>
                    <span>Validating &amp; Applying to AWS...</span>
                  </>
                )}
                {status === 'resolved' && (
                  <>
                    <CheckCircle2 className="w-4.5 h-4.5 text-[#34D399]" />
                    <span>Fix Applied &amp; Verified in Production</span>
                  </>
                )}
                {status === 'escalated' && (
                  <>
                    <AlertTriangle className="w-4.5 h-4.5 text-red-400" />
                    <span>Escalated to Tier 3 SRE</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleRejectEscalate}
                disabled={status !== 'incident'}
                className={`w-full mt-2.5 min-h-[40px] rounded-xl bg-transparent border border-[#1E293B] text-[13px] font-semibold transition-colors ${
                  status === 'incident'
                    ? 'text-[#94A3B8] hover:text-white hover:bg-[#111827] hover:border-[#334155] cursor-pointer'
                    : 'text-[#475569] opacity-60 cursor-not-allowed'
                }`}
              >
                {status === 'escalated' ? 'Escalated to Tier 3 on-call SRE' : 'Reject and escalate'}
              </button>
            </section>

            {/* WHY CONFIDENCE DROPPED CARD */}
            <section
              ref={driftPanelRef}
              className={`bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 shadow-xl transition-all ${
                highlightedPanel === 'drift' ? 'ring-2 ring-amber-400/75 shadow-[0_0_24px_rgba(245,158,11,0.25)]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-white">Why confidence dropped</h2>
                <button
                  type="button"
                  onClick={() => setIsDriftModalOpen(true)}
                  className="text-[11px] font-mono text-[#FBBF24] font-bold hover:text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Inspect AST &gt;</span>
                </button>
              </div>

              <div className="font-mono text-[12px] text-[#94A3B8] mt-1.5 mb-2.5">
                {incident?.drift_report.base_similarity.toFixed(2) ?? '0.91'} &times; (1 - {incident?.drift_report.drift_penalty.toFixed(2) ?? '0.19'}) = <span className="text-[#FBBF24] font-bold">{incident?.drift_report.final_confidence.toFixed(2) ?? '0.74'}</span>
              </div>

              <div className="h-2 rounded-full bg-[#06090F] border border-[#1E293B] overflow-hidden mb-3.5">
                <div
                  className="h-full bg-gradient-to-r from-[#F59E0B] to-[#10B981]"
                  style={{ width: `${Math.round((incident?.drift_report.final_confidence ?? 0.74) * 100)}%` }}
                ></div>
              </div>

              <div className="flex flex-col gap-2 font-mono text-[12px]">
                {(incident?.drift_report.changes ?? [
                  { symbol: '~', summary: 'lambda.checkout-api memory 512 → 1024', weight: 0.07 },
                  { symbol: '~', summary: 'rds.main class t3.medium → m5.large', weight: 0.07 },
                  { symbol: '+', summary: 'security_group_rule.cache added', weight: 0.05 },
                ]).map((chg, idx) => (
                  <div key={idx} className="bg-[#06090F] rounded-lg p-2.5 flex items-center gap-2 border border-[#1E293B]">
                    <span className={chg.symbol === '+' ? 'text-[#34D399] font-bold' : chg.symbol === '-' ? 'text-red-400 font-bold' : 'text-[#FBBF24] font-bold'}>{chg.symbol}</span>
                    <span className="text-[#CBD5E1] truncate">{chg.summary}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* SANDBOX CHECKS CARD */}
            <section
              ref={sandboxPanelRef}
              className={`bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 shadow-xl transition-all ${
                highlightedPanel === 'sandbox' ? 'ring-2 ring-emerald-400/75 shadow-[0_0_24px_rgba(16,185,129,0.25)]' : ''
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-bold text-white">Sandbox checks</h2>
                <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  (incident?.sandbox_run.badge ?? 'VERIFIED_SAFE') === 'VERIFIED_SAFE'
                    ? 'text-[#34D399] bg-emerald-500/10 border-emerald-500/30'
                    : 'text-red-400 bg-red-500/10 border-red-500/30'
                }`}>
                  {incident ? `${incident.sandbox_run.passed_count}/${incident.sandbox_run.total_count} Passed` : '3/3 Passed'}
                </span>
              </div>

              <div className="flex flex-col gap-2.5 text-[13px]">
                {(incident?.sandbox_run.checks ?? [
                  { name: 'Broken state recreated', passed: true, detail: '' },
                  { name: 'Historical fix executed without error', passed: true, detail: '' },
                  { name: 'Simulated health check returned 200 OK', passed: true, detail: '' },
                ]).map((chk, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 text-[#E2E8F0]">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                      chk.passed
                        ? 'bg-emerald-500/15 text-[#34D399] border-emerald-500/40'
                        : 'bg-red-500/15 text-red-400 border-red-500/40'
                    }`}>
                      {chk.passed ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <span>{chk.name}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-[#1E293B] text-[12px] text-[#94A3B8] leading-relaxed">
                Verified inside an isolated <span className="font-mono text-[#CBD5E1]">moto</span> AWS sandbox before reaching production approval.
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
