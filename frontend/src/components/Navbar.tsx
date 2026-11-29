import React, { useState } from 'react';
import { ArrowRight, LayoutDashboard, Sparkles, Menu, X, ShieldCheck } from 'lucide-react';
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
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLaunchDashboard = () => {
    if (!isAuthenticated) {
      openAuthModal('signin');
    } else {
      setCurrentView('dashboard');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E2E8F0] transition-all">
      <div className="max-w-[1160px] mx-auto px-6 h-[68px] flex items-center justify-between gap-4">
        {/* Logo */}
        <button 
          onClick={() => setCurrentView('landing')}
          className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
        >
          <div className="w-[34px] h-[34px] rounded-xl bg-[#10B981] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-200">
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-[17px] tracking-tight text-[#0F172A] group-hover:text-[#10B981] transition-colors flex items-center gap-1.5">
              Mission Control
              <span className="text-[10px] font-mono font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-50 text-[#059669] border border-emerald-200 hidden sm:inline-block">
                AWS Verified
              </span>
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 text-[14px]">
          <a href="#how" className="px-3.5 py-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] font-medium transition-colors">
            How it works
          </a>
          <a href="#features" className="px-3.5 py-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] font-medium transition-colors">
            Product
          </a>
          <a href="#compare" className="px-3.5 py-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] font-medium transition-colors">
            Compare
          </a>
          <button 
            onClick={handleLaunchDashboard}
            className="px-3.5 py-2 rounded-lg text-[#10B981] hover:bg-emerald-50 font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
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
                onClick={() => setCurrentView(currentView === 'landing' ? 'dashboard' : 'landing')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-bold text-[#059669] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{currentView === 'landing' ? 'Open Dashboard' : 'View Marketing'}</span>
              </button>

              <UserMenu onOpenSettings={onOpenSettingsModal} dark={false} />
            </div>
          ) : (
            <>
              <button
                onClick={() => openAuthModal('signin')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[14px] font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              >
                Sign in
              </button>

              <button
                onClick={onOpenDemoModal}
                className="inline-flex items-center justify-center gap-2 h-[42px] px-4 sm:px-5 rounded-xl font-bold text-[14px] text-white bg-[#10B981] hover:bg-[#059669] shadow-sm shadow-[#10B981]/30 hover:shadow-md hover:shadow-[#10B981]/40 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Book a demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-[#E2E8F0] px-6 py-4 flex flex-col gap-2">
          <a 
            href="#how" 
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#64748B] font-medium"
          >
            How it works
          </a>
          <a 
            href="#features" 
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#64748B] font-medium"
          >
            Product
          </a>
          <a 
            href="#compare" 
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#64748B] font-medium"
          >
            Compare
          </a>

          {isAuthenticated ? (
            <button
              onClick={() => {
                setCurrentView(currentView === 'landing' ? 'dashboard' : 'landing');
                setMobileMenuOpen(false);
              }}
              className="py-2 text-left text-[#10B981] font-bold flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              {currentView === 'landing' ? 'Switch to Dashboard' : 'Switch to Landing Page'}
            </button>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal('signin');
                }}
                className="w-full py-2.5 rounded-xl border border-[#E2E8F0] font-semibold text-[14px] text-[#0F172A]"
              >
                Sign in
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDemoModal();
                }}
                className="w-full py-2.5 rounded-xl bg-[#10B981] text-white font-bold text-[14px]"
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
