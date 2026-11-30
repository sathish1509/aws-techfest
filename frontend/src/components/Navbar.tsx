import React, { useState } from 'react';
import { ArrowRight, LayoutDashboard, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserMenu } from './UserMenu';

interface NavbarProps {
  currentView: 'landing' | 'dashboard';
  setCurrentView: (view: 'landing' | 'dashboard') => void;
  onOpenDemoModal: () => void;
  onOpenSettingsModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  onOpenDemoModal,
  onOpenSettingsModal
}) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLaunchDashboard = () => {
    if (!isAuthenticated) {
      openAuthModal('signin');
    } else {
      setCurrentView('dashboard');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0F17]/85 backdrop-blur-xl border-b border-[#1E293B] transition-all">
      <div className="max-w-[1180px] mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
        {/* Logo */}
        <button
          type="button"
          onClick={() => setCurrentView('landing')}
          className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
        >
          <div className="w-[34px] h-[34px] rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center shadow-[0_0_16px_rgba(16,185,129,0.35)] group-hover:scale-105 transition-transform duration-200">
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-[17px] tracking-tight text-white group-hover:text-[#34D399] transition-colors flex items-center gap-2">
              Mission Control
              <span className="text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#34D399] border border-emerald-500/30 hidden sm:inline-block">
                AWS VERIFIED
              </span>
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 text-[14px]">
          <a href="#how" className="px-3.5 py-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827] font-medium transition-colors">
            How it works
          </a>
          <a href="#features" className="px-3.5 py-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827] font-medium transition-colors">
            Architecture
          </a>
          <a href="#compare" className="px-3.5 py-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827] font-medium transition-colors">
            Compare
          </a>
          <button
            type="button"
            onClick={handleLaunchDashboard}
            className="px-3.5 py-2 rounded-lg text-[#34D399] hover:bg-emerald-500/10 font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            {isAuthenticated ? 'Console Dashboard' : 'Live Incident Demo'}
          </button>
        </nav>

        {/* Action Buttons & Session */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCurrentView(currentView === 'landing' ? 'dashboard' : 'landing')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-bold text-[#34D399] bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition-colors cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{currentView === 'landing' ? 'Open Command Center' : 'View Overview'}</span>
              </button>

              <UserMenu onOpenSettings={onOpenSettingsModal} dark={true} />
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[14px] font-semibold text-[#CBD5E1] hover:text-white hover:bg-[#111827] border border-transparent hover:border-[#1E293B] transition-colors cursor-pointer"
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={onOpenDemoModal}
                className="inline-flex items-center justify-center gap-2 h-[40px] px-4 sm:px-5 rounded-xl font-bold text-[13px] text-[#04201B] bg-[#10B981] hover:bg-[#34D399] shadow-[0_0_20px_rgba(16,185,129,0.28)] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Book a demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0F1623] border-b border-[#1E293B] px-6 py-4 flex flex-col gap-2">
          <a
            href="#how"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#CBD5E1] font-medium"
          >
            How it works
          </a>
          <a
            href="#features"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#CBD5E1] font-medium"
          >
            Architecture
          </a>
          <a
            href="#compare"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#CBD5E1] font-medium"
          >
            Compare
          </a>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                setCurrentView(currentView === 'landing' ? 'dashboard' : 'landing');
                setMobileMenuOpen(false);
              }}
              className="py-2 text-left text-[#34D399] font-bold flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              {currentView === 'landing' ? 'Switch to Command Center' : 'Switch to Overview'}
            </button>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('signin');
                }}
                className="w-full py-2.5 rounded-xl border border-[#1E293B] bg-[#111827] font-semibold text-[14px] text-white"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDemoModal();
                }}
                className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#04201B] font-bold text-[14px]"
              >
                Book a demo
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
