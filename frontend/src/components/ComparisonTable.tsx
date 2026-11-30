import React from 'react';
import { motion } from 'framer-motion';
import { Check, X, Shield, Sparkles } from 'lucide-react';

const rows = [
  {
    feature: 'Source of fixes',
    typical: 'Static runbooks or generic AI chatbot suggestions',
    missionControl: 'Real recovery actions mined from CloudTrail logs',
    highlight: true,
  },
  {
    feature: 'Handling change',
    typical: 'Runbooks go stale; AI does not know the current state',
    missionControl: 'Confidence automatically discounted by Terraform drift',
    highlight: false,
  },
  {
    feature: 'Validation',
    typical: 'Blindly trusted, or reviewed manually by eye under pressure',
    missionControl: 'Replayed in ephemeral sandbox, badged VERIFIED_SAFE',
    highlight: true,
  },
  {
    feature: 'Learning loop',
    typical: 'Manual runbook updates that nobody writes after post-mortem',
    missionControl: 'Memory continuously updated after every approved fix',
    highlight: false,
  },
  {
    feature: 'Explainability',
    typical: 'Opaque markdown text output or conversational walls of text',
    missionControl: 'Visual causal graph from alert to verified fix',
    highlight: true,
  },
];

export const ComparisonTable: React.FC = () => {
  return (
    <section className="py-24 bg-[#0B0F17] border-b border-[#1E293B]" id="compare">
      <div className="max-w-[1180px] mx-auto px-6">
        <div className="max-w-[640px]">
          <div className="text-[12px] font-mono font-bold text-[#34D399] tracking-[0.12em] uppercase">
            Comparison
          </div>
          <h2 className="mt-2.5 mb-3.5 text-[28px] sm:text-[38px] font-extrabold tracking-[-0.025em] leading-[1.12] text-white">
            Not another runbook or chatbot
          </h2>
          <p className="text-[17px] text-[#94A3B8] leading-relaxed">
            See how deterministic, verified recovery changes on-call incident response compared to legacy workflows.
          </p>
        </div>

        <div className="mt-10 overflow-hidden border border-[#1E293B] rounded-2xl bg-[#0F1623] shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="bg-[#06090F] border-b border-[#1E293B]">
                  <th className="py-4.5 px-6 text-[12px] font-mono uppercase tracking-wider text-[#64748B] font-semibold w-1/4">
                    Capability
                  </th>
                  <th className="py-4.5 px-6 text-[12px] font-mono uppercase tracking-wider text-[#64748B] font-semibold w-3/8">
                    Typical approach (Runbooks / Chatbots)
                  </th>
                  <th className="py-4.5 px-6 text-[13px] font-mono uppercase tracking-wider text-[#34D399] font-bold w-3/8 bg-emerald-500/10 border-l border-[#1E293B] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#10B981]" />
                    Mission Control
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {rows.map((r) => (
                  <tr
                    key={r.feature}
                    className="hover:bg-[#111827] transition-colors"
                  >
                    <td className="py-4.5 px-6 font-semibold text-[14px] text-white">
                      {r.feature}
                    </td>
                    <td className="py-4.5 px-6 text-[14px] text-[#94A3B8] leading-relaxed">
                      <div className="flex items-start gap-2.5">
                        <span className="w-4 h-4 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0 mt-0.5 text-[10px]">✕</span>
                        <span>{r.typical}</span>
                      </div>
                    </td>
                    <td className="py-4.5 px-6 text-[14px] font-medium text-[#E2E8F0] bg-emerald-500/5 border-l border-[#1E293B] leading-relaxed">
                      <div className="flex items-start gap-2.5">
                        <span className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#34D399] flex items-center justify-center shrink-0 mt-0.5 text-[10px]">✓</span>
                        <span className="font-semibold text-[#D1FAE5]">{r.missionControl}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
