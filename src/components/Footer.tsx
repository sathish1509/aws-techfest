import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E4E8EF] py-10 bg-white">
      <div className="max-w-[1160px] mx-auto px-6 flex flex-wrap justify-between items-center gap-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#0F766E] flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 28 28" fill="none">
                <path d="M8 15l4 4 8-9" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="font-bold text-[15px] text-[#0B1220]">Mission Control</span>
            <span className="text-[#9AA5BA]">&middot;</span>
            <span className="text-[14px] text-[#4B5565]">Verified incident recovery on AWS</span>
          </div>
          <div className="mt-2 text-[13px] text-[#6B7280]">
            &copy; {new Date().getFullYear()} Mission Control Inc. Built for enterprise reliability.
          </div>
        </div>

        <nav className="flex items-center gap-1 text-[14px]">
          <a href="#" className="px-3 py-1.5 rounded-lg text-[#4B5565] hover:text-[#0B1220] hover:bg-[#EEF1F6] transition-colors">
            Docs
          </a>
          <a href="#" className="px-3 py-1.5 rounded-lg text-[#4B5565] hover:text-[#0B1220] hover:bg-[#EEF1F6] transition-colors">
            Security &amp; SOC2
          </a>
          <a href="#" className="px-3 py-1.5 rounded-lg text-[#4B5565] hover:text-[#0B1220] hover:bg-[#EEF1F6] transition-colors">
            Privacy
          </a>
          <a href="#" className="px-3 py-1.5 rounded-lg text-[#4B5565] hover:text-[#0B1220] hover:bg-[#EEF1F6] transition-colors">
            Contact
          </a>
        </nav>
      </div>
    </footer>
  );
};

