import React, { useState, useEffect } from 'react';
import { X, Key, Check, Copy, Server, Cpu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, type IntegrationsStatusResponse } from '../api/client';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { user, isAuthenticated } = useAuth();
  const [copiedToken, setCopiedToken] = useState(false);
  const [indexedActions, setIndexedActions] = useState<number>(128);
  const [integrations, setIntegrations] = useState<IntegrationsStatusResponse | null>(null);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) return;
    let active = true;
    void Promise.all([api.getMemory(), api.getIntegrationsStatus()])
      .then(([mem, status]) => {
        if (!active) return;
        setIndexedActions(mem.total_indexed_actions);
        setIntegrations(status);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, isAuthenticated]);

  if (!isOpen || !user) return null;

  const handleCopy = (text: string, setter: (val: boolean) => void) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#0F131C] border border-[#232B3A] rounded-2xl w-full max-w-[620px] shadow-2xl overflow-hidden flex flex-col text-white max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#1C212C] flex items-center justify-between bg-[#131722]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/30 flex items-center justify-center">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-white">Mission Control Settings</h3>
              <p className="text-[12px] text-[#98A1B5]">
                Manage connected AWS environments and API security tokens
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
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Active Session Info */}
          <div className="bg-[#141A26] p-4 rounded-xl border border-[#222B3D]">
            <div className="text-[11px] font-mono text-[#98A1B5] uppercase mb-1">Authenticated SRE Session</div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-[14px] text-white">{user.name} &middot; {user.role}</div>
                <div className="text-[12px] text-teal-400 font-mono mt-0.5">{user.email}</div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                ACTIVE SESSION
              </span>
            </div>

            <div className="mt-3 pt-3 border-t border-[#1C212C] flex items-center justify-between">
              <div className="text-[11px] font-mono text-[#98A1B5] truncate max-w-[360px]">
                Token: <span className="text-[#CBD3E3]">{user.sessionToken}</span>
              </div>
              <button
                onClick={() => handleCopy(user.sessionToken, setCopiedToken)}
                className="text-[11px] text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedToken ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* AWS Credentials Connection */}
          <div>
            <div className="text-[13px] font-bold text-white mb-2 flex items-center gap-2">
              <Server className="w-4 h-4 text-teal-400" />
              <span>Connected AWS Architecture</span>
            </div>

            <div className="space-y-2.5 font-mono text-[12px]">
              <div className="p-3 rounded-xl bg-[#090C12] border border-[#1C212C] flex justify-between items-center">
                <span className="text-[#98A1B5]">AWS_ACCOUNT_ID:</span>
                <span className="text-teal-300 font-semibold">{user.awsAccount}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#090C12] border border-[#1C212C] flex justify-between items-center">
                <span className="text-[#98A1B5]">AWS_DEFAULT_REGION:</span>
                <span className="text-[#CBD3E3]">{user.awsRegion}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#090C12] border border-[#1C212C] flex justify-between items-center">
                <span className="text-[#98A1B5]">AWS_ROLE_ARN:</span>
                <span className="text-[#CBD3E3] text-[11px] truncate max-w-[280px]">
                  arn:aws:iam::{user.awsAccount.replace(/-/g, '')}:role/MissionControlRecoveryRole
                </span>
              </div>
            </div>
          </div>

          {/* Amazon Bedrock, DynamoDB, S3 & CloudTrail status */}
          <div>
            <div className="text-[13px] font-bold text-white mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-teal-400" />
                <span>AI &amp; Data Pipeline Integrations</span>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                integrations?.use_real_aws
                  ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-950/60 text-amber-300 border-amber-500/30'
              }`}>
                {integrations?.use_real_aws ? 'USE_REAL_AWS=true' : 'Local Moto Mode'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
              <div className="p-3 rounded-xl bg-[#141A26] border border-[#222B3D]">
                <div className="flex items-center justify-between text-[#98A1B5] text-[11px] gap-2">
                  <span>Amazon Bedrock</span>
                  <span className={`font-mono font-bold ${
                    integrations?.bedrock.connected ? 'text-emerald-400' : 'text-amber-300'
                  }`}>
                    {integrations?.bedrock.connected ? 'Connected (AWS)' : 'Local Fallback'}
                  </span>
                </div>
                <div className="font-mono font-bold text-white mt-1 text-[11px] truncate">
                  {integrations?.bedrock.resource ?? 'amazon.nova-lite-v1:0'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#141A26] border border-[#222B3D]">
                <div className="flex items-center justify-between text-[#98A1B5] text-[11px] gap-2">
                  <span>Amazon DynamoDB</span>
                  <span className={`font-mono font-bold ${
                    integrations?.dynamodb.connected ? 'text-emerald-400' : 'text-amber-300'
                  }`}>
                    {integrations?.dynamodb.connected ? 'Connected (AWS)' : 'Local Moto Mode'}
                  </span>
                </div>
                <div className="font-mono font-bold text-white mt-1 text-[11px] truncate">
                  {integrations?.dynamodb.resource ?? 'mission-control-incident-memory'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#141A26] border border-[#222B3D]">
                <div className="flex items-center justify-between text-[#98A1B5] text-[11px] gap-2">
                  <span>Amazon S3</span>
                  <span className={`font-mono font-bold ${
                    integrations?.s3.connected ? 'text-emerald-400' : 'text-amber-300'
                  }`}>
                    {integrations?.s3.connected ? 'Connected (AWS)' : 'Local Moto Mode'}
                  </span>
                </div>
                <div className="font-mono font-bold text-white mt-1 text-[11px] truncate">
                  {integrations?.s3.resource ?? 'mission-control-terraform-snapshots'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#141A26] border border-[#222B3D]">
                <div className="flex items-center justify-between text-[#98A1B5] text-[11px] gap-2">
                  <span>CloudTrail Memory</span>
                  <span className="font-mono text-emerald-400 font-bold">Indexed</span>
                </div>
                <div className="font-bold text-white mt-1 text-[13px]">{indexedActions} Actions Mined</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#1C212C] bg-[#131722] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#2DD4BF] text-[#04201B] font-bold text-[13px] hover:bg-[#5EEAD4] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

