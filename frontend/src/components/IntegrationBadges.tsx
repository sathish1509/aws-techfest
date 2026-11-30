import React from 'react';
import { motion } from 'framer-motion';

const integrations = [
  { name: 'AWS CloudTrail', role: 'Action Mining & Audit Trails', tag: 'MINING' },
  { name: 'Amazon CloudWatch', role: 'Real-time Alarms & Metrics', tag: 'TELEMETRY' },
  { name: 'Amazon EventBridge', role: 'Zero-latency Incident Bus', tag: 'EVENTS' },
  { name: 'AWS Lambda', role: 'Serverless Recovery Runner', tag: 'COMPUTE' },
  { name: 'Amazon Bedrock', role: 'Causal Memory Distillation', tag: 'BEDROCK AI' },
  { name: 'HashiCorp Terraform', role: 'AST Drift Calculation', tag: 'IAC DRIFT' },
];

export const IntegrationBadges: React.FC = () => {
  return (
    <section className="py-12 border-b border-[#1E293B] bg-[#070B12]">
      <div className="max-w-[1180px] mx-auto px-6 text-center">
        <div className="text-[12px] text-[#64748B] font-mono font-semibold tracking-[0.14em] uppercase">
          Native AWS &amp; Infrastructure Pipeline Integrations
        </div>

        <div className="flex flex-wrap justify-center gap-3 mt-6">
          {integrations.map((item, idx) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className="group relative inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#0F1623] border border-[#1E293B] hover:border-emerald-500/40 hover:bg-[#111827] transition-all cursor-default"
            >
              <span className="w-2 h-2 rounded-full bg-[#10B981]/80 group-hover:bg-[#34D399] group-hover:shadow-[0_0_8px_#10B981] transition-all"></span>
              <span className="font-semibold text-[13px] text-[#E2E8F0]">{item.name}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#06090F] border border-[#1E293B] text-[#94A3B8] group-hover:text-[#34D399] transition-colors">
                {item.tag}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
