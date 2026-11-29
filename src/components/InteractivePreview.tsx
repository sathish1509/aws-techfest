import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, ShieldCheck, Zap, ArrowRight, Play, RotateCcw, Activity, Shield } from 'lucide-react';
import confetti from 'canvas-confetti';

export const InteractivePreview: React.FC = () => {
  const [status, setStatus] = useState<'awaiting' | 'verifying' | 'applied'>('awaiting');

  const handleApprove = () => {
    if (status === 'awaiting') {
      setStatus('verifying');
      setTimeout(() => {
        setStatus('applied');
        try {
          confetti({
            particleCount: 65,
            spread: 60,
            origin: { y: 0.7 },
            colors: ['#10B981', '#059669', '#34D399']
          });
        } catch (e) {}
      }, 1600);
    }
  };

  const handleReset = () => {
    setStatus('awaiting');
  };

  return (
    <div className="max-w-[980px] mx-auto mt-14 bg-[#0B0F19] rounded-2xl border border-[#1E293B] shadow-[0_25px_70px_rgba(15,23,42,0.25)] text-left overflow-hidden transition-all duration-300 hover:border-emerald-500/40 text-white">
      {/* Window Title Bar */}
      <div className="flex items-center gap-2 px-4.5 py-3.5 border-b border-[#1E293B] bg-[#0E1424]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/80"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/80"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]/80"></span>
        </div>
        
        <div className="ml-3 flex items-center gap-2 font-mono text-[12px] text-[#94A3B8]">
          <span className="text-[#10B981] font-semibold">INC-2041</span>
          <span>&middot;</span>
          <span className="truncate">checkout-api 5xx spike (AWS Lambda)</span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <AnimatePresence mode="wait">
            {status === 'awaiting' && (
              <motion.span
                key="awaiting"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="text-[11px] font-semibold text-[#F5B84A] bg-[#F5A524]/15 border border-[#F5A524]/30 rounded-full px-2.5 py-0.5 flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5B84A] animate-ping"></span>
                Awaiting approval
              </motion.span>
            )}
            {status === 'verifying' && (
              <motion.span
                key="verifying"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 rounded-full px-2.5 py-0.5 flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-spin"></span>
                Sandbox validating...
              </motion.span>
            )}
            {status === 'applied' && (
              <motion.span
                key="applied"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/40 rounded-full px-2.5 py-0.5 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Verified &amp; Resolved
              </motion.span>
            )}
          </AnimatePresence>

          {status === 'applied' && (
            <button
              onClick={handleReset}
              className="text-[11px] text-[#94A3B8] hover:text-white flex items-center gap-1 bg-[#1E293B] px-2 py-0.5 rounded border border-[#334155] transition-colors cursor-pointer"
              title="Reset simulation"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-5 flex flex-col gap-3.5">
        {/* 4 Node Chain Pipeline */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Node 1: Alert */}
          <div className="bg-[#141B2D] border border-red-500/30 rounded-xl p-3.5 relative overflow-hidden group">
            <div className="text-[11px] text-[#94A3B8] tracking-wider uppercase font-semibold flex items-center justify-between">
              <span>ALERT</span>
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></span>
            </div>
            <div className="font-semibold mt-1.5 text-white text-[14px]">5xx rate &gt; 5%</div>
            <div className="text-[11px] text-red-400 font-mono mt-1">CloudWatch Alarm</div>
          </div>

          {/* Node 2: Past Match */}
          <div className="bg-[#141B2D] border border-blue-500/30 rounded-xl p-3.5 relative group">
            <div className="text-[11px] text-[#94A3B8] tracking-wider uppercase font-semibold flex items-center justify-between">
              <span>PAST MATCH</span>
              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
            </div>
            <div className="font-semibold mt-1.5 text-white text-[14px]">INC-1187 &middot; 0.91</div>
            <div className="text-[11px] text-blue-300 font-mono mt-1">CloudTrail Mined</div>
          </div>

          {/* Node 3: Drift Decay */}
          <div className="bg-[#141B2D] border border-amber-500/30 rounded-xl p-3.5 relative group">
            <div className="text-[11px] text-[#94A3B8] tracking-wider uppercase font-semibold flex items-center justify-between">
              <span>DRIFT DECAY</span>
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            </div>
            <div className="font-semibold mt-1.5 text-[#F5B84A] text-[14px]">Confidence 0.74</div>
            <div className="text-[11px] text-amber-300 font-mono mt-1">3 Terraform diffs</div>
          </div>

          {/* Node 4: Sandbox */}
          <div className="bg-[#0C1F1C] border border-[#10B981]/50 rounded-xl p-3.5 relative overflow-hidden group shadow-[0_0_20px_rgba(16,185,129,0.12)]">
            <div className="text-[11px] text-[#94A3B8] tracking-wider uppercase font-semibold flex items-center justify-between">
              <span>SANDBOX</span>
              <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
            </div>
            <div className="font-mono font-semibold text-[13px] mt-1.5 text-[#34D399] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              VERIFIED_SAFE
            </div>
            <div className="text-[11px] text-emerald-300/80 font-mono mt-1">Replayed in isolation</div>
          </div>
        </div>

        {/* Lower Row: Telemetry Chart & Interactive Action Panel */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Chart preview */}
          <div className="md:col-span-7 bg-[#141B2D] border border-[#1E293B] rounded-xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[12px] mb-2">
              <div className="flex items-center gap-3">
                <span className="text-[#94A3B8] font-medium">Service telemetry</span>
                <span className="flex items-center gap-1.5 text-[11px] text-red-400">
                  <span className="w-2 h-0.5 bg-red-400 rounded"></span> Error rate
                </span>
                <span className="flex items-center gap-1.5 text-[11px] text-blue-400">
                  <span className="w-2 h-0.5 bg-blue-400 rounded"></span> p95 latency
                </span>
              </div>
              <span className="text-[11px] font-mono text-[#10B981] font-semibold">
                {status === 'applied' ? 'Stabilized' : 'Spiking'}
              </span>
            </div>

            <div className="relative h-[95px] w-full pt-1">
              <svg viewBox="0 0 520 110" className="w-full h-full overflow-visible" aria-hidden="true">
                <line x1="0" y1="20" x2="520" y2="20" stroke="#1E293B" strokeDasharray="3 3" />
                <line x1="0" y1="60" x2="520" y2="60" stroke="#1E293B" strokeDasharray="3 3" />
                <line x1="0" y1="90" x2="520" y2="90" stroke="#1E293B" strokeDasharray="3 3" />

                <line x1="385" y1="0" x2="385" y2="110" stroke="#10B981" strokeWidth="1.5" strokeDasharray={status === 'applied' ? 'none' : '2 2'} />
                
                <motion.polyline
                  fill="none"
                  stroke="#60A5FA"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  animate={{
                    points: status === 'applied'
                      ? "0,86 90,84 150,86 175,26 230,16 300,22 360,18 385,40 410,85 450,86 520,85"
                      : "0,86 90,84 150,86 175,26 230,16 300,22 360,18 385,20 410,18 450,19 520,18"
                  }}
                  transition={{ duration: 0.8, ease: "easeInOut" }}
                />

                <motion.polyline
                  fill="none"
                  stroke="#F87171"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  animate={{
                    points: status === 'applied'
                      ? "0,98 90,97 150,98 175,44 230,36 300,40 360,34 385,56 410,95 450,98 520,97"
                      : "0,98 90,97 150,98 175,44 230,36 300,40 360,34 385,38 410,36 450,37 520,38"
                  }}
                  transition={{ duration: 0.8, ease: "easeInOut" }}
                />

                <circle cx="385" cy="40" r="4" fill="#10B981" className="animate-pulse" />
              </svg>
            </div>
          </div>

          {/* Action Box */}
          <div className="md:col-span-5 bg-[#141B2D] border border-[#1E293B] rounded-xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono text-[#94A3B8] uppercase tracking-wider mb-1">
                Verified Fix Action
              </div>
              <div className="font-mono text-[12px] text-[#CBD3E3] bg-[#0A0D14] p-2.5 rounded-lg border border-[#232B3A] truncate">
                put-function-concurrency 120
              </div>
            </div>

            <button
              onClick={handleApprove}
              disabled={status !== 'awaiting'}
              className={`w-full min-h-[44px] rounded-xl flex items-center justify-center gap-2 font-bold text-[14px] transition-all cursor-pointer ${
                status === 'applied'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                  : status === 'verifying'
                  ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40 cursor-wait'
                  : 'bg-[#10B981] text-white hover:bg-[#059669] shadow-md shadow-[#10B981]/20 active:scale-[0.98]'
              }`}
            >
              {status === 'awaiting' && (
                <>
                  <Zap className="w-4 h-4 fill-current" />
                  <span>Approve and apply</span>
                </>
              )}
              {status === 'verifying' && (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Executing sandbox checks...</span>
                </>
              )}
              {status === 'applied' && (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Fix applied successfully!</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
