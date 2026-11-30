import React from 'react';

interface FooterProps {
  onOpenDemoModal?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenDemoModal }) => {
  return (
    <footer className="border-t border-[#1E293B] py-10 bg-[#0B0F17]">
      <div className="max-w-[1180px] mx-auto px-6 flex flex-wrap justify-between items-center gap-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.3)]">
              <svg width="14" height="14" viewBox="0 0 28 28" fill="none">
                <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="font-bold text-[15px] text-white">Mission Control</span>
            <span className="text-[#475569]">&middot;</span>
            <span className="text-[13px] font-mono text-[#94A3B8]">Verified incident recovery on AWS</span>
          </div>
          <div className="mt-2 text-[12px] text-[#64748B]">
            &copy; {new Date().getFullYear()} Mission Control. Built for AWS reliability engineering.
          </div>
        </div>

        <nav className="flex items-center gap-1 text-[13px] font-medium">
          <a href="#how" className="px-3 py-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827] transition-colors">
            Docs
          </a>
          <a href="#features" className="px-3 py-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827] transition-colors">
            Security &amp; SOC2
          </a>
          <a href="#compare" className="px-3 py-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#111827] transition-colors">
            Architecture
          </a>
          <button
            type="button"
            onClick={onOpenDemoModal}
            className="px-3 py-1.5 rounded-lg text-[#34D399] hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer"
          >
            Contact
          </button>
        </nav>
      </div>
    </footer>
  );
};
