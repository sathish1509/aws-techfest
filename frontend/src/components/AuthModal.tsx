import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  KeyRound,
  Lock,
  Globe,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AWS_REGIONS = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'ap-south-1',
  'ap-southeast-1',
  'eu-west-1',
  'eu-central-1',
];

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    loginWithAwsIam,
    loginAsDemo,
    isLoading,
  } = useAuth();

  const [accessKeyId, setAccessKeyId] = useState('');
  const [secretAccessKey, setSecretAccessKey] = useState('');
  const [awsRegion, setAwsRegion] = useState('us-east-1');
  const [showSecret, setShowSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await loginWithAwsIam({
      aws_access_key_id: accessKeyId.trim(),
      aws_secret_access_key: secretAccessKey.trim(),
      aws_region: awsRegion,
    });
    if (!res.success) {
      setErrorMsg(res.error || 'AWS IAM authentication failed.');
    }
  };

  const handleDemo = async () => {
    setErrorMsg(null);
    const res = await loginAsDemo();
    if (!res.success) {
      setErrorMsg(res.error || 'Demo login failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="bg-[#0D111A] border border-[#232B3A] rounded-2xl w-full max-w-[460px] shadow-2xl overflow-hidden relative text-white"
      >
        <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-teal-500/15 via-transparent to-transparent pointer-events-none"></div>

        {/* Header */}
        <div className="p-6 pb-4 flex items-center justify-between relative z-10 border-b border-[#1E2534]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center shadow-md shadow-[#0F766E]/30">
              <svg width="18" height="18" viewBox="0 0 28 28" fill="none">
                <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <div className="font-bold text-[16px] tracking-tight text-white flex items-center gap-2">
                Mission Control
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-teal-950 text-teal-400 border border-teal-500/30">
                  AWS IAM
                </span>
              </div>
              <div className="text-[12px] text-[#98A1B5]">
                Connect via AWS STS to fetch live account telemetry
              </div>
            </div>
          </div>

          <button
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-[#98A1B5] hover:text-white hover:bg-[#1A202C] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 relative z-10">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-[12px] flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 shrink-0"></span>
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">
                AWS Access Key ID
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={accessKeyId}
                  onChange={(e) => setAccessKeyId(e.target.value)}
                  placeholder="AKIA..."
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-3 py-2.5 text-[13px] font-mono text-white placeholder-[#5A6578] outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">
                AWS Secret Access Key
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                <input
                  type={showSecret ? 'text' : 'password'}
                  required
                  value={secretAccessKey}
                  onChange={(e) => setSecretAccessKey(e.target.value)}
                  placeholder="••••••••••••••••••••••••••••"
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-10 py-2.5 text-[13px] font-mono text-white placeholder-[#5A6578] outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-3 top-2.5 text-[#6A768D] hover:text-white transition-colors"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">
                AWS Region
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                <select
                  value={awsRegion}
                  onChange={(e) => setAwsRegion(e.target.value)}
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-3 py-2.5 text-[13px] font-mono text-white outline-none transition-colors"
                >
                  {AWS_REGIONS.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-[42px] mt-1 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#14B8A6] hover:from-[#115E59] hover:to-[#0D9488] text-white font-semibold text-[13.5px] flex items-center justify-center gap-2 shadow-lg shadow-teal-900/40 transition-all cursor-pointer disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying with AWS STS...</span>
                </>
              ) : (
                <>
                  <span>Connect AWS IAM</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-4 pt-3 border-t border-[#1E2534] flex items-center justify-between text-[11px] text-[#6A768D]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
              <span>Verified via AWS STS GetCallerIdentity</span>
            </div>
            <button
              type="button"
              onClick={handleDemo}
              disabled={isLoading}
              className="text-teal-400 hover:text-teal-300 font-medium cursor-pointer"
            >
              Demo mode
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
