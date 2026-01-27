import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, Lock, Smartphone, Shield, Key, ChevronRight, Check, Home, Send, Clock, Settings } from 'lucide-react';

const LocalSecurity = () => {
  const [, navigate] = useLocation();
  const [pinEnabled, setPinEnabled] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-b from-[#0B814A] to-[#0F9D58] text-white px-6 pt-12 pb-6">
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={() => navigate('/local/settings')}
            className="p-2 bg-white/15 rounded-full hover:bg-white/25 transition-colors cursor-pointer"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Security</h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4 space-y-4">
        {/* Change PIN */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <button className="w-full p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors cursor-pointer">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
              <Lock size={18} className="text-gray-600" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-gray-800">Change PIN</p>
              <p className="text-sm text-gray-500">Update your 4-digit PIN</p>
            </div>
            <ChevronRight size={18} className="text-gray-400" />
          </button>
        </div>

        {/* Transaction PIN */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
              <Key size={18} className="text-gray-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-800">Transaction PIN</p>
              <p className="text-sm text-gray-500">Required for all transfers</p>
            </div>
            <button
              onClick={() => setPinEnabled(!pinEnabled)}
              className={`w-12 h-7 rounded-full transition-colors cursor-pointer ${
                pinEnabled ? 'bg-[#0B814A]' : 'bg-gray-300'
              }`}
            >
              <div
                className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                  pinEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Biometric */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
              <Smartphone size={18} className="text-gray-600" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-800">Biometric login</p>
              <p className="text-sm text-gray-500">Use fingerprint to login</p>
            </div>
            <div className="flex items-center gap-1 text-[#0B814A]">
              <Check size={16} />
              <span className="text-sm font-medium">On</span>
            </div>
          </div>
        </div>

        {/* Security status */}
        <div className="bg-emerald-50 rounded-xl p-4 flex items-start gap-3">
          <Shield size={20} className="text-[#0B814A] flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-emerald-800">Your account is secure</p>
            <p className="text-sm text-emerald-700">PIN and biometric protection enabled</p>
          </div>
        </div>

        {/* Recent activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <p className="font-medium text-gray-800">Recent login activity</p>
          </div>
          <div className="divide-y divide-gray-100">
            <div className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-800">Samsung Galaxy S23</p>
                  <p className="text-sm text-gray-500">Accra, Ghana</p>
                </div>
                <span className="text-xs text-[#0B814A] font-medium">Current</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">Today at 2:30 PM</p>
            </div>
            <div className="p-4">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-gray-800">Samsung Galaxy S23</p>
                  <p className="text-sm text-gray-500">Accra, Ghana</p>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-1">Yesterday at 10:15 AM</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2">
        <div className="flex justify-around items-center">
          <Link href="/local/dashboard" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors cursor-pointer">
            <Home size={22} />
            <span className="text-xs mt-1">Home</span>
          </Link>
          <Link href="/local/send" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors cursor-pointer">
            <Send size={22} />
            <span className="text-xs mt-1">Send</span>
          </Link>
          <Link href="/local/history" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors cursor-pointer">
            <Clock size={22} />
            <span className="text-xs mt-1">History</span>
          </Link>
          <Link href="/local/settings" className="flex flex-col items-center py-2 px-4 text-[#0B814A] cursor-pointer">
            <Settings size={22} />
            <span className="text-xs mt-1 font-medium">Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LocalSecurity;
