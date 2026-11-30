import React, { useState } from 'react';
import { X, Activity, ExternalLink, Copy, Check, AlertTriangle, CheckCircle2, Terminal } from 'lucide-react';
import type { Incident, IncidentStatus } from '../api/client';

interface CloudWatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident?: Incident | null;
  status: IncidentStatus;
  fallbackRegion?: string;
}

interface LogEntry {
  timestamp: string;
  level: 'ERROR' | 'WARN' | 'INFO';
  stream: string;
  message: string;
}

function getSimulatedLogs(service: string, status: IncidentStatus): LogEntry[] {
  if (status === 'resolved') {
    if (service === 'payment-gateway') {
      return [
        { timestamp: '10:24:18.412Z', level: 'INFO', stream: '/aws/rds/instance/payment-gateway-db/postgresql', message: 'Parameter group prod-pg15 applied: max_connections=300 (active connections: 84/300)' },
        { timestamp: '10:24:22.109Z', level: 'INFO', stream: '/aws/lambda/payment-gateway', message: 'POST /v1/payments/authorize 200 OK duration=188ms pool_wait=2ms' },
        { timestamp: '10:24:29.884Z', level: 'INFO', stream: '/aws/cloudwatch/alarms', message: 'Alarm state transitioned ALARM -> OK (5xx error rate 0.08% <= 5.0%)' },
      ];
    }
    if (service === 'inventory-sync') {
      return [
        { timestamp: '10:24:16.204Z', level: 'INFO', stream: '/aws/sqs/inventory-dlq', message: 'MessageMoveTask completed: drained 100% of dead-letter backlog to inventory-sync-queue' },
        { timestamp: '10:24:21.550Z', level: 'INFO', stream: '/aws/lambda/inventory-sync', message: 'Processed SQS batch (size=25) status=200 OK duration=195ms' },
        { timestamp: '10:24:28.910Z', level: 'INFO', stream: '/aws/cloudwatch/alarms', message: 'Alarm state transitioned ALARM -> OK (5xx error rate 0.08% <= 5.0%)' },
      ];
    }
    return [
      { timestamp: '10:24:15.301Z', level: 'INFO', stream: '/aws/lambda/checkout-api', message: 'PutFunctionConcurrency applied: reserved_concurrent_executions=120' },
      { timestamp: '10:24:20.774Z', level: 'INFO', stream: '/aws/lambda/checkout-api', message: 'REPORT RequestId: 8c41e9a2 Duration: 204.12 ms Billed Duration: 205 ms Throttles: 0' },
      { timestamp: '10:24:27.441Z', level: 'INFO', stream: '/aws/cloudwatch/alarms', message: 'Alarm state transitioned ALARM -> OK (5xx error rate 0.08% <= 5.0%)' },
    ];
  }

  if (service === 'payment-gateway') {
    return [
      { timestamp: '10:21:03.118Z', level: 'ERROR', stream: '/aws/rds/instance/payment-gateway-db/postgresql', message: 'FATAL: remaining connection slots are reserved for superuser (max_connections=150)' },
      { timestamp: '10:21:05.642Z', level: 'ERROR', stream: '/aws/lambda/payment-gateway', message: 'HTTP 503 ServiceUnavailable: PoolAcquireTimeout after 3000ms on prod-pg15' },
      { timestamp: '10:21:09.004Z', level: 'WARN', stream: '/aws/cloudwatch/alarms', message: 'Threshold Crossed: HTTPCode_Target_5XX_Count (10.8%) > 5.0% for 3 datapoints' },
    ];
  }

  if (service === 'inventory-sync') {
    return [
      { timestamp: '10:21:01.882Z', level: 'WARN', stream: '/aws/sqs/inventory-dlq', message: 'ApproximateNumberOfMessagesVisible=412 exceeding DLQ alert threshold (50)' },
      { timestamp: '10:21:04.219Z', level: 'ERROR', stream: '/aws/lambda/inventory-sync', message: 'HTTP 502 BadGateway: downstream inventory cache stale while DLQ redrive paused' },
      { timestamp: '10:21:08.531Z', level: 'WARN', stream: '/aws/cloudwatch/alarms', message: 'Threshold Crossed: HTTPCode_Target_5XX_Count (7.4%) > 5.0% for 2 datapoints' },
    ];
  }

  return [
    { timestamp: '10:21:02.410Z', level: 'ERROR', stream: '/aws/lambda/checkout-api', message: 'Rate exceeded: ReservedConcurrentExecutions=50 saturated (429/503 Throttled)' },
    { timestamp: '10:21:04.992Z', level: 'ERROR', stream: '/aws/lambda/checkout-api', message: 'HTTP 503 ServiceUnavailable: upstream Lambda invocation throttled (p95=2800ms)' },
    { timestamp: '10:21:07.315Z', level: 'WARN', stream: '/aws/cloudwatch/alarms', message: 'Threshold Crossed: HTTPCode_Target_5XX_Count (14.2%) > 5.0% for 3 datapoints' },
  ];
}

export const CloudWatchModal: React.FC<CloudWatchModalProps> = ({
  isOpen,
  onClose,
  incident,
  status,
  fallbackRegion = 'us-east-1',
}) => {
  const [copiedArn, setCopiedArn] = useState(false);

  if (!isOpen) return null;

  const service = incident?.service ?? 'checkout-api';
  const region = incident?.region ?? fallbackRegion;
  const alarmName = incident?.alarm_name ?? `${service}-5xx-spike`;
  const alarmArn = `arn:aws:cloudwatch:${region}:849238184491:alarm:${alarmName}`;
  const awsConsoleUrl = `https://${region}.console.aws.amazon.com/cloudwatch/home?region=${region}#alarmsV2:alarm/${encodeURIComponent(alarmName)}`;

  const errorRate = incident?.kpis.error_rate_pct ?? (status === 'resolved' ? 0.08 : 14.2);
  const errorThreshold = incident?.kpis.error_threshold_pct ?? 5.0;
  const p95Latency = incident?.kpis.p95_latency_ms ?? (status === 'resolved' ? 210 : 2800);
  const latencyBaseline = incident?.kpis.latency_baseline_ms ?? 240;
  const logs = getSimulatedLogs(service, status);

  const handleCopyArn = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(alarmArn).catch(() => {});
    }
    setCopiedArn(true);
    setTimeout(() => setCopiedArn(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#0F131C] border border-[#232B3A] rounded-2xl w-full max-w-[720px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#1C212C] flex items-center justify-between bg-[#131722]">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${
              status === 'resolved'
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-red-500/10 text-red-400 border-red-500/30'
            }`}>
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-white">CloudWatch Alarm &amp; Live Logs</h3>
              <p className="text-[12px] text-[#98A1B5] font-mono">
                {alarmName} &middot; {region}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#98A1B5] hover:text-white hover:bg-[#1A202C] transition-colors cursor-pointer"
            aria-label="Close CloudWatch modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Alarm ARN & State */}
          <div className="bg-[#161C29] p-4 rounded-xl border border-[#2A3345] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-mono text-[#98A1B5] uppercase">Alarm State</div>
              {status === 'resolved' ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  OK &middot; Within Threshold
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-red-400 bg-red-950/60 border border-red-500/30 px-2.5 py-0.5 rounded-full">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {status === 'escalated' ? 'ALARM (Escalated)' : 'ALARM (Threshold Breached)'}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 bg-[#090C12] border border-[#1C212C] rounded-lg px-3 py-2">
              <span className="font-mono text-[11px] text-[#CBD3E3] truncate">{alarmArn}</span>
              <button
                type="button"
                onClick={handleCopyArn}
                className="text-[11px] text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedArn ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedArn ? 'Copied' : 'Copy ARN'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px] font-mono">
              <div className="bg-[#101521] border border-[#222B3D] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#98A1B5]">5xx Error Rate:</span>
                <span className={status === 'resolved' ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                  {errorRate}% (limit {errorThreshold}%)
                </span>
              </div>
              <div className="bg-[#101521] border border-[#222B3D] rounded-lg p-2.5 flex items-center justify-between">
                <span className="text-[#98A1B5]">p95 Latency:</span>
                <span className={status === 'resolved' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                  {p95Latency} ms (base {latencyBaseline} ms)
                </span>
              </div>
            </div>
          </div>

          {/* CloudWatch Log Insights */}
          <div>
            <div className="text-[12px] font-mono text-[#CBD3E3] font-semibold mb-2 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-teal-400" />
              <span>CloudWatch Logs Insights &middot; {service}</span>
            </div>

            <div className="rounded-xl bg-[#090C12] border border-[#1A202C] p-3.5 space-y-2.5 font-mono text-[11px]">
              {logs.map((entry, idx) => (
                <div key={idx} className="border-b border-[#141925] last:border-b-0 pb-2 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2 text-[#64748B]">
                    <span>{entry.timestamp}</span>
                    <span className={
                      entry.level === 'ERROR'
                        ? 'text-red-400 font-bold'
                        : entry.level === 'WARN'
                        ? 'text-amber-400 font-bold'
                        : 'text-emerald-400 font-bold'
                    }>
                      [{entry.level}]
                    </span>
                    <span className="text-[#94A3B8] truncate">{entry.stream}</span>
                  </div>
                  <div className="text-[#E2E8F0] mt-1 leading-relaxed">{entry.message}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1C212C] bg-[#131722] flex flex-wrap items-center justify-between gap-3">
          <a
            href={awsConsoleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1A2233] hover:bg-[#232D42] border border-[#2F3B54] text-teal-300 font-semibold text-[13px] transition-colors"
          >
            <span>Open in AWS Console</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#2DD4BF] text-[#04201B] font-bold text-[13px] hover:bg-[#5EEAD4] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
