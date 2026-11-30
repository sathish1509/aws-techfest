import React from 'react';
import { X, GitCompare, FileCode } from 'lucide-react';
import type { DriftReport } from '../api/client';

interface DriftInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  driftReport?: DriftReport | null;
}

export const DriftInspectorModal: React.FC<DriftInspectorModalProps> = ({ isOpen, onClose, driftReport }) => {
  if (!isOpen) return null;

  const matchedId = driftReport?.matched_incident_id ?? 'INC-1187';
  const terraformPath = driftReport?.terraform_path ?? 'modules/checkout/main.tf';
  const baseSim = driftReport?.base_similarity.toFixed(2) ?? '0.91';
  const penalty = driftReport?.drift_penalty.toFixed(2) ?? '0.19';
  const finalConf = driftReport?.final_confidence.toFixed(2) ?? '0.74';
  const astDiff = driftReport?.ast_diff ?? `# 1. Lambda memory configuration changed 3 weeks ago
resource "aws_lambda_function" "checkout_api" {
- memory_size = 512
+ memory_size = 1024
  timeout     = 10
}`;
  const safetyVerdict = driftReport?.safety_verdict ??
    `Even with 3 infrastructural state changes since ${matchedId}, the core Lambda execution model and RDS endpoint remain compatible. Ephemeral sandbox replay confirms concurrency adjustment remains effective without causing cascading database pool exhaustion.`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#0F131C] border border-[#232B3A] rounded-2xl w-full max-w-[700px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#1C212C] flex items-center justify-between bg-[#131722]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center">
              <GitCompare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-white">Terraform Architecture Drift Inspector</h3>
              <p className="text-[12px] text-[#98A1B5]">
                Diff between {matchedId} resolution state and today's main branch
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#98A1B5] hover:text-white hover:bg-[#1A202C] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="bg-[#161C29] p-4 rounded-xl border border-[#2A3345] flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono text-[#98A1B5] uppercase">Confidence Decay Formula</div>
              <div className="text-[15px] font-mono font-bold text-teal-400 mt-1">
                Base Match ({baseSim}) &times; [1.0 - Drift Penalty ({penalty})] = <span className="text-white">{finalConf}</span>
              </div>
            </div>
            <span className="text-[12px] font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-3 py-1 rounded-full">
              -{penalty} Penalty Applied
            </span>
          </div>

          <div>
            <div className="text-[12px] font-mono text-[#CBD3E3] font-semibold mb-2 flex items-center gap-2">
              <FileCode className="w-4 h-4 text-teal-400" />
              <span>{terraformPath} &middot; AST Diff</span>
            </div>

            <pre className="p-4 rounded-xl bg-[#090C12] border border-[#1A202C] font-mono text-[12px] text-[#C3CCE0] overflow-x-auto leading-relaxed">
{astDiff}
            </pre>
          </div>

          <div className="text-[12px] text-[#98A1B5] leading-relaxed bg-[#121620] p-3.5 rounded-xl border border-[#1C212C]">
            <b className="text-[#CBD3E3]">Safety Verdict:</b> {safetyVerdict}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1C212C] bg-[#131722] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#2DD4BF] text-[#04201B] font-bold text-[13px] hover:bg-[#5EEAD4] transition-colors"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
