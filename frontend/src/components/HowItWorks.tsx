import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { History, GitCompare, ShieldAlert, Sparkles, Check, ChevronRight, Terminal, Database, ArrowRight } from 'lucide-react';

const steps = [
  {
    num: '1',
    title: 'Remember',
    subtitle: 'Mined from CloudTrail',
    icon: History,
    desc: 'When an alarm fires, we find similar past incidents and the recovery actions engineers really took, mined directly from AWS CloudTrail logs.',
    pill: 'CloudTrail Mining',
    snippetTitle: 'Recovery Action Graph Match',
    snippet: `// Amazon Bedrock Vector Search over CloudTrail Actions
const match = await recoveryMemory.findSimilar({
  alarm: "checkout-api-5xx-spike",
  metric: "HTTPCode_Target_5XX_Count > 5%",
  threshold: 0.85
});
// Found: INC-1187 (similarity: 0.91)
// Historical Action: aws lambda put-function-concurrency --reserved 120`,
  },
  {
    num: '2',
    title: 'Doubt sensibly',
    subtitle: 'Terraform Drift Decay',
    icon: GitCompare,
    desc: "We diff today's Terraform against the state at the time of the old fix and lower confidence as the architecture drifts over time.",
    pill: 'Confidence Decay: 0.74',
    snippetTitle: 'Terraform State Diff Calculation',
    snippet: `// Confidence Decay Formula: BaseScore * (1 - DriftScore)
Base Similarity:  0.91 (INC-1187)
Infrastructure Drift: -0.19 (3 schema/config diffs)
  ~ aws_lambda_function.checkout_api (memory 512MB -> 1024MB)
  ~ aws_db_instance.main (t3.medium -> m5.large)
  + aws_security_group_rule.cache_ingress
Effective Confidence: 0.74 [PASSES THRESHOLD > 0.65]`,
  },
  {
    num: '3',
    title: 'Test first',
    subtitle: 'Isolated Sandbox Verification',
    icon: ShieldAlert,
    desc: 'The fix is replayed against the broken state in an isolated sandbox. It earns a VERIFIED_SAFE badge only if the synthetic health check passes 100%.',
    pill: 'VERIFIED_SAFE',
    snippetTitle: 'Sandbox Synthetic Test Matrix',
    snippet: `[1/3] PROVISIONING: Ephemeral microVM sandbox spun up (1.2s)
[2/3] FAULT INJECTION: 5xx threshold breach replicated (50 req/s)
[3/3] DRY-RUN EXECUTION: put-function-concurrency applied
      HealthCheck: GET /health/checkout -> HTTP 200 OK (38ms)
      P95 Latency: 2.8s -> 220ms
RESULT: VERIFIED_SAFE badge granted. Ready for human approval.`,
  },
  {
    num: '4',
    title: 'Approve and learn',
    subtitle: 'Bedrock Memory Distillation',
    icon: Sparkles,
    desc: 'One click applies the fix to production. Amazon Bedrock then distills what happened back into memory, so the next match is even smarter.',
    pill: 'Continuous Learning',
    snippetTitle: 'Continuous Memory Feedback Loop',
    snippet: `// Incident INC-2041 Resolved by On-Call Engineer
{
  "incident_id": "INC-2041",
  "resolution_time": "3m 42s",
  "applied_action": "lambda:put-function-concurrency@120",
  "post_verification_state": "HEALTHY",
  "knowledge_graph_updated": true,
  "drift_recalibrated": "2026-11-28T22:28:00Z"
}`,
  },
];

export const HowItWorks: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section className="py-24 bg-[#0B0F17] border-b border-[#1E293B]" id="how">
      <div className="max-w-[1180px] mx-auto px-6">
        <div className="max-w-[640px]">
          <div className="text-[12px] font-mono font-bold text-[#34D399] tracking-[0.12em] uppercase">
            Pipeline Architecture
          </div>
          <h2 className="mt-2.5 mb-3.5 text-[28px] sm:text-[38px] font-extrabold tracking-[-0.025em] leading-[1.12] text-white">
            From alarm to verified fix in four steps
          </h2>
          <p className="text-[17px] text-[#94A3B8] leading-relaxed">
            Every step is visible on the causal incident graph, so your team sees why a fix is recommended, not just what it is.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            const isSelected = activeStep === idx;
            return (
              <motion.div
                key={s.title}
                whileHover={{ y: -4 }}
                onClick={() => setActiveStep(idx)}
                className={`p-6 rounded-2xl border transition-all cursor-pointer relative flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#111827] border-[#10B981]/60 shadow-[0_0_28px_rgba(16,185,129,0.14)] ring-1 ring-[#10B981]/30'
                    : 'bg-[#0F1623] border-[#1E293B] hover:border-[#334155] hover:bg-[#111827]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[#10B981]/20 text-[#34D399] border-[#10B981]/40'
                          : 'bg-[#06090F] text-[#94A3B8] border-[#1E293B]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#06090F] border border-[#1E293B] text-[#94A3B8]">
                      STEP 0{s.num}
                    </span>
                  </div>

                  <h3 className="text-[18px] font-bold tracking-tight text-white mb-2">
                    {s.num}. {s.title}
                  </h3>
                  <p className="text-[14px] text-[#94A3B8] leading-[1.6]">
                    {s.desc}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#1E293B] flex items-center justify-between text-[12px] font-mono font-bold text-[#34D399]">
                  <span>Inspect trace</span>
                  <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Interactive Step Deep-Dive Inspector (Obsidian Black) */}
        <div className="mt-8 bg-[#06090F] rounded-2xl border border-[#1E293B] p-6 text-white overflow-hidden shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1E293B]">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981] animate-pulse"></span>
              <span className="font-mono text-[13px] text-[#CBD5E1]">
                Step {steps[activeStep].num}: {steps[activeStep].title} — Live Engine Trace
              </span>
            </div>
            <span className="text-[11px] font-mono px-3 py-1 rounded-full bg-[#111827] border border-[#1E293B] text-[#34D399] font-bold">
              {steps[activeStep].pill}
            </span>
          </div>

          <div className="mt-4">
            <div className="text-[12px] font-mono text-[#94A3B8] mb-2 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[#10B981]" />
              <span>{steps[activeStep].snippetTitle}</span>
            </div>
            <pre className="p-4 rounded-xl bg-[#0B0F17] border border-[#1E293B] font-mono text-[12px] sm:text-[13px] text-[#CBD5E1] overflow-x-auto leading-relaxed">
              <code>{steps[activeStep].snippet}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
