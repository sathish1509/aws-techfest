import React from 'react';
import { motion } from 'framer-motion';
import type { IncidentStatus, TelemetryResponse } from '../api/client';

interface TelemetryChartProps {
  status: IncidentStatus;
  telemetry?: TelemetryResponse | null;
}

export const TelemetryChart: React.FC<TelemetryChartProps> = ({ status, telemetry }) => {
  const latencyPoints = telemetry?.latency_svg_points ?? (status === 'resolved'
    ? "0,128 60,126 120,129 170,127 195,50 230,34 280,42 330,36 380,44 400,46 425,98 455,124 500,128 560,126"
    : "0,128 60,126 120,129 170,127 195,50 230,34 280,42 330,36 380,44 400,42 425,38 455,36 500,34 560,35");

  const errorPoints = telemetry?.error_svg_points ?? (status === 'resolved'
    ? "0,140 60,139 120,141 170,140 195,70 230,58 280,64 330,56 380,62 400,64 425,110 455,136 500,140 560,139"
    : "0,140 60,139 120,141 170,140 195,70 230,58 280,64 330,56 380,62 400,60 425,56 455,54 500,52 560,53");

  const serviceName = telemetry?.service ?? 'checkout-api';
  const regionName = telemetry?.region ?? 'us-east-1';

  return (
    <section className="bg-[#0F1623] border border-[#1E293B] rounded-2xl p-5 md:p-6 shadow-xl">
      <div className="flex flex-wrap justify-between items-baseline gap-2 mb-4">
        <div>
          <h2 className="text-[16px] font-bold text-white tracking-tight flex items-center gap-2">
            <span>Live Service Health</span>
            <span className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-[#34D399] border border-emerald-500/30">
              10s Polling
            </span>
          </h2>
          <p className="text-[12px] text-[#94A3B8] font-mono mt-0.5">
            CloudWatch stream: {serviceName} ({regionName})
          </p>
        </div>

        <div className="flex items-center gap-4 text-[12px] font-mono">
          <div className="flex items-center gap-1.5 font-medium text-red-400">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]"></span>
            <span>Error rate (5xx)</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-sky-400">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8]"></span>
            <span>p95 Latency</span>
          </div>
        </div>
      </div>

      <div className="w-full relative bg-[#06090F] rounded-xl border border-[#1E293B] p-3.5">
        <svg viewBox="0 0 560 175" className="w-full h-auto overflow-visible" role="img" aria-label="Live Telemetry Graph">
          {/* Horizontal Reference Lines */}
          <g stroke="#1E293B" strokeWidth="1.25">
            <path d="M0 30H560" strokeDasharray="4 4" />
            <path d="M0 80H560" strokeDasharray="4 4" />
            <path d="M0 130H560" strokeDasharray="4 4" />
          </g>

          {/* Reference value labels */}
          <text x="5" y="26" fontSize="9" fill="#64748B" fontFamily="JetBrains Mono, monospace">3.0 s / 20%</text>
          <text x="5" y="76" fontSize="9" fill="#64748B" fontFamily="JetBrains Mono, monospace">1.5 s / 10%</text>
          <text x="5" y="126" fontSize="9" fill="#64748B" fontFamily="JetBrains Mono, monospace">250 ms / 0%</text>

          {/* Service Broken Marker Line */}
          <rect x="170" y="0" width="1.5" height="150" fill="#EF4444" opacity="0.5" />
          <g transform="translate(135, 16)">
            <rect x="-10" y="-12" width="90" height="18" rx="4" fill="#450A0A" stroke="#EF4444" strokeOpacity="0.4" />
            <text x="35" y="0" fontSize="9.5" fill="#FCA5A5" textAnchor="middle" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              Service broken
            </text>
          </g>

          {/* Target fix injection Marker Line */}
          <rect x="400" y="0" width="1.5" height="150" fill="#10B981" opacity={status === 'resolved' ? 0.9 : 0.45} />
          <g transform="translate(405, 16)">
            <rect x="0" y="-12" width="128" height="18" rx="4" fill="#064E3B" stroke="#10B981" strokeOpacity="0.45" />
            <text x="64" y="0" fontSize="9.5" fill="#6EE7B7" textAnchor="middle" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {status === 'resolved' ? 'Verified fix applied' : 'Target fix injection'}
            </text>
          </g>

          {/* p95 Latency Polyline */}
          <motion.polyline
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.6"
            strokeLinejoin="round"
            strokeLinecap="round"
            animate={{ points: latencyPoints }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          />

          {/* Error Rate Polyline */}
          <motion.polyline
            fill="none"
            stroke="#EF4444"
            strokeWidth="2.6"
            strokeLinejoin="round"
            strokeLinecap="round"
            animate={{ points: errorPoints }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          />

          {/* Critical points markers */}
          <circle cx="170" cy="127" r="4" fill="#EF4444" />
          <circle cx="230" cy="34" r="4" fill="#38BDF8" />
          {status === 'resolved' && (
            <circle cx="400" cy="46" r="4.5" fill="#10B981" className="animate-pulse" />
          )}

          {/* Timeline labels */}
          <text x="0" y="168" fontSize="10" fill="#64748B" fontFamily="JetBrains Mono, monospace">-10m</text>
          <text x="270" y="168" fontSize="10" fill="#64748B" fontFamily="JetBrains Mono, monospace">-5m</text>
          <text x="535" y="168" fontSize="10" fill="#64748B" fontFamily="JetBrains Mono, monospace">now</text>
        </svg>
      </div>
    </section>
  );
};
