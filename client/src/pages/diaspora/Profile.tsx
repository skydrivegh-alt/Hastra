import { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, User, Mail, Phone, Shield, Bell, HelpCircle, LogOut, ChevronRight, Check } from 'lucide-react';

const DiasporaProfile = () => {
  const [, navigate] = useLocation();
  const { user, logout } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const menuItems = [
    { icon: User, label: 'Personal information', route: '/diaspora/profile/personal' },
    { icon: Shield, label: 'Security', route: '/diaspora/profile/security' },
    { icon: Bell, label: 'Notifications', route: '/diaspora/profile/notifications' },
    { icon: HelpCircle, label: 'Help & Support', route: '/diaspora/help' },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-6 border-b border-[#F3F4F6]">
        <div className="flex items-center gap-4 mb-6">
          <button 
            onClick={() => navigate('/diaspora/dashboard')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
          >
            <ArrowLeft size={24} className="text-[#1F2937]" />
          </button>
          <h1 className="text-xl font-semibold text-[#1F2937]">Profile</h1>
        </div>

        {/* User info */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-[#7C3AED] rounded-full flex items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div>
            <p className="text-xl font-semibold text-[#1F2937]">{user?.name || 'User'}</p>
            <p className="text-[#6B7280]">{user?.email || 'user@example.com'}</p>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="p-4">
        {/* Account details */}
        <div className="bg-white rounded-xl shadow-sm mb-4">
          <div className="p-4 border-b border-[#F3F4F6]">
            <p className="text-xs text-[#6B7280] uppercase tracking-wider font-semibold">Account details</p>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Mail size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Email</p>
                <p className="font-medium text-[#1F2937]">{user?.email || 'user@example.com'}</p>
              </div>
              <div className="flex items-center gap-1 text-[#10B981]">
                <Check size={16} />
                <span className="text-xs font-medium">Verified</span>
              </div>
            </div>
            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Phone size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Phone</p>
                <p className="font-medium text-[#1F2937]">{user?.phone || 'Not added'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Menu */}
        <div className="bg-white rounded-xl shadow-sm mb-4">
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                onClick={() => navigate(item.route)}
                className={`w-full p-4 flex items-center gap-4 hover:bg-[#FAFBFC] transition-colors cursor-pointer ${
                  index === 0 ? 'rounded-t-xl' : ''
                } ${index === menuItems.length - 1 ? 'rounded-b-xl' : 'border-b border-[#F3F4F6]'}`}
              >
                <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                  <Icon size={20} className="text-[#6B7280]" />
                </div>
                <span className="flex-1 text-left font-medium text-[#1F2937]">{item.label}</span>
                <ChevronRight size={20} className="text-[#9CA3AF]" />
              </button>
            );
          })}
        </div>

        {/* Logout */}
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className="w-full bg-white rounded-xl shadow-sm p-4 flex items-center gap-4 hover:bg-[#FEE2E2] transition-colors"
        >
          <div className="w-10 h-10 bg-[#FEE2E2] rounded-full flex items-center justify-center">
            <LogOut size={20} className="text-[#EF4444]" />
          </div>
          <span className="font-medium text-[#EF4444]">Log out</span>
        </button>

        {/* App version */}
        <p className="text-center text-[#9CA3AF] text-sm mt-8">HastraPay v1.0.0</p>
      </div>

      {/* Logout confirmation */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full">
            <h2 className="text-xl font-semibold text-[#1F2937] mb-2">Log out?</h2>
            <p className="text-[#6B7280] mb-6">Are you sure you want to log out of your account?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-3 border border-[#E5E7EB] rounded-xl font-medium text-[#1F2937] hover:bg-[#F9FAFB] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 py-3 bg-[#EF4444] rounded-xl font-medium text-white hover:bg-[#DC2626] transition-colors"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiasporaProfile;
