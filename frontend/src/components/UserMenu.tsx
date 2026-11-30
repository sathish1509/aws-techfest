import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  LogOut, 
  Settings, 
  ShieldCheck, 
  Key, 
  Globe, 
  ChevronDown, 
  Check, 
  ExternalLink,
  Sparkles,
  Building
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface UserMenuProps {
  onOpenSettings: () => void;
  dark?: boolean;
}

const AWS_REGIONS = [
  { id: 'us-east-1', name: 'US East (N. Virginia)', status: 'Primary' },
  { id: 'us-west-2', name: 'US West (Oregon)', status: 'Active' },
  { id: 'eu-west-1', name: 'EU (Ireland)', status: 'Active' },
  { id: 'ap-southeast-1', name: 'Asia Pacific (Singapore)', status: 'Active' },
];

export const UserMenu: React.FC<UserMenuProps> = ({ onOpenSettings, dark = false }) => {
  const { user, logout, updateAwsRegion } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showRegions, setShowRegions] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowRegions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!user) return null;

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl border transition-all cursor-pointer ${
          dark 
            ? 'bg-[#151A25] border-[#242D3E] hover:border-[#38465E] text-white' 
            : 'bg-white border-[#E4E8EF] hover:border-[#C9D1DE] text-[#0B1220] shadow-2xs'
        }`}
      >
        <div className="relative">
          <img
            src={user.avatar}
            alt={user.name}
            className="w-7 h-7 rounded-lg object-cover ring-1 ring-teal-500/50"
          />
          <span className="w-2 h-2 rounded-full bg-emerald-500 absolute -bottom-0.5 -right-0.5 ring-2 ring-[#0B0D12]"></span>
        </div>

        <div className="hidden sm:flex flex-col text-left">
          <span className="text-[13px] font-bold leading-tight truncate max-w-[120px]">
            {user.name}
          </span>
          <span className="text-[10px] text-[#0F766E] font-medium leading-tight truncate max-w-[120px]">
            {user.role}
          </span>
        </div>

        <ChevronDown className={`w-3.5 h-3.5 text-[#9AA5BA] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#0F1420] border border-[#232B3A] shadow-2xl text-white z-50 overflow-hidden"
          >
            {/* User Profile Header */}
            <div className="p-4 border-b border-[#1C212C] bg-[#131926]">
              <div className="flex items-center gap-3">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-10 h-10 rounded-xl object-cover ring-2 ring-teal-500/50"
                />
                <div className="overflow-hidden">
                  <div className="font-bold text-[14px] truncate flex items-center gap-1.5">
                    <span>{user.name}</span>
                    {user.authProvider === 'aws_iam' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-teal-950 text-teal-400 border border-teal-500/40">
                        AWS IAM
                      </span>
                    )}
                    {user.authProvider === 'github' && (
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-950 text-purple-400 border border-purple-500/40">
                        GitHub
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#98A1B5] truncate mt-0.5">{user.email}</div>
                  <div className="text-[11px] text-teal-400 font-medium truncate mt-0.5">{user.company}</div>
                </div>
              </div>

              {/* AWS Account Badge */}
              <div className="mt-3 p-2 rounded-xl bg-[#090C12] border border-[#1A202C] flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-[#9AA5BA]">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                  <span>AWS Account:</span>
                </div>
                <span className="font-mono text-teal-300 font-semibold">{user.awsAccount}</span>
              </div>
            </div>

            {/* Menu Items */}
            <div className="p-2 space-y-1 text-[13px]">
              {/* Region Selector */}
              <div>
                <button
                  onClick={() => setShowRegions(!showRegions)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[#CBD3E3] hover:text-white hover:bg-[#1A2233] transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-teal-400" />
                    <span>AWS Region</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-teal-300">
                    <span>{user.awsRegion}</span>
                    <ChevronDown className={`w-3 h-3 transition-transform ${showRegions ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {showRegions && (
                  <div className="mt-1 pl-4 pr-1 py-1 space-y-1 bg-[#0A0D14] rounded-lg border border-[#1C212C]">
                    {AWS_REGIONS.map((reg) => (
                      <button
                        key={reg.id}
                        onClick={() => {
                          updateAwsRegion(reg.id);
                          setShowRegions(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[11px] transition-colors ${
                          user.awsRegion === reg.id
                            ? 'bg-teal-950 text-teal-300 font-semibold'
                            : 'text-[#9AA5BA] hover:text-white hover:bg-[#151C2A]'
                        }`}
                      >
                        <span>{reg.name}</span>
                        {user.awsRegion === reg.id && <Check className="w-3 h-3 text-teal-400" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Settings modal trigger */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#CBD3E3] hover:text-white hover:bg-[#1A2233] transition-colors"
              >
                <Settings className="w-4 h-4 text-[#9AA5BA]" />
                <span>Console Settings &amp; API Keys</span>
              </button>
            </div>

            {/* Sign Out Action */}
            <div className="p-2 border-t border-[#1C212C] bg-[#0C101A]">
              <button
                onClick={() => {
                  setIsOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-950/40 transition-colors text-[13px] font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Mission Control</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

