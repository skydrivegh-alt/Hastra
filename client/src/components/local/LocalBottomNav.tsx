import { Link, useLocation } from 'wouter';
import { Home, Send, Clock, Settings } from 'lucide-react';

interface LocalBottomNavProps {
  activeTab: 'home' | 'send' | 'history' | 'settings';
}

const LocalBottomNav = ({ activeTab }: LocalBottomNavProps) => {
  const [location] = useLocation();

  const navItems = [
    {
      id: 'home' as const,
      label: 'Home',
      icon: Home,
      route: '/local/dashboard',
    },
    {
      id: 'send' as const,
      label: 'Send',
      icon: Send,
      route: '/local/send',
    },
    {
      id: 'history' as const,
      label: 'History',
      icon: Clock,
      route: '/local/history',
    },
    {
      id: 'settings' as const,
      label: 'Settings',
      icon: Settings,
      route: '/local/settings',
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2 safe-area-bottom">
      <div className="flex justify-around items-center">
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id;

          return (
            <Link
              key={item.id}
              href={item.route}
              className={`flex flex-col items-center py-2 px-4 transition-colors ${
                isActive
                  ? 'text-[#0B814A]'
                  : 'text-gray-400 hover:text-[#0B814A]'
              }`}
            >
              <IconComponent size={22} />
              <span className={`text-xs mt-1 ${isActive ? 'font-medium' : ''}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default LocalBottomNav;
