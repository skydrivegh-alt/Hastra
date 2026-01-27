import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Bell, Mail, Smartphone, DollarSign, Shield, Megaphone } from 'lucide-react';

interface NotificationSetting {
  id: string;
  icon: React.ElementType;
  title: string;
  description: string;
  enabled: boolean;
}

const DiasporaNotifications = () => {
  const [, navigate] = useLocation();
  const [settings, setSettings] = useState<NotificationSetting[]>([
    {
      id: 'transfers',
      icon: DollarSign,
      title: 'Transfer updates',
      description: 'Get notified when your transfer is sent and received',
      enabled: true,
    },
    {
      id: 'security',
      icon: Shield,
      title: 'Security alerts',
      description: 'Important security notifications',
      enabled: true,
    },
    {
      id: 'promotions',
      icon: Megaphone,
      title: 'Promotions & offers',
      description: 'Special offers and discounts',
      enabled: false,
    },
  ]);

  const [emailEnabled, setEmailEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);

  const toggleSetting = (id: string) => {
    setSettings(settings.map(s => 
      s.id === id ? { ...s, enabled: !s.enabled } : s
    ));
  };

  const Toggle = ({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) => (
    <button
      onClick={onToggle}
      className={`w-12 h-7 rounded-full transition-colors cursor-pointer ${
        enabled ? 'bg-[#7C3AED]' : 'bg-[#E5E7EB]'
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
          <h1 className="text-xl font-semibold text-[#1F2937]">Notifications</h1>
        </div>
      </header>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Notification channels */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#F3F4F6]">
            <p className="text-xs text-[#6B7280] uppercase tracking-wider font-semibold">Notification channels</p>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Bell size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-[#1F2937]">Push notifications</p>
                <p className="text-sm text-[#6B7280]">Receive notifications on your device</p>
              </div>
              <Toggle enabled={pushEnabled} onToggle={() => setPushEnabled(!pushEnabled)} />
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Mail size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-[#1F2937]">Email notifications</p>
                <p className="text-sm text-[#6B7280]">Receive updates via email</p>
              </div>
              <Toggle enabled={emailEnabled} onToggle={() => setEmailEnabled(!emailEnabled)} />
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Smartphone size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-[#1F2937]">SMS notifications</p>
                <p className="text-sm text-[#6B7280]">Receive text message alerts</p>
              </div>
              <Toggle enabled={smsEnabled} onToggle={() => setSmsEnabled(!smsEnabled)} />
            </div>
          </div>
        </div>

        {/* Notification types */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#F3F4F6]">
            <p className="text-xs text-[#6B7280] uppercase tracking-wider font-semibold">What to notify</p>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            {settings.map((setting) => {
              const Icon = setting.icon;
              return (
                <div key={setting.id} className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                    <Icon size={20} className="text-[#6B7280]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#1F2937]">{setting.title}</p>
                    <p className="text-sm text-[#6B7280]">{setting.description}</p>
                  </div>
                  <Toggle enabled={setting.enabled} onToggle={() => toggleSetting(setting.id)} />
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-center text-[#9CA3AF] text-sm">
          You can change these settings at any time
        </p>
      </div>
    </div>
  );
};

export default DiasporaNotifications;
