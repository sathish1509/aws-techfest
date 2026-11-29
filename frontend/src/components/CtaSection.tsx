import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, LayoutDashboard, Shield, Sparkles } from 'lucide-react';

interface CtaSectionProps {
  onOpenDashboard: () => void;
}

export const CtaSection: React.FC<CtaSectionProps> = ({ onOpenDashboard }) => {
  return (
    <section id="cta" className="py-20 bg-[#F4F6F9]">
      <div className="max-w-[1160px] mx-auto px-6">
        <div className="bg-[#0B0F19] rounded-[28px] p-8 sm:p-14 md:p-16 text-center relative overflow-hidden shadow-2xl border border-[#1E293B] bg-[radial-gradient(700px_260px_at_50%_0,rgba(16,185,129,0.22),transparent)]">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1E293B_1px,transparent_1px),linear-gradient(to_bottom,#1E293B_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-25 pointer-events-none"></div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative z-10"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] font-mono text-[12px] mb-6">
              <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Zero-risk AWS Incident Automation</span>
            </div>

            <h2 className="mx-auto max-w-[660px] text-[30px] sm:text-[42px] font-extrabold tracking-[-0.025em] leading-[1.12] text-white">
              See a verified fix before it reaches production
            </h2>

            <p className="mt-4 mx-auto max-w-[540px] text-[17px] text-[#94A3B8] leading-relaxed">
              Break a mock service, watch the causal incident graph build in real-time, test in the sandbox, and approve the verified fix with confidence.
            </p>

            <div className="flex flex-wrap gap-3.5 justify-center mt-9 items-center">
              <button
                onClick={onOpenDashboard}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-xl font-bold text-[15px] text-white bg-[#10B981] hover:bg-[#059669] shadow-lg shadow-[#10B981]/25 hover:shadow-xl hover:shadow-[#10B981]/35 active:scale-[0.98] transition-all cursor-pointer"
              >
                <LayoutDashboard className="w-4.5 h-4.5" />
                <span>Launch Interactive Incident Demo</span>
              </button>

              <a
                href="#how"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl font-semibold text-[15px] text-white bg-transparent hover:bg-[#1E293B] border border-[#334155] hover:border-[#475569] transition-all cursor-pointer"
              >
                <span>Read how it works</span>
                <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
