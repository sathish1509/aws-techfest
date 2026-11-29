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
    <section className="py-24 bg-[#F4F6F9]" id="compare">
      <div className="max-w-[1160px] mx-auto px-6">
        <div className="max-w-[640px]">
          <div className="text-[13px] font-bold text-[#10B981] tracking-[0.06em] uppercase">
            Compare
          </div>
          <h2 className="mt-2.5 mb-3.5 text-[28px] sm:text-[38px] font-bold tracking-[-0.025em] leading-[1.12] text-[#0F172A]">
            Not another runbook or chatbot
          </h2>
          <p className="text-[17px] text-[#64748B] leading-relaxed">
            See how deterministic, verified recovery changes on-call incident response compared to legacy workflows.
          </p>
        </div>

        <div className="mt-10 overflow-hidden border border-[#E2E8F0] rounded-2xl bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                  <th className="py-4.5 px-6 text-[13px] text-[#64748B] font-semibold w-1/4">
                    Capability
                  </th>
                  <th className="py-4.5 px-6 text-[13px] text-[#64748B] font-semibold w-3/8">
                    Typical approach (Runbooks / Chatbots)
                  </th>
                  <th className="py-4.5 px-6 text-[14px] text-[#059669] font-bold w-3/8 bg-emerald-50/50 border-l border-[#E2E8F0] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#10B981]" />
                    Mission Control
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rows.map((r, i) => (
                  <tr
                    key={r.feature}
                    className="hover:bg-[#F8FAFC] transition-colors"
                  >
                    <td className="py-4.5 px-6 font-semibold text-[14px] text-[#0F172A]">
                      {r.feature}
                    </td>
                    <td className="py-4.5 px-6 text-[14px] text-[#64748B] leading-relaxed">
                      <div className="flex items-start gap-2.5">
                        <span className="w-4 h-4 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5 text-[10px]">✕</span>
                        <span>{r.typical}</span>
                      </div>
                    </td>
                    <td className="py-4.5 px-6 text-[14px] font-medium text-[#0F172A] bg-emerald-50/20 border-l border-[#E2E8F0] leading-relaxed">
                      <div className="flex items-start gap-2.5">
                        <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 text-[10px]">✓</span>
                        <span className="font-semibold text-[#065F46]">{r.missionControl}</span>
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
