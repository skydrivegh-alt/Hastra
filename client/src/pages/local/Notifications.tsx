import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, Bell, Smartphone, DollarSign, Shield, Megaphone, Home, Send, Clock, Settings } from 'lucide-react';

interface NotificationSetting {
  id: string;
  icon: React.ElementType;
  title: string;
  description: string;
  enabled: boolean;
}

const LocalNotifications = () => {
  const [, navigate] = useLocation();
  const [settings, setSettings] = useState<NotificationSetting[]>([
    {
      id: 'transfers',
      icon: DollarSign,
      title: 'Money received',
      description: 'Get notified when you receive money',
      enabled: true,
    },
    {
      id: 'security',
      icon: Shield,
      title: 'Security alerts',
      description: 'Login attempts and suspicious activity',
      enabled: true,
    },
    {
      id: 'promotions',
      icon: Megaphone,
      title: 'Promotions',
      description: 'Special offers and discounts',
      enabled: false,
    },
  ]);

  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);

  const toggleSetting = (id: string) => {
    setSettings(settings.map(s => 
      s.id === id ? { ...s, enabled: !s.enabled } : s
    ));
  };

  const Toggle = ({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) => (
    <button
      onClick={onToggle}
      className={`w-12 h-7 rounded-full transition-colors cursor-pointer ${
        enabled ? 'bg-[#0B814A]' : 'bg-gray-300'
      }`}
    >
      <div
        className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
          enabled ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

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
          <h1 className="text-xl font-bold">Notifications</h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4 space-y-4">
        {/* Notification channels */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Notification channels</p>
          </div>
          <div className="divide-y divide-gray-100">
            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <Bell size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-800">Push notifications</p>
                <p className="text-sm text-gray-500">Alerts on your phone</p>
              </div>
              <Toggle enabled={pushEnabled} onToggle={() => setPushEnabled(!pushEnabled)} />
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <Smartphone size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-800">SMS notifications</p>
                <p className="text-sm text-gray-500">Text message alerts</p>
              </div>
              <Toggle enabled={smsEnabled} onToggle={() => setSmsEnabled(!smsEnabled)} />
            </div>
          </div>
        </div>

        {/* Notification types */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">What to notify</p>
          </div>
          <div className="divide-y divide-gray-100">
            {settings.map((setting) => {
              const Icon = setting.icon;
              return (
                <div key={setting.id} className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Icon size={18} className="text-gray-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{setting.title}</p>
                    <p className="text-sm text-gray-500">{setting.description}</p>
                  </div>
                  <Toggle enabled={setting.enabled} onToggle={() => toggleSetting(setting.id)} />
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-center text-gray-400 text-sm">
          You can change these settings at any time
        </p>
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

export default LocalNotifications;
