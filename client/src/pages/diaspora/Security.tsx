import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Lock, Smartphone, Shield, Key, ChevronRight, Check } from 'lucide-react';

const DiasporaSecurity = () => {
  const [, navigate] = useLocation();
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/diaspora/profile')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <ArrowLeft size={24} className="text-[#1F2937]" />
          </button>
          <h1 className="text-xl font-semibold text-[#1F2937]">Security</h1>
        </div>
      </header>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Password */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <button className="w-full p-4 flex items-center gap-4 hover:bg-[#FAFBFC] transition-colors cursor-pointer">
            <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
              <Lock size={20} className="text-[#6B7280]" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-[#1F2937]">Change password</p>
              <p className="text-sm text-[#6B7280]">Update your password regularly</p>
            </div>
            <ChevronRight size={20} className="text-[#9CA3AF]" />
          </button>
        </div>

        {/* Two-factor authentication */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
              <Smartphone size={20} className="text-[#6B7280]" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-[#1F2937]">Two-factor authentication</p>
              <p className="text-sm text-[#6B7280]">Add extra security to your account</p>
            </div>
            <button
              onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
              className={`w-12 h-7 rounded-full transition-colors cursor-pointer ${
                twoFactorEnabled ? 'bg-[#7C3AED]' : 'bg-[#E5E7EB]'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                  twoFactorEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Biometric login */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
              <Key size={20} className="text-[#6B7280]" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-[#1F2937]">Biometric login</p>
              <p className="text-sm text-[#6B7280]">Use Face ID or fingerprint</p>
            </div>
            <div className="flex items-center gap-1 text-[#10B981]">
              <Check size={16} />
              <span className="text-sm font-medium">Enabled</span>
            </div>
          </div>
        </div>

        {/* Security status */}
        <div className="bg-[#ECFDF5] rounded-xl p-4 flex items-start gap-3">
          <Shield size={20} className="text-[#10B981] flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-[#065F46]">Your account is secure</p>
            <p className="text-sm text-[#047857]">All recommended security features are enabled</p>
          </div>
        </div>

        {/* Recent activity */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#F3F4F6]">
            <p className="font-medium text-[#1F2937]">Recent login activity</p>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            <div className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-[#1F2937]">iPhone 15 Pro</p>
                  <p className="text-sm text-[#6B7280]">New York, United States</p>
                </div>
                <span className="text-xs text-[#10B981] font-medium">Current</span>
              </div>
              <p className="text-xs text-[#9CA3AF] mt-1">Today at 2:30 PM</p>
            </div>
            <div className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-[#1F2937]">Chrome on MacBook</p>
                  <p className="text-sm text-[#6B7280]">New York, United States</p>
                </div>
              </div>
              <p className="text-xs text-[#9CA3AF] mt-1">Yesterday at 10:15 AM</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiasporaSecurity;
