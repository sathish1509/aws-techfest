import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { Incident, IncidentStatus } from '../api/client';

interface CausalGraphProps {
  status: IncidentStatus;
  incident?: Incident | null;
}

export const CausalGraph: React.FC<CausalGraphProps> = ({ status, incident }) => {
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const serviceName = incident?.service ?? 'checkout-api';
  const matchId = incident?.past_match.incident_id ?? 'INC-1187';
  const similarity = incident?.past_match.similarity.toFixed(2) ?? '0.91';
  const confidence = incident?.drift_report.final_confidence.toFixed(2) ?? '0.74';
  const penalty = incident?.drift_report.drift_penalty.toFixed(2) ?? '0.19';
  const changeCount = incident?.drift_report.changes.length ?? 3;
  const badge = incident?.sandbox_run.badge ?? 'VERIFIED_SAFE';
  const passedChecks = incident?.sandbox_run.passed_count ?? 3;
  const totalChecks = incident?.sandbox_run.total_count ?? 3;

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 md:p-6 shadow-xs">
      <div className="flex flex-wrap justify-between items-baseline gap-2 mb-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#0F172A] tracking-tight flex items-center gap-2">
            <span>Interactive Causal Incident Graph</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#0B0F19] text-[#10B981] border border-emerald-500/30 flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              Bedrock AI Reasoning
            </span>
          </h2>
          <p className="text-[12px] text-[#64748B] mt-0.5">
            Real-time causal graph connecting CloudWatch alarm to verified sandbox fix
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#10B981] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
            <span>Verified Flow</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#EF4444] bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]"></span>
            <span>Active Alarm</span>
          </div>
          <span className="text-[11px] font-mono text-[#64748B] bg-[#F1F5F9] px-2.5 py-0.5 rounded-md border border-[#E2E8F0]">
            DAG: 4 Nodes
          </span>
        </div>
      </div>

      <div className="w-full pb-1">
        <div className="w-full">
          <svg viewBox="0 0 760 190" className="w-full h-auto overflow-visible" role="img" aria-label="Incident Graph">
            <defs>
              <marker id="ar-light" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L10 5L0 10z" fill="#94A3B8" />
              </marker>
              <marker id="ar-active-light" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 0L10 5L0 10z" fill="#10B981" />
              </marker>
            </defs>

            {/* Connecting Wire Paths */}
            <g stroke="#CBD5E1" strokeWidth="2" markerEnd="url(#ar-light)" fill="none">
              <path d="M172 95H190" stroke={status !== 'incident' ? '#10B981' : '#CBD5E1'} markerEnd={status !== 'incident' ? 'url(#ar-active-light)' : 'url(#ar-light)'} />
              <path d="M362 95H380" stroke={status !== 'incident' ? '#10B981' : '#CBD5E1'} markerEnd={status !== 'incident' ? 'url(#ar-active-light)' : 'url(#ar-light)'} />
              <path d="M552 95H570" stroke="#10B981" markerEnd="url(#ar-active-light)" />
            </g>

            {/* Light particle pulses */}
            <circle cx="181" cy="95" r="2.5" fill="#10B981" className="animate-ping" />
            <circle cx="371" cy="95" r="2.5" fill="#10B981" className="animate-ping" />
            <circle cx="561" cy="95" r="2.5" fill="#10B981" className="animate-ping" />

            <g>
              {/* NODE 1: ALERT */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.01]"
                onClick={() => setSelectedNode('alert')}
              >
                <rect
                  x="0.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill="#FFF5F5"
                  stroke={status === 'resolved' ? '#CBD5E1' : '#FCA5A5'}
                  strokeWidth="1.5"
                />
                <circle cx="20" cy="52" r="5" fill="#EF4444" className="animate-pulse" />
                <text x="32" y="56" fontSize="11" fill="#DC2626" letterSpacing="1" fontWeight="700" fontFamily="Inter, sans-serif">
                  ALERT
                </text>
                <text x="16" y="84" fontSize="15" fontWeight="700" fill="#0F172A" fontFamily="Inter, sans-serif">
                  5xx rate &gt; 5%
                </text>
                <text x="16" y="104" fontSize="12" fill="#64748B" fontFamily="Inter, sans-serif">
                  {serviceName}
                </text>
                <rect x="16" y="124" width="124" height="22" rx="6" fill="#FEE2E2" />
                <text x="24" y="139" fontSize="11" fill="#B91C1C" fontWeight="500" fontFamily="JetBrains Mono, monospace">
                  CloudWatch Alarm
                </text>
              </g>

              {/* NODE 2: PAST MATCH */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.01]"
                onClick={() => setSelectedNode('match')}
              >
                <rect
                  x="190.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill="#F8FAFC"
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                />
                <circle cx="210" cy="52" r="5" fill="#3B82F6" />
                <text x="222" y="56" fontSize="11" fill="#2563EB" letterSpacing="1" fontWeight="700" fontFamily="Inter, sans-serif">
                  PAST MATCH
                </text>
                <text x="206" y="84" fontSize="15" fontWeight="700" fill="#0F172A" fontFamily="Inter, sans-serif">
                  {matchId}
                </text>
                <text x="206" y="104" fontSize="12" fill="#64748B" fontFamily="Inter, sans-serif">
                  Raise concurrency
                </text>
                <rect x="206" y="124" width="112" height="22" rx="6" fill="#EFF6FF" />
                <text x="214" y="139" fontSize="11" fill="#1D4ED8" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  similarity {similarity}
                </text>
              </g>

              {/* NODE 3: DRIFT DECAY */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.01]"
                onClick={() => setSelectedNode('drift')}
              >
                <rect
                  x="380.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill="#FFFBEB"
                  stroke="#FDE68A"
                  strokeWidth="1.5"
                />
                <circle cx="400" cy="52" r="5" fill="#F59E0B" />
                <text x="412" y="56" fontSize="11" fill="#D97706" letterSpacing="1" fontWeight="700" fontFamily="Inter, sans-serif">
                  DRIFT DECAY
                </text>
                <text x="396" y="88" fontSize="24" fontWeight="800" fill="#B45309" fontFamily="Inter, sans-serif">
                  {confidence}
                </text>
                <text x="396" y="108" fontSize="12" fill="#64748B" fontFamily="Inter, sans-serif">
                  {changeCount} infra changes
                </text>
                <rect x="396" y="124" width="124" height="22" rx="6" fill="#FEF3C7" />
                <text x="404" y="139" fontSize="11" fill="#92400E" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  -{penalty} confidence
                </text>
              </g>

              {/* NODE 4: SANDBOX VERIFIED SAFE */}
              <g
                className="cursor-pointer transition-transform hover:scale-[1.01]"
                onClick={() => setSelectedNode('sandbox')}
              >
                <rect
                  x="570.5"
                  y="30.5"
                  width="172"
                  height="130"
                  rx="14"
                  fill="#F0FDF4"
                  stroke="#86EFAC"
                  strokeWidth="1.5"
                />
                <circle cx="590" cy="52" r="5" fill="#10B981" className="animate-pulse" />
                <text x="602" y="56" fontSize="11" fill="#059669" letterSpacing="1" fontWeight="700" fontFamily="Inter, sans-serif">
                  SANDBOX
                </text>
                <text x="586" y="84" fontSize="15" fontWeight="700" fill="#0F172A" fontFamily="Inter, sans-serif">
                  Fix replayed
                </text>
                <rect x="586" y="98" width="124" height="26" rx="13" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="1" />
                <text x="648" y="115" fontSize="11" fontWeight="700" fill="#15803D" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                  {badge}
                </text>
                <text x="586" y="145" fontSize="11" fill="#64748B" fontFamily="Inter, sans-serif">
                  {passedChecks} of {totalChecks} checks pass
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>

      {selectedNode && (
        <div className="mt-4 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-start justify-between gap-3 text-[12px]">
          <div>
            {selectedNode === 'alert' && (
              <>
                <div className="font-bold text-[#DC2626] uppercase tracking-wide text-[11px]">CloudWatch Alarm Trigger</div>
                <div className="text-[#0F172A] font-semibold mt-0.5">
                  Alarm: <span className="font-mono">{incident?.alarm_name ?? `${serviceName}-5xx-spike`}</span> ({incident?.region ?? 'us-east-1'})
                </div>
                <div className="text-[#64748B] mt-0.5">
                  Error rate {incident?.kpis.error_rate_pct ?? 14.2}% &middot; p95 latency {incident?.kpis.p95_latency_ms ?? 2800} ms
                </div>
              </>
            )}
            {selectedNode === 'match' && (
              <>
                <div className="font-bold text-[#2563EB] uppercase tracking-wide text-[11px]">NumPy Similarity Match</div>
                <div className="text-[#0F172A] font-semibold mt-0.5">
                  Matched <span className="font-mono">{matchId}</span> (similarity {similarity}) &middot; Action: <span className="font-mono">{incident?.past_match.cloudtrail_action ?? 'lambda:PutFunctionConcurrency'}</span>
                </div>
                <div className="text-[#64748B] mt-0.5">{incident?.past_match.resolution_summary ?? 'Raise reserved concurrency 50 to 120'}</div>
              </>
            )}
            {selectedNode === 'drift' && (
              <>
                <div className="font-bold text-[#D97706] uppercase tracking-wide text-[11px]">Terraform Drift Decay</div>
                <div className="text-[#0F172A] font-semibold mt-0.5">
                  Confidence decayed by -{penalty} across {changeCount} infra changes (final {confidence} &ge; {incident?.drift_report.safe_threshold ?? 0.65})
                </div>
                <div className="text-[#64748B] mt-0.5">{incident?.drift_report.safety_verdict}</div>
              </>
            )}
            {selectedNode === 'sandbox' && (
              <>
                <div className="font-bold text-[#059669] uppercase tracking-wide text-[11px]">Moto Sandbox Verification</div>
                <div className="text-[#0F172A] font-semibold mt-0.5">
                  Run <span className="font-mono">{incident?.sandbox_run.run_id ?? 'sbx-local'}</span> &middot; {badge} ({passedChecks}/{totalChecks} in {incident?.sandbox_run.duration_ms ?? 45}ms)
                </div>
                <div className="text-[#64748B] mt-0.5">Engine: {incident?.sandbox_run.engine ?? 'moto-in-memory-aws'}</div>
              </>
            )}
          </div>
          <button
            onClick={() => setSelectedNode(null)}
            className="text-[11px] font-semibold text-[#64748B] hover:text-[#0F172A] px-2 py-1 rounded-md hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </section>
  );
};
