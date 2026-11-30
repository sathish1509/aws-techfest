import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Sliders, ShieldCheck, Check, RefreshCw, Cpu, Server, Code } from 'lucide-react';

const incidentMemories = [
  { id: 'INC-1187', action: 'put-function-concurrency', service: 'AWS Lambda', similarity: 0.91, tag: 'High match' },
  { id: 'INC-0924', action: 'modify-db-instance --allocated-storage', service: 'Amazon RDS', similarity: 0.84, tag: 'Drift high' },
  { id: 'INC-1402', action: 'update-auto-scaling-group --min-size 8', service: 'Auto Scaling', similarity: 0.78, tag: 'Standard' },
];

export const FeatureDeepDive: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [driftPercent, setDriftPercent] = useState(19);
  const baseSimilarity = 0.91;
  const confidenceScore = (baseSimilarity * (1 - driftPercent / 100)).toFixed(2);
  const [testState, setTestState] = useState<'idle' | 'running' | 'passed'>('passed');

  const runSandboxTest = () => {
    setTestState('running');
    setTimeout(() => {
      setTestState('passed');
    }, 1200);
  };

  const filteredMemories = incidentMemories.filter(m => 
    m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.service.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section className="py-24 bg-[#070B12] border-b border-[#1E293B]" id="features">
      <div className="max-w-[1180px] mx-auto px-6">
        <div className="max-w-[640px]">
          <div className="text-[12px] font-mono font-bold text-[#34D399] tracking-[0.12em] uppercase">
            Verification Guarantees
          </div>
          <h2 className="mt-2.5 mb-3.5 text-[28px] sm:text-[38px] font-extrabold tracking-[-0.025em] leading-[1.12] text-white">
            Trust you can inspect
          </h2>
          <p className="text-[17px] text-[#94A3B8] leading-relaxed">
            Three deterministic guarantees separate Mission Control from fragile manual runbooks and hallucinating AI chatbots.
          </p>
        </div>

        {/* 3 Columns Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-12">
          {/* Card 1: Recovery Memory */}
          <div className="bg-[#0F1623] border border-[#1E293B] hover:border-[#334155] rounded-2xl p-6 flex flex-col justify-between transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[#34D399] flex items-center justify-center mb-4">
                <Cpu className="w-5 h-5" />
              </div>
              <h3 className="text-[19px] font-bold tracking-tight text-white mb-2">
                Recovery memory
              </h3>
              <p className="text-[14px] text-[#94A3B8] leading-[1.6]">
                No one has to write a runbook. Real recovery actions become a searchable, indexed memory of what worked.
              </p>

              {/* Interactive Searchable CloudTrail Memory Box (Obsidian Dark) */}
              <div className="mt-6 bg-[#06090F] rounded-xl p-4 text-white font-mono text-[12px] border border-[#1E293B]">
                <div className="flex items-center gap-2 mb-3 bg-[#0F1623] px-2.5 py-1.5 rounded-lg border border-[#1E293B]">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search past CloudTrail fixes..."
                    className="w-full bg-transparent text-[11px] text-white placeholder-[#64748B] focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  {filteredMemories.map(m => (
                    <div key={m.id} className="p-2.5 rounded-lg bg-[#0B0F17] border border-[#1E293B] text-[11px]">
                      <div className="flex justify-between items-center text-[#94A3B8]">
                        <span className="text-[#34D399] font-bold">{m.id}</span>
                        <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                          similarity {m.similarity}
                        </span>
                      </div>
                      <div className="text-[#CBD5E1] truncate mt-1">
                        action <span className="text-emerald-300">{m.action}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 text-[12px] font-mono text-[#64748B]">
              Indexed from CloudTrail API logs &amp; commit histories.
            </div>
          </div>

          {/* Card 2: Confidence Decay Score */}
          <div className="bg-[#0F1623] border border-[#1E293B] hover:border-[#334155] rounded-2xl p-6 flex flex-col justify-between transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[#FBBF24] flex items-center justify-center mb-4">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="text-[19px] font-bold tracking-tight text-white mb-2">
                Confidence Decay Score
              </h3>
              <p className="text-[14px] text-[#94A3B8] leading-[1.6]">
                Old fixes lose trust as your infrastructure changes, and you can see the exact diff behind the number.
              </p>

              {/* Interactive Confidence Decay Slider Box */}
              <div className="mt-6 bg-[#06090F] border border-[#1E293B] rounded-xl p-4.5">
                <div className="flex justify-between items-center font-mono text-[13px] text-[#CBD5E1]">
                  <span>Formula:</span>
                  <span className="font-bold text-[#34D399]">
                    {baseSimilarity} &times; (1 - {(driftPercent / 100).toFixed(2)}) = <span className="text-[16px] text-[#FBBF24]">{confidenceScore}</span>
                  </span>
                </div>

                <div className="h-2.5 rounded-full bg-[#111827] border border-[#1E293B] mt-3 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#F59E0B] to-[#10B981]"
                    style={{ width: `${Number(confidenceScore) * 100}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>

                <div className="mt-4 pt-3 border-t border-[#1E293B]">
                  <div className="flex justify-between text-[11px] font-medium text-[#94A3B8] mb-1">
                    <span>Simulate Terraform Drift:</span>
                    <span className="font-mono font-bold text-[#FBBF24]">{driftPercent}% drift</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={driftPercent}
                    onChange={(e) => setDriftPercent(Number(e.target.value))}
                    className="w-full h-1.5 bg-[#1E293B] rounded-lg appearance-none cursor-pointer accent-[#10B981]"
                  />
                  <div className="flex justify-between text-[10px] text-[#64748B] mt-1 font-mono">
                    <span>0% (Identical)</span>
                    <span>60% (Heavily drifted)</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 text-[12px] font-mono text-[#64748B]">
              Discounted by live Terraform state AST comparisons.
            </div>
          </div>

          {/* Card 3: Sandbox Verification */}
          <div className="bg-[#0F1623] border border-[#1E293B] hover:border-[#334155] rounded-2xl p-6 flex flex-col justify-between transition-all">
            <div>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[#34D399] flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-[19px] font-bold tracking-tight text-white mb-2">
                Sandbox verification
              </h3>
              <p className="text-[14px] text-[#94A3B8] leading-[1.6]">
                Fixes are replayed in a simulated AWS environment before an engineer approves anything.
              </p>

              {/* Interactive Sandbox Test Runner */}
              <div className="mt-6 bg-[#06090F] border border-[#1E293B] rounded-xl p-4.5">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono font-bold text-[11px] text-[#34D399] bg-emerald-500/10 border border-emerald-500/30 rounded-full px-3 py-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]"></span>
                    VERIFIED_SAFE
                  </span>
                  <button
                    type="button"
                    onClick={runSandboxTest}
                    disabled={testState === 'running'}
                    className="text-[11px] font-mono text-[#34D399] hover:text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${testState === 'running' ? 'animate-spin' : ''}`} />
                    Re-run tests
                  </button>
                </div>

                <div className="flex flex-col gap-2 font-mono text-[12px] text-[#CBD5E1]">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#10B981] stroke-[2.5]" />
                    <span>Broken state recreated</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#10B981] stroke-[2.5]" />
                    <span>Fix executed without error</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#10B981] stroke-[2.5]" />
                    <span>Health check returned 200 OK</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 text-[12px] font-mono text-[#64748B]">
              Zero-risk ephemeral execution before production touch.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
