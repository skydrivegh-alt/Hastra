import { useLocation } from 'wouter';

interface BottomNavProps {
  activeTab: 'home' | 'transfers' | 'send' | 'recipients' | 'profile';
}

const BottomNav = ({ activeTab }: BottomNavProps) => {
  const [, navigate] = useLocation();

  const navItems = [
    {
      id: 'home' as const,
      label: 'Home',
      icon: '🏠',
      route: '/dashboard',
    },
    {
      id: 'transfers' as const,
      label: 'Transfers',
      icon: '📋',
      route: '/transfers',
    },
    {
      id: 'send' as const,
      label: 'Send',
      icon: '➕',
      route: '/diaspora/send',
      isPrimary: true,
    },
    {
      id: 'recipients' as const,
      label: 'Recipients',
      icon: '👥',
      route: '/recipients',
    },
    {
      id: 'profile' as const,
      label: 'Profile',
      icon: '👤',
      route: '/profile',
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 safe-area-bottom">
      <div className="flex justify-around items-end px-2 py-3">
        {/* Home */}
        <button
          onClick={() => navigate(navItems[0].route)}
          className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
            activeTab === navItems[0].id
              ? 'text-purple-600'
              : 'text-gray-500 hover:text-purple-600'
          }`}
        >
          <span className="text-lg mb-1">{navItems[0].icon}</span>
          <span className="text-xs font-medium">{navItems[0].label}</span>
        </button>

        {/* Transfers */}
        <button
          onClick={() => navigate(navItems[1].route)}
          className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
            activeTab === navItems[1].id
              ? 'text-purple-600'
              : 'text-gray-500 hover:text-purple-600'
          }`}
        >
          <span className="text-lg mb-1">{navItems[1].icon}</span>
          <span className="text-xs font-medium">{navItems[1].label}</span>
        </button>

        {/* Send (elevated) */}
        <div className="flex-1 flex justify-center -mt-4">
          <button
            onClick={() => navigate(navItems[2].route)}
            className="bg-purple-600 text-white rounded-full p-4 shadow-lg hover:bg-purple-700 transition-all duration-200 hover:scale-105"
          >
            <span className="text-xl">{navItems[2].icon}</span>
          </button>
        </div>

        {/* Recipients */}
        <button
          onClick={() => navigate(navItems[3].route)}
          className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
            activeTab === navItems[3].id
              ? 'text-purple-600'
              : 'text-gray-500 hover:text-purple-600'
          }`}
        >
          <span className="text-lg mb-1">{navItems[3].icon}</span>
          <span className="text-xs font-medium">{navItems[3].label}</span>
        </button>

        {/* Profile */}
        <button
          onClick={() => navigate(navItems[4].route)}
          className={`flex flex-col items-center justify-center p-2 rounded-lg transition-colors ${
            activeTab === navItems[4].id
              ? 'text-purple-600'
              : 'text-gray-500 hover:text-purple-600'
          }`}
        >
          <span className="text-lg mb-1">{navItems[4].icon}</span>
          <span className="text-xs font-medium">{navItems[4].label}</span>
        </button>
      </div>
    </div>
  );
};

export default BottomNav;