import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Sparkles, ArrowRight, Play, CheckCircle, Terminal, Layers } from 'lucide-react';
import { InteractivePreview } from './InteractivePreview';

interface HeroProps {
  onOpenDashboard: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenDashboard }) => {
  return (
    <section className="relative pt-20 pb-16 overflow-hidden bg-[radial-gradient(900px_380px_at_50%_-60px,#D1FAE5,transparent)]">
      <div className="max-w-[1160px] mx-auto px-6 text-center">
        {/* Floating pill badge */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 bg-white/95 backdrop-blur-sm border border-[#E2E8F0] rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[#334155] shadow-xs hover:border-[#10B981]/50 transition-colors cursor-default"
        >
          <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981] animate-pulse"></span>
          <span>Built on AWS CloudTrail, Bedrock &amp; Terraform</span>
        </motion.div>

        {/* Hero Title */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mt-6 mx-auto max-w-[860px] text-[36px] sm:text-[50px] md:text-[64px] font-extrabold tracking-[-0.035em] leading-[1.05] text-[#0F172A]"
        >
          Fix incidents with recovery you can{' '}
          <span className="text-[#10B981] relative inline-block">
            verify first
            <svg
              className="absolute -bottom-2 left-0 w-full text-emerald-300/60 -z-10"
              viewBox="0 0 300 12"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3 9C60 3 240 3 297 9"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </motion.h1>

        {/* Hero Description */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 mx-auto max-w-[640px] text-[18px] sm:text-[19px] leading-[1.55] text-[#64748B]"
        >
          Mission Control learns from how your engineers actually recovered before, checks how much your infrastructure has drifted since, and tests the fix in a sandbox before anyone touches production.
        </motion.p>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-wrap gap-3.5 justify-center mt-8 items-center"
        >
          <button
            onClick={onOpenDashboard}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl font-bold text-[15px] text-white bg-[#10B981] hover:bg-[#059669] shadow-[0_2px_4px_rgba(16,185,129,0.2),0_8px_20px_rgba(16,185,129,0.25)] hover:shadow-[0_4px_24px_rgba(16,185,129,0.35)] active:scale-[0.98] transition-all cursor-pointer group"
          >
            <span>Launch Live Incident Demo</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <a
            href="#how"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl font-bold text-[15px] text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#CBD5E1] active:scale-[0.98] transition-all cursor-pointer shadow-xs"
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
