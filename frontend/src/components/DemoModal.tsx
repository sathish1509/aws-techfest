import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Calendar, CheckCircle2, ArrowRight, Shield, Building, Users } from 'lucide-react';

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DemoModal: React.FC<DemoModalProps> = ({ isOpen, onClose }) => {
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [teamSize, setTeamSize] = useState('20-100 engineers');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0D111A] border border-[#232B3A] rounded-2xl w-full max-w-[480px] shadow-2xl overflow-hidden relative text-white">
        <div className="p-6 flex items-center justify-between border-b border-[#1C212C]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F766E] flex items-center justify-center">
              <Calendar className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-[16px]">Book a Live Engineering Demo</h3>
              <p className="text-[12px] text-[#98A1B5]">30-minute tailored architectural walkthrough</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#98A1B5] hover:text-white hover:bg-[#1A202C] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="py-8 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-[18px] font-bold text-white">Demo Scheduled!</h4>
              <p className="text-[13px] text-[#98A1B5] max-w-[320px]">
                A calendar invitation with zoom link has been sent to <span className="text-teal-300">{email}</span>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Taylor Smith"
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl px-3 py-2 text-[13px] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="taylor@company.com"
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl px-3 py-2 text-[13px] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#98A1B5] mb-1">Engineering Organization Size</label>
                <select
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  className="w-full bg-[#141924] border border-[#242D3E] focus:border-teal-500 rounded-xl px-3 py-2 text-[13px] text-white outline-none"
                >
                  <option value="1-20 engineers">1 - 20 engineers</option>
                  <option value="20-100 engineers">20 - 100 engineers</option>
                  <option value="100-500 engineers">100 - 500 engineers</option>
                  <option value="500+ enterprise">500+ enterprise</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full mt-2 min-h-[44px] rounded-xl font-bold text-[14px] bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#04201B] flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Confirm Demo Schedule</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

