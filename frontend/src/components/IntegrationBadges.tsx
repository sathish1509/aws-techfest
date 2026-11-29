import React from 'react';
import { motion } from 'framer-motion';

const integrations = [
  { name: 'AWS CloudTrail', role: 'Action Mining & Audit Trails', tag: 'Data Source' },
  { name: 'Amazon CloudWatch', role: 'Real-time Alarms & Metrics', tag: 'Telemetry' },
  { name: 'Amazon EventBridge', role: 'Zero-latency Incident Bus', tag: 'Events' },
  { name: 'AWS Lambda', role: 'Serverless Recovery Runner', tag: 'Compute' },
  { name: 'Amazon Bedrock', role: 'Incident Graph Memory & LLM', tag: 'Generative AI' },
  { name: 'HashiCorp Terraform', role: 'State Drift Calculation', tag: 'IaC' },
];

export const IntegrationBadges: React.FC = () => {
  return (
    <section className="py-12 border-b border-[#E4E8EF] bg-white">
      <div className="max-w-[1160px] mx-auto px-6 text-center">
        <div className="text-[13px] text-[#4B5565] font-semibold tracking-wide uppercase">
          Works seamlessly with the tools already in your AWS stack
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
              className="group relative inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#FAFBFC] border border-[#E4E8EF] hover:border-[#0F766E]/40 hover:bg-white hover:shadow-sm transition-all cursor-default"
            >
              <span className="w-2 h-2 rounded-full bg-[#0F766E]/70 group-hover:bg-[#0F766E] group-hover:scale-125 transition-all"></span>
              <span className="font-semibold text-[14px] text-[#0B1220]">{item.name}</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#EEF1F6] text-[#4B5565] group-hover:bg-teal-50 group-hover:text-[#0F766E] transition-colors">
                {item.tag}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

