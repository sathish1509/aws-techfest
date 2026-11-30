import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { InteractivePreview } from './InteractivePreview';

interface HeroProps {
  onOpenDashboard: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenDashboard }) => {
  return (
    <section className="relative pt-20 pb-20 overflow-hidden bg-[#0B0F17] telemetry-grid border-b border-[#1E293B]">
      <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_50%_-40px,rgba(16,185,129,0.18),transparent),radial-gradient(600px_300px_at_80%_20%,rgba(245,158,11,0.08),transparent)] pointer-events-none"></div>

      <div className="max-w-[1180px] mx-auto px-6 text-center relative z-10">
        {/* Floating pill badge */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 bg-[#111827]/90 backdrop-blur-md border border-[#1E293B] rounded-full px-4 py-1.5 text-[12px] font-mono font-semibold text-[#CBD5E1] shadow-lg hover:border-emerald-500/40 transition-colors cursor-default"
        >
          <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_10px_#10B981] animate-pulse"></span>
          <span>AWS CLOUDTRAIL &middot; TERRAFORM DRIFT &middot; MOTO SANDBOX</span>
        </motion.div>

        {/* Hero Title */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mt-7 mx-auto max-w-[920px] text-[40px] sm:text-[56px] md:text-[68px] font-extrabold tracking-[-0.04em] leading-[1.06] text-white"
        >
          Fix incidents with recovery{' '}
          <span className="block sm:inline">you can{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#34D399] via-[#10B981] to-[#FBBF24] relative inline-block">
              verify first
            </span>
          </span>
        </motion.h1>

        {/* Hero Description */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 mx-auto max-w-[680px] text-[17px] sm:text-[19px] leading-[1.65] text-[#94A3B8]"
        >
          Mission Control learns from real CloudTrail recoveries, discounts stale fixes against live Terraform drift, and proves every remediation inside an isolated AWS sandbox before anyone touches production.
        </motion.p>

        {/* Trust / Feature Highlights Bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] font-mono text-[#64748B]"
        >
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Real-time CloudWatch Sync
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
            Amazon Bedrock Reasoning
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            Zero-Risk Moto Sandbox
          </span>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-wrap gap-3.5 justify-center mt-8 items-center"
        >
          <button
            type="button"
            onClick={onOpenDashboard}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl font-bold text-[15px] text-[#04201B] bg-[#10B981] hover:bg-[#34D399] shadow-[0_0_28px_rgba(16,185,129,0.35)] active:scale-[0.98] transition-all cursor-pointer group"
          >
            <span>Launch Incident Command Center</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <a
            href="#how"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl font-bold text-[15px] text-[#E2E8F0] bg-[#111827] hover:bg-[#1E293B] border border-[#1E293B] hover:border-[#334155] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>See how it works</span>
          </a>
        </motion.div>

        {/* Live Interactive Preview Component */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
        >
          <InteractivePreview />
        </motion.div>
      </div>
    </section>
  );
};
