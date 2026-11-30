import React, { useState } from 'react';
import { Sparkles, ArrowUpRight } from 'lucide-react';
import type { Incident, IncidentStatus } from '../api/client';

export type CausalNodeId = 'alert' | 'match' | 'drift' | 'sandbox';

interface CausalGraphProps {
  status: IncidentStatus;
  incident?: Incident | null;
  onNodeSelect?: (node: CausalNodeId) => void;
}

export const CausalGraph: React.FC<CausalGraphProps> = ({ status, incident, onNodeSelect }) => {
  const [selectedNode, setSelectedNode] = useState<CausalNodeId | null>(null);
  const serviceName = incident?.service ?? 'checkout-api';
  const matchId = incident?.past_match.incident_id ?? 'INC-1187';
  const rawMatchSummary = incident?.past_match.resolution_summary ?? 'Raise reserved concurrency 50 to 120';
  const shortMatchSummary = rawMatchSummary.length > 22 ? `${rawMatchSummary.slice(0, 21)}…` : rawMatchSummary;
  const similarity = incident?.past_match.similarity.toFixed(2) ?? '0.91';
  const confidence = incident?.drift_report.final_confidence.toFixed(2) ?? '0.74';
  const penalty = incident?.drift_report.drift_penalty.toFixed(2) ?? '0.19';
  const changeCount = incident?.drift_report.changes.length ?? 3;
  const badge = incident?.sandbox_run.badge ?? 'VERIFIED_SAFE';
  const passedChecks = incident?.sandbox_run.passed_count ?? 3;
  const totalChecks = incident?.sandbox_run.total_count ?? 3;

  const handleSelectNode = (node: CausalNodeId) => {
    setSelectedNode(node);
    onNodeSelect?.(node);
  };

  return (
    <section className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 md:p-6 shadow-xl">
      <div className="flex flex-wrap justify-between items-baseline gap-2 mb-4">
        <div>
          <h2 className="text-[16px] font-bold text-white tracking-tight flex items-center gap-2">
            <span>Interactive Causal Incident Graph</span>
            <span className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#06090F] text-[#34D399] border border-emerald-500/30 flex items-center gap-1 shadow-[0_0_12px_rgba(16,185,129,0.18)]">
              <Sparkles className="w-2.5 h-2.5" />
              Bedrock Causal DAG
            </span>
          </h2>
          <p className="text-[12px] text-[#94A3B8] mt-0.5">
            Click any node to inspect causality and jump to its verification panel
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 text-[11px] font-mono font-medium text-[#34D399] bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shadow-[0_0_6px_#10B981]"></span>
            <span>Verified Flow</span>
          </div>
          <div className={`flex items-center gap-1.5 text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full border ${
            status === 'resolved'
              ? 'text-[#94A3B8] bg-[#111827] border-[#1E293B]'
              : 'text-red-400 bg-red-500/10 border-red-500/30'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status === 'resolved' ? 'bg-[#64748B]' : 'bg-[#EF4444] animate-pulse'}`}></span>
            <span>{status === 'resolved' ? 'Alarm Cleared' : 'Active Alarm'}</span>
          </div>
          <span className="text-[11px] font-mono text-[#94A3B8] bg-[#06090F] px-2.5 py-0.5 rounded-md border border-[#1E293B]">
            DAG: 4 Nodes
          </span>
        </div>
      </div>

      <div className="w-full pb-1 bg-[#06090F] rounded-xl border border-[#1E293B] p-3 sm:p-4">
        <div className="w-full">
          <svg viewBox="0 0 760 190" className="w-full h-auto overflow-visible" role="img" aria-label="Incident Graph">
            <defs>
              <marker id="ar-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L10 5L0 10z" fill="#F59E0B" />
              </marker>
              <marker id="ar-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L10 5L0 10z" fill="#38BDF8" />
              </marker>
              <marker id="ar-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L10 5L0 10z" fill="#10B981" />
              </marker>
              <filter id="glow-red" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-emerald" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Base Static Wires */}
            <g stroke="#1E293B" strokeWidth="2.5" fill="none">
              <path d="M172 95H190" />
              <path d="M362 95H380" />
              <path d="M552 95H570" />
            </g>

            {/* Animated Directional Telemetry Edges */}
            <g fill="none" strokeWidth="2">
              <path
                d="M172 95H189"
                stroke={status === 'resolved' ? '#10B981' : '#38BDF8'}
                className="animate-flow"
                markerEnd={status === 'resolved' ? 'url(#ar-emerald)' : 'url(#ar-blue)'}
              />
              <path
                d="M362 95H379"
                stroke={status === 'resolved' ? '#10B981' : '#F59E0B'}
                className="animate-flow"
                markerEnd={status === 'resolved' ? 'url(#ar-emerald)' : 'url(#ar-amber)'}
              />
              <path
                d="M552 95H569"
                stroke="#10B981"
                className="animate-flow"
                markerEnd="url(#ar-emerald)"
              />
            </g>

            <g>
              {/* NODE 1: ALERT */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.015]"
                onClick={() => handleSelectNode('alert')}
              >
                {status !== 'resolved' && (
                  <rect
                    x="-2"
                    y="28"
                    width="177"
                    height="135"
                    rx="16"
                    fill="none"
                    stroke="#EF4444"
                    strokeOpacity={selectedNode === 'alert' ? 0.85 : 0.35}
                    strokeWidth={selectedNode === 'alert' ? 2 : 1.5}
                    filter="url(#glow-red)"
                  />
                )}
                <rect
                  x="0.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill={selectedNode === 'alert' ? '#1E1118' : '#140E16'}
                  stroke={status === 'resolved' ? '#334155' : '#EF4444'}
                  strokeOpacity={status === 'resolved' ? 0.7 : 0.65}
                  strokeWidth={selectedNode === 'alert' ? '2' : '1.25'}
                />
                <circle
                  cx="20"
                  cy="52"
                  r="5"
                  fill={status === 'resolved' ? '#10B981' : '#EF4444'}
                  className={status === 'resolved' ? '' : 'animate-pulse'}
                />
                <text x="32" y="56" fontSize="11" fill={status === 'resolved' ? '#34D399' : '#F87171'} letterSpacing="1" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  ALERT
                </text>
                <text x="16" y="84" fontSize="15" fontWeight="700" fill="#F8FAFC" fontFamily="Inter, sans-serif">
                  {status === 'resolved' ? '5xx cleared' : '5xx rate > 5%'}
                </text>
                <text x="16" y="104" fontSize="12" fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
                  {serviceName}
                </text>
                <rect x="16" y="124" width="128" height="22" rx="6" fill={status === 'resolved' ? '#064E3B' : '#450A0A'} fillOpacity="0.65" stroke={status === 'resolved' ? '#10B981' : '#EF4444'} strokeOpacity="0.35" />
                <text x="24" y="139" fontSize="10.5" fill={status === 'resolved' ? '#6EE7B7' : '#FCA5A5'} fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  CloudWatch Alarm
                </text>
              </g>

              {/* NODE 2: PAST MATCH */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.015]"
                onClick={() => handleSelectNode('match')}
              >
                {selectedNode === 'match' && (
                  <rect
                    x="-2"
                    y="28"
                    transform="translate(190, 0)"
                    width="177"
                    height="135"
                    rx="16"
                    fill="none"
                    stroke="#38BDF8"
                    strokeOpacity="0.8"
                    strokeWidth="2"
                  />
                )}
                <rect
                  x="190.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill={selectedNode === 'match' ? '#0E1C2F' : '#0D1524'}
                  stroke="#38BDF8"
                  strokeOpacity={selectedNode === 'match' ? 0.9 : 0.4}
                  strokeWidth={selectedNode === 'match' ? '2' : '1.25'}
                />
                <circle cx="210" cy="52" r="5" fill="#38BDF8" />
                <text x="222" y="56" fontSize="11" fill="#38BDF8" letterSpacing="1" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  PAST MATCH
                </text>
                <text x="206" y="84" fontSize="15" fontWeight="700" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace">
                  {matchId}
                </text>
                <text x="206" y="104" fontSize="11.5" fill="#94A3B8" fontFamily="Inter, sans-serif">
                  {shortMatchSummary}
                </text>
                <rect x="206" y="124" width="122" height="22" rx="6" fill="#0C4A6E" fillOpacity="0.55" stroke="#38BDF8" strokeOpacity="0.35" />
                <text x="214" y="139" fontSize="10.5" fill="#7DD3FC" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  similarity {similarity}
                </text>
              </g>

              {/* NODE 3: DRIFT DECAY */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.015]"
                onClick={() => handleSelectNode('drift')}
              >
                <rect
                  x="378"
                  y="28"
                  width="177"
                  height="135"
                  rx="16"
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity={selectedNode === 'drift' ? 0.85 : 0.25}
                  strokeWidth={selectedNode === 'drift' ? 2 : 1}
                  filter="url(#glow-amber)"
                />
                <rect
                  x="380.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill={selectedNode === 'drift' ? '#1E180B' : '#16130C'}
                  stroke="#F59E0B"
                  strokeOpacity={selectedNode === 'drift' ? 0.9 : 0.5}
                  strokeWidth={selectedNode === 'drift' ? '2' : '1.25'}
                />
                <circle cx="400" cy="52" r="5" fill="#F59E0B" />
                <text x="412" y="56" fontSize="11" fill="#FBBF24" letterSpacing="1" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  DRIFT DECAY
                </text>
                <text x="396" y="88" fontSize="24" fontWeight="800" fill="#FBBF24" fontFamily="JetBrains Mono, monospace">
                  {confidence}
                </text>
                <text x="396" y="108" fontSize="12" fill="#94A3B8" fontFamily="Inter, sans-serif">
                  {changeCount} infra changes
                </text>
                <rect x="396" y="124" width="132" height="22" rx="6" fill="#451A03" fillOpacity="0.65" stroke="#F59E0B" strokeOpacity="0.35" />
                <text x="404" y="139" fontSize="10.5" fill="#FCD34D" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  -{penalty} confidence
                </text>
              </g>

              {/* NODE 4: SANDBOX VERIFIED SAFE */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.015]"
                onClick={() => handleSelectNode('sandbox')}
              >
                <rect
                  x="568"
                  y="28"
                  width="177"
                  height="135"
                  rx="16"
                  fill="none"
                  stroke="#10B981"
                  strokeOpacity={selectedNode === 'sandbox' ? 0.9 : 0.4}
                  strokeWidth={selectedNode === 'sandbox' ? 2 : 1.5}
                  filter="url(#glow-emerald)"
                />
                <rect
                  x="570.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill={selectedNode === 'sandbox' ? '#082019' : '#091915'}
                  stroke="#10B981"
                  strokeOpacity={selectedNode === 'sandbox' ? 0.95 : 0.6}
                  strokeWidth={selectedNode === 'sandbox' ? '2' : '1.25'}
                />
                <circle cx="590" cy="52" r="5" fill="#10B981" className="animate-pulse" />
                <text x="602" y="56" fontSize="11" fill="#34D399" letterSpacing="1" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  SANDBOX
                </text>
                <text x="586" y="84" fontSize="15" fontWeight="700" fill="#F8FAFC" fontFamily="Inter, sans-serif">
                  Fix replayed
                </text>
                <rect x="586" y="98" width="128" height="26" rx="13" fill="#064E3B" fillOpacity="0.8" stroke="#10B981" strokeOpacity="0.55" strokeWidth="1" />
                <text x="650" y="115" fontSize="10.5" fontWeight="700" fill="#34D399" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                  {badge}
                </text>
                <text x="586" y="145" fontSize="11" fill="#94A3B8" fontFamily="JetBrains Mono, monospace">
                  {passedChecks} of {totalChecks} checks pass
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>

      {selectedNode && (
        <div className="mt-4 p-3.5 rounded-xl bg-[#06090F] border border-[#1E293B] flex flex-wrap items-start justify-between gap-3 text-[12px]">
          <div className="min-w-0 flex-1">
            {selectedNode === 'alert' && (
              <>
                <div className="font-mono font-bold text-red-400 uppercase tracking-wide text-[11px]">CloudWatch Alarm Trigger</div>
                <div className="text-white font-semibold mt-0.5">
                  Alarm: <span className="font-mono text-red-300">{incident?.alarm_name ?? `${serviceName}-5xx-spike`}</span> ({incident?.region ?? 'us-east-1'})
                </div>
                <div className="text-[#94A3B8] font-mono mt-0.5">
                  Error rate {incident?.kpis.error_rate_pct ?? 14.2}% &middot; p95 latency {incident?.kpis.p95_latency_ms ?? 2800} ms
                </div>
              </>
            )}
            {selectedNode === 'match' && (
              <>
                <div className="font-mono font-bold text-sky-400 uppercase tracking-wide text-[11px]">NumPy Similarity Match</div>
                <div className="text-white font-semibold mt-0.5">
                  Matched <span className="font-mono text-sky-300">{matchId}</span> (similarity {similarity}) &middot; Action: <span className="font-mono text-[#34D399]">{incident?.past_match.cloudtrail_action ?? 'lambda:PutFunctionConcurrency'}</span>
                </div>
                <div className="text-[#94A3B8] mt-0.5">{rawMatchSummary}</div>
              </>
            )}
            {selectedNode === 'drift' && (
              <>
                <div className="font-mono font-bold text-[#FBBF24] uppercase tracking-wide text-[11px]">Terraform Drift Decay</div>
                <div className="text-white font-semibold mt-0.5 font-mono">
                  Confidence decayed by -{penalty} across {changeCount} infra changes (final {confidence} &ge; {incident?.drift_report.safe_threshold ?? 0.65})
                </div>
                <div className="text-[#94A3B8] mt-0.5">{incident?.drift_report.safety_verdict}</div>
              </>
            )}
            {selectedNode === 'sandbox' && (
              <>
                <div className="font-mono font-bold text-[#34D399] uppercase tracking-wide text-[11px]">Moto Sandbox Verification</div>
                <div className="text-white font-semibold mt-0.5">
                  Run <span className="font-mono text-[#34D399]">{incident?.sandbox_run.run_id ?? 'sbx-local'}</span> &middot; {badge} ({passedChecks}/{totalChecks} in {incident?.sandbox_run.duration_ms ?? 45}ms)
                </div>
                <div className="text-[#94A3B8] font-mono mt-0.5">Engine: {incident?.sandbox_run.engine ?? 'moto-in-memory-aws'}</div>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onNodeSelect && (
              <button
                type="button"
                onClick={() => onNodeSelect(selectedNode)}
                className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#34D399] hover:text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-md cursor-pointer"
              >
                <span>Focus Panel</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              className="text-[11px] font-mono font-semibold text-[#94A3B8] hover:text-white px-2 py-1 rounded-md hover:bg-[#1E293B] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
