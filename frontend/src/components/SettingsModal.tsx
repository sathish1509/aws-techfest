import React, { useState, useEffect } from 'react';
import { X, Key, Check, Copy, Server, Cpu, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, type IntegrationsStatusResponse } from '../api/client';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { user, isAuthenticated, refreshUserSession } = useAuth();
  const [copiedToken, setCopiedToken] = useState(false);
  const [indexedActions, setIndexedActions] = useState<number>(128);
  const [integrations, setIntegrations] = useState<IntegrationsStatusResponse | null>(null);

  // Connect AWS State
  const [isConnecting, setIsConnecting] = useState(false);
  const [awsRegion, setAwsRegion] = useState(user?.awsRegion || 'us-east-1');
  const [awsAccessKey, setAwsAccessKey] = useState('');
  const [awsSecretKey, setAwsSecretKey] = useState('');
  const [connectMessage, setConnectMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [showConnectForm, setShowConnectForm] = useState(false);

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

  const handleConnectAWS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awsAccessKey.trim() || !awsSecretKey.trim()) {
      setConnectMessage({ text: 'Please enter both AWS Access Key and Secret Key.', type: 'error' });
      return;
    }

    setIsConnecting(true);
    setConnectMessage(null);

    try {
      const res = await api.connectAWS({
        aws_region: awsRegion.trim() || 'us-east-1',
        aws_access_key_id: awsAccessKey.trim(),
        aws_secret_access_key: awsSecretKey.trim(),
      });

      setConnectMessage({ text: res.message || 'AWS Account successfully verified & connected!', type: 'success' });
      
      // Update local session
      refreshUserSession({
        ...user,
        awsAccount: res.account_id,
        awsRegion: res.region,
      });

      // Refresh integration status
      const updatedStatus = await api.getIntegrationsStatus();
      setIntegrations(updatedStatus);

      // Reset sensitive fields
      setAwsSecretKey('');
      setTimeout(() => {
        setShowConnectForm(false);
      }, 1500);
    } catch (err) {
      setConnectMessage({
        text: err instanceof Error ? err.message : 'Failed to connect to AWS. Verify credentials and permissions.',
        type: 'error',
      });
    } finally {
      setIsConnecting(false);
    }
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

          {/* Connected AWS Environment & Switch Button */}
          <div className="bg-[#141A26] p-4 rounded-xl border border-[#222B3D]">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[13px] font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-teal-400" />
                <span>Monitored AWS Account</span>
              </div>
              <button
                type="button"
                onClick={() => setShowConnectForm(!showConnectForm)}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-500/10 text-teal-400 border border-teal-500/30 hover:bg-teal-500/20 transition-colors"
              >
                {showConnectForm ? 'Cancel Edit' : '+ Connect Custom AWS'}
              </button>
            </div>

            {/* AWS Account Details */}
            <div className="space-y-2 font-mono text-[12px]">
              <div className="p-2.5 rounded-lg bg-[#090C12] border border-[#1C212C] flex justify-between items-center">
                <span className="text-[#98A1B5]">AWS_ACCOUNT_ID:</span>
                <span className="text-teal-300 font-semibold">{user.awsAccount}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090C12] border border-[#1C212C] flex justify-between items-center">
                <span className="text-[#98A1B5]">AWS_REGION:</span>
                <span className="text-[#CBD3E3]">{user.awsRegion}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090C12] border border-[#1C212C] flex justify-between items-center">
                <span className="text-[#98A1B5]">AWS_ROLE_ARN:</span>
                <span className="text-[#CBD3E3] text-[11px] truncate max-w-[260px]">
                  arn:aws:iam::{user.awsAccount.replace(/-/g, '')}:role/MissionControlRole
                </span>
              </div>
            </div>

            {/* Expandable Form: Connect Custom AWS Account */}
            {showConnectForm && (
              <form onSubmit={handleConnectAWS} className="mt-4 pt-4 border-t border-[#1C212C] space-y-3">
                <div className="text-[12px] font-bold text-teal-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Enter Target AWS Account Credentials</span>
                </div>
                <p className="text-[11px] text-[#98A1B5]">
                  Mission Control will authenticate via AWS STS to start monitoring CloudWatch alarms, telemetry, and infrastructure drift on your behalf.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono text-[#98A1B5] mb-1">AWS Region</label>
                    <select
                      value={awsRegion}
                      onChange={(e) => setAwsRegion(e.target.value)}
                      className="w-full bg-[#090C12] border border-[#232B3A] rounded-lg px-2.5 py-1.5 text-[12px] text-white focus:outline-none focus:border-teal-400"
                    >
                      <option value="us-east-1">us-east-1 (N. Virginia)</option>
                      <option value="us-west-2">us-west-2 (Oregon)</option>
                      <option value="ap-south-1">ap-south-1 (Mumbai)</option>
                      <option value="eu-west-1">eu-west-1 (Ireland)</option>
                      <option value="ap-southeast-1">ap-southeast-1 (Singapore)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-[#98A1B5] mb-1">AWS Access Key ID</label>
                    <input
                      type="text"
                      placeholder="AKIA..."
                      value={awsAccessKey}
                      onChange={(e) => setAwsAccessKey(e.target.value)}
                      className="w-full bg-[#090C12] border border-[#232B3A] rounded-lg px-2.5 py-1.5 text-[12px] text-white focus:outline-none focus:border-teal-400 font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#98A1B5] mb-1">AWS Secret Access Key</label>
                  <input
                    type="password"
                    placeholder="••••••••••••••••••••••••••••••••"
                    value={awsSecretKey}
                    onChange={(e) => setAwsSecretKey(e.target.value)}
                    className="w-full bg-[#090C12] border border-[#232B3A] rounded-lg px-2.5 py-1.5 text-[12px] text-white focus:outline-none focus:border-teal-400 font-mono"
                    required
                  />
                </div>

                {connectMessage && (
                  <div
                    className={`p-2.5 rounded-lg text-[11px] flex items-center gap-2 ${
                      connectMessage.type === 'success'
                        ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-950/60 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {connectMessage.type === 'success' ? (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span>{connectMessage.text}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowConnectForm(false)}
                    className="px-3 py-1.5 rounded-lg text-[12px] text-[#98A1B5] hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-[#04201B] font-bold text-[12px] flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {isConnecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isConnecting ? 'Validating STS...' : 'Verify & Monitor AWS'}</span>
                  </button>
                </div>
              </form>
            )}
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
