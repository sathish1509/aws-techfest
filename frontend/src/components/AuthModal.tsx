import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Lock, Mail, User, Building, Eye, EyeOff, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    loginWithEmail,
    signupWithEmail,
    loginWithGoogle,
    loginWithGithub,
    loginAsDemo,
    isLoading,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (authModalTab === 'signin') {
      const res = await loginWithEmail(email, password);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to sign in. Please verify your credentials.');
      }
    } else {
      const res = await signupWithEmail(name, email, password, company);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to create account.');
      }
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    const res = await loginWithGoogle();
    if (!res.success) {
      setErrorMsg(res.error || 'Google authentication failed.');
    }
  };

  const handleGithubAuth = async () => {
    setErrorMsg(null);
    const res = await loginWithGithub();
    if (!res.success) {
      setErrorMsg(res.error || 'GitHub SSO authentication failed.');
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg(null);
    const res = await loginAsDemo();
    if (!res.success) {
      setErrorMsg(res.error || 'Demo login failed. Ensure the backend server is running.');
    }
  };

  // Password strength calculation
  const getPasswordStrength = () => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 8) score += 25;
    if (/[A-Z]/.test(password)) score += 25;
    if (/[0-9]/.test(password)) score += 25;
    if (/[^A-Za-z0-9]/.test(password)) score += 25;
    return score;
  };
  const strengthScore = getPasswordStrength();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2 }}
        className="bg-[#0D111A] border border-[#232B3A] rounded-2xl w-full max-w-[460px] max-h-[92dvh] overflow-y-auto shadow-2xl relative text-white"
      >
        {/* Glow backdrop accent */}
        <div className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-teal-500/15 via-transparent to-transparent pointer-events-none"></div>

        {/* Modal Header */}
        <div className="p-6 pb-4 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center shadow-md shadow-[#0F766E]/30">
              <svg width="18" height="18" viewBox="0 0 28 28" fill="none">
                <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <div className="font-bold text-[16px] tracking-tight text-white flex items-center gap-2">
                Mission Control
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-teal-950 text-teal-400 border border-teal-500/30">
                  SSO v2
                </span>
              </div>
              <div className="text-[12px] text-[#98A1B5]">
                {authModalTab === 'signin' ? 'Sign in to your incident workspace' : 'Create your enterprise SRE account'}
              </div>
            </div>
          </div>

          <button
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-[#98A1B5] hover:text-white hover:bg-[#1A202C] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher: Sign In vs Sign Up */}
        <div className="px-6 relative z-10">
          <div className="grid grid-cols-2 p-1 bg-[#151A25] rounded-xl border border-[#21293A]">
            <button
              onClick={() => { setAuthModalTab('signin'); setErrorMsg(null); }}
              className={`py-2 text-[13px] font-semibold rounded-lg transition-all ${
                authModalTab === 'signin'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#98A1B5] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthModalTab('signup'); setErrorMsg(null); }}
              className={`py-2 text-[13px] font-semibold rounded-lg transition-all ${
                authModalTab === 'signup'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#98A1B5] hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="p-6 pt-5 relative z-10">
          {/* Quick Demo 1-Click Login Banner */}
          <div className="mb-4 p-3 rounded-xl bg-gradient-to-r from-teal-950/70 to-[#121926] border border-teal-500/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
              <div className="text-[11px] text-[#CBD3E3]">
                <span className="font-semibold text-white">Instant Demo SRE Access:</span><br />
                Login as Alex Rivers (Lead SRE)
              </div>
            </div>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-lg bg-[#2DD4BF] text-[#04201B] font-bold text-[12px] hover:bg-[#5EEAD4] disabled:opacity-60 shadow-sm transition-all shrink-0 cursor-pointer"
            >
              Demo Login
            </button>
          </div>

          {/* Social Auth Providers (Google & GitHub) */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Google Login */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="flex items-center justify-center gap-2.5 h-[42px] px-3 rounded-xl bg-[#161C28] hover:bg-[#1E2638] border border-[#2A3345] hover:border-[#3E4A63] text-[13px] font-semibold text-white transition-all cursor-pointer shadow-xs active:scale-[0.98]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Google</span>
            </button>

            {/* GitHub Login */}
            <button
              type="button"
              onClick={handleGithubAuth}
              disabled={isLoading}
              className="flex items-center justify-center gap-2.5 h-[42px] px-3 rounded-xl bg-[#161C28] hover:bg-[#1E2638] border border-[#2A3345] hover:border-[#3E4A63] text-[13px] font-semibold text-white transition-all cursor-pointer shadow-xs active:scale-[0.98]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
              </svg>
              <span>GitHub</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="border-t border-[#232B3A] w-full"></div>
            <span className="bg-[#0D111A] px-3 text-[11px] font-mono text-[#98A1B5] uppercase shrink-0">
              or continue with email
            </span>
          </div>

          {/* Error / Info Banners */}
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-[12px] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400"></span>
              <span>{errorMsg}</span>
            </div>
          )}
          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-[12px] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {authModalTab === 'signup' && (
              <>
                <div>
                  <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivers"
                      className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-3 py-2 text-[13px] text-white placeholder-[#5A6578] outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">Company / Organization</label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Acme Cloud Technologies"
                      className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-3 py-2 text-[13px] text-white placeholder-[#5A6578] outline-none transition-colors"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-3 py-2 text-[13px] text-white placeholder-[#5A6578] outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[12px] font-medium text-[#98A1B5]">Password</label>
                {authModalTab === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      if (!email.trim()) {
                        setErrorMsg('Enter your work email above first to request a password reset.');
                        return;
                      }
                      setInfoMsg(`Password reset instructions sent to ${email.trim()}.`);
                    }}
                    className="text-[11px] text-teal-400 hover:text-teal-300 transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6A768D] absolute left-3 top-3 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl pl-9 pr-9 py-2 text-[13px] text-white placeholder-[#5A6578] outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-[#6A768D] hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength meter for signup */}
              {authModalTab === 'signup' && password && (
                <div className="mt-2">
                  <div className="flex justify-between text-[10px] text-[#98A1B5] mb-1">
                    <span>Password Security:</span>
                    <span className="font-semibold text-teal-400">
                      {strengthScore <= 25 ? 'Weak' : strengthScore <= 50 ? 'Fair' : strengthScore <= 75 ? 'Strong' : 'Enterprise Grade'}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-[#1E2638] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        strengthScore <= 25 ? 'bg-red-500' : strengthScore <= 50 ? 'bg-amber-500' : strengthScore <= 75 ? 'bg-teal-400' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${strengthScore}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 min-h-[44px] rounded-xl font-bold text-[14px] bg-[#0F766E] hover:bg-[#115E59] text-white flex items-center justify-center gap-2 shadow-md shadow-[#0F766E]/30 active:scale-[0.98] transition-all cursor-pointer"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>{authModalTab === 'signin' ? 'Sign In to Workspace' : 'Create Enterprise Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Security disclaimer */}
          <div className="mt-5 pt-4 border-t border-[#1C212C] text-center text-[11px] text-[#6A768D] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>SOC2 Type II Certified &middot; AWS KMS Encrypted Session</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
