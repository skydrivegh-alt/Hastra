import { Link, useLocation } from 'wouter';
import { ArrowLeft, Home, Send, Clock, Settings as SettingsIcon, User, Shield, Bell, HelpCircle, LogOut, ChevronRight, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Settings = () => {
  const [, navigate] = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const settingsSections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Personal Information', route: '/local/profile', badge: null },
        { icon: Shield, label: 'Security', route: '/local/security', badge: null },
        { icon: CheckCircle, label: 'Verify Account', route: '/local/verify', badge: 'Increase limits' },
      ]
    },
    {
      title: 'Preferences',
      items: [
        { icon: Bell, label: 'Notifications', route: '/local/notifications', badge: null },
      ]
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center', route: '/help', badge: null },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-b from-[#0B814A] to-[#0F9D58] text-white px-6 pt-12 pb-6">
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={() => navigate('/local/dashboard')}
            className="p-2 bg-white/15 rounded-full hover:bg-white/25 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Settings</h1>
        </div>
      </div>

      {/* User Info Card */}
      <div className="px-6 -mt-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="w-14 h-14 bg-[#0B814A] rounded-full flex items-center justify-center text-white text-xl font-bold">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-gray-800">{user?.name || 'User'}</h2>
            <p className="text-sm text-gray-500">{user?.phone || 'Phone not set'}</p>
          </div>
          <div className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
            Basic
          </div>
        </div>
      </div>

      {/* Settings Sections */}
      <div className="px-6 py-6 space-y-6">
        {settingsSections.map((section) => (
          <div key={section.title}>
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3 px-1">
              {section.title}
            </h3>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              {section.items.map((item, index) => {
                const IconComponent = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.route}
                    className={`flex items-center justify-between p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                      index < section.items.length - 1 ? 'border-b border-gray-100' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                        <IconComponent size={18} className="text-gray-600" />
                      </div>
                      <span className="font-medium text-gray-800">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.badge && (
                        <span className="px-2 py-1 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">
                          {item.badge}
                        </span>
                      )}
                      <ChevronRight size={18} className="text-gray-400" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 p-4 bg-red-50 text-red-600 font-medium rounded-xl hover:bg-red-100 transition-colors"
        >
          <LogOut size={20} />
          Log Out
        </button>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2">
        <div className="flex justify-around items-center">
          <Link href="/local/dashboard" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors">
            <Home size={22} />
            <span className="text-xs mt-1">Home</span>
          </Link>
          <Link href="/local/send" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors">
            <Send size={22} />
            <span className="text-xs mt-1">Send</span>
          </Link>
          <Link href="/local/history" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors">
            <Clock size={22} />
            <span className="text-xs mt-1">History</span>
          </Link>
          <Link href="/local/settings" className="flex flex-col items-center py-2 px-4 text-[#0B814A]">
            <SettingsIcon size={22} />
            <span className="text-xs mt-1 font-medium">Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Settings;
