import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  ExternalLink, 
  Flame, 
  Activity, 
  Database, 
  Sliders, 
  ChevronRight, 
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

interface DashboardProps {
  onBackToSite: () => void;
  onOpenSettingsModal: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onBackToSite, onOpenSettingsModal }) => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [status, setStatus] = useState<'incident' | 'verifying' | 'resolved'>('incident');
  const [copied, setCopied] = useState(false);
  const [isDriftModalOpen, setIsDriftModalOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 3200);
  };

  const handleApprove = () => {
    if (status === 'incident') {
      setStatus('verifying');
      showToast('Executing verified fix in ephemeral AWS sandbox...');
      
      setTimeout(() => {
        setStatus('resolved');
        const operatorName = user ? user.name : 'On-Call SRE';
        showToast(`Fix applied by ${operatorName}! Latency restored to 210ms.`);
        try {
          confetti({
            particleCount: 85,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#10B981', '#059669', '#34D399', '#0B0F19']
          });
        } catch (e) {}
      }, 1800);
    }
  };

  const handleBreakService = () => {
    setStatus('incident');
    showToast('Mock service broken: CloudWatch 5xx alarm triggered!');
  };

  const handleCopyCommand = () => {
    const cmd = `aws lambda put-function-concurrency \\\n  --function-name checkout-api \\\n  --reserved-concurrent-executions 120`;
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
      />

      {/* Sidebar (Clean White + Emerald Active Button from Theme) */}
      <aside className="w-full md:w-[245px] shrink-0 bg-white border-r border-[#E2E8F0] p-5 flex flex-col gap-5">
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
        <nav className="flex flex-col gap-1 text-[13px] font-semibold" aria-label="Main navigation">
          {/* Active Incidents button in Emerald Green */}
          <button
            onClick={() => showToast('Viewing active incidents')}
            className="w-full px-3 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-bold flex items-center justify-between shadow-xs transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-white" />
              <span>Incidents</span>
            </div>
            <span className="rounded-full px-2 py-0.5 text-[11px] font-bold bg-white text-[#059669]">
              {status === 'resolved' ? '0' : '1'}
            </span>
          </button>

          <button
            onClick={() => showToast('Memory graph contains 128 indexed CloudTrail actions.')}
            className="w-full px-3 py-2.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-2.5 cursor-pointer text-left"
          >
            <Database className="w-4 h-4 text-[#94A3B8]" />
            <span>Memory graph</span>
          </button>

          <button
            onClick={() => setIsDriftModalOpen(true)}
            className="w-full px-3 py-2.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-2.5 cursor-pointer text-left"
          >
            <Sliders className="w-4 h-4 text-[#94A3B8]" />
            <span>Drift &amp; confidence</span>
          </button>

          <button
            onClick={() => showToast('Last sandbox run: Pass 3/3 in 1.4s.')}
            className="w-full px-3 py-2.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-2.5 cursor-pointer text-left"
          >
            <ShieldCheck className="w-4 h-4 text-[#94A3B8]" />
            <span>Sandbox runs</span>
          </button>
        </nav>

        {/* Memory Stats Box */}
        <div className="mt-auto border border-[#E2E8F0] rounded-xl p-3.5 bg-[#F8FAFC]">
          <div className="text-[10px] text-[#64748B] uppercase font-bold tracking-wider">
            Memory
          </div>
          <div className="text-[22px] font-extrabold font-mono text-[#0F172A] mt-1">
            128
          </div>
          <div className="text-[12px] text-[#64748B] leading-tight mt-0.5">
            past recoveries mined from CloudTrail
          </div>
        </div>
      </aside>

      {/* Main Command Center */}
      <main className="flex-1 p-5 sm:p-7 md:p-8 flex flex-col gap-6 overflow-y-auto">
        {/* Top Header */}
        <header className="flex flex-wrap gap-4 items-center justify-between pb-4 border-b border-[#E2E8F0] bg-transparent">
          <div>
            <div className="text-[12px] text-[#64748B] flex items-center gap-1.5 font-medium">
              <span>Incidents</span>
              <span>/</span>
              <span className="font-mono text-[#059669] font-bold">INC-2041</span>
            </div>

            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight text-[#0F172A]">
                checkout-api 5xx spike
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
          <div className="flex items-center gap-2.5">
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

        {/* 4 KPI Metric Cards (Crisp White + Theme Accents) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Key metrics">
          {/* KPI 1: Error rate */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">Error rate</div>
            <div className={`text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 ${
              status === 'resolved' ? 'text-[#10B981]' : 'text-[#DC2626]'
            }`}>
              {status === 'resolved' ? '0.08%' : '14.2%'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center justify-between">
              <span>threshold 5%</span>
              <span className={status === 'resolved' ? 'text-[#10B981] font-bold' : 'text-[#DC2626] font-bold'}>
                {status === 'resolved' ? 'Healthy' : '+9.2% breach'}
              </span>
            </div>
          </div>

          {/* KPI 2: p95 latency */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">p95 latency</div>
            <div className={`text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 ${
              status === 'resolved' ? 'text-[#10B981]' : 'text-[#DC2626]'
            }`}>
              {status === 'resolved' ? '210 ms' : '2.8 s'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center justify-between">
              <span>baseline 240 ms</span>
              <span className={status === 'resolved' ? 'text-[#10B981] font-bold' : 'text-[#DC2626] font-bold'}>
                {status === 'resolved' ? 'Optimal' : '11.6x slower'}
              </span>
            </div>
          </div>

          {/* KPI 3: Past match similarity */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">Past match similarity</div>
            <div className="text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 text-[#2563EB]">
              0.91
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              INC-1187 &middot; 5 months ago
            </div>
          </div>

          {/* KPI 4: Confidence after drift */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4.5 shadow-xs transition-colors">
            <div className="text-[12px] text-[#64748B] font-semibold">Confidence after drift</div>
            <div className="text-[26px] sm:text-[30px] font-extrabold font-mono mt-1 text-[#10B981]">
              0.74
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center justify-between">
              <span>decayed by -0.19</span>
              <span className="text-[#059669] font-bold">Safe &gt; 0.65</span>
            </div>
          </div>
        </section>

        {/* Main Grid: Visual Graph & Telemetry on Left, Action & Checks on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (7/12) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <CausalGraph status={status} />
            <TelemetryChart status={status} />
          </div>

          {/* Right Column (5/12) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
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
                Raise reserved concurrency 50 to 120
              </h2>

              <p className="text-[13px] text-[#64748B] mt-1.5 mb-3.5 leading-relaxed">
                Same recovery action engineers used on INC-1187. Passed 3 of 3 checks in the sandbox before reaching you.
              </p>

              {/* Code snippet with copy button */}
              <div className="relative group">
                <pre className="m-0 mb-4 bg-[#0B0F19] border border-[#1E293B] rounded-xl p-3.5 font-mono text-[12px] text-[#E2E8F0] leading-relaxed overflow-x-auto">
{`aws lambda put-function-concurrency \\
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
                onClick={() => showToast('Incident escalated to Tier 3 on-call SRE pager.')}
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
                0.91 &times; (1 - 0.19) = <span className="text-[#D97706] font-bold">0.74</span>
              </div>

              <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden mb-3.5">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-[#10B981]"
                  style={{ width: '74%' }}
                ></div>
              </div>

              <div className="flex flex-col gap-2 font-mono text-[12px]">
                <div className="bg-[#F8FAFC] rounded-lg p-2.5 flex items-center gap-2 border border-[#E2E8F0]">
                  <span className="text-amber-600 font-bold">~</span>
                  <span className="text-[#334155] truncate">lambda.checkout-api memory 512 &rarr; 1024</span>
                </div>
                <div className="bg-[#F8FAFC] rounded-lg p-2.5 flex items-center gap-2 border border-[#E2E8F0]">
                  <span className="text-amber-600 font-bold">~</span>
                  <span className="text-[#334155] truncate">rds.main class t3.medium &rarr; m5.large</span>
                </div>
                <div className="bg-[#F8FAFC] rounded-lg p-2.5 flex items-center gap-2 border border-[#E2E8F0]">
                  <span className="text-[#10B981] font-bold">+</span>
                  <span className="text-[#334155] truncate">security_group_rule.cache added</span>
                </div>
              </div>
            </section>

            {/* SANDBOX CHECKS CARD */}
            <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-bold text-[#0F172A]">Sandbox checks</h2>
                <span className="text-[11px] font-mono font-bold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  3/3 Passed
                </span>
              </div>

              <div className="flex flex-col gap-2.5 text-[13px]">
                <div className="flex items-center gap-2.5 text-[#334155]">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>Broken state recreated</span>
                </div>

                <div className="flex items-center gap-2.5 text-[#334155]">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>Historical fix executed without error</span>
                </div>

                <div className="flex items-center gap-2.5 text-[#334155]">
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span>Simulated health check returned 200 OK</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F1F5F9] text-[12px] text-[#64748B] leading-relaxed">
                Verified against an isolated ephemeral AWS sandbox container before being presented for human approval.
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
