import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, ChevronRight, type LucideIcon } from 'lucide-react';

interface SettingsSectionProps {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
  danger?: boolean;
  defaultExpanded?: boolean;
}

const SettingsSection = ({
  title,
  icon: Icon,
  children,
  danger = false,
  defaultExpanded = true
}: SettingsSectionProps) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className={`bg-white rounded-xl shadow-sm border ${
      danger ? 'border-red-200' : 'border-gray-200'
    } overflow-hidden`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={`w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors ${
          danger ? 'hover:bg-red-50' : ''
        }`}
      >
        <div className="flex items-center space-x-3">
          <Icon size={24} className={danger ? 'text-red-600' : 'text-gray-700'} />
          <h2 className={`text-xl font-bold ${danger ? 'text-red-800' : 'text-gray-800'}`}>
            {title}
          </h2>
        </div>
        <div className={danger ? 'text-red-600' : 'text-gray-600'}>
          {expanded ? <ChevronDown size={24} /> : <ChevronRight size={24} />}
        </div>
      </button>

      {/* Content */}
      {expanded && (
        <div className="px-6 pb-6 space-y-4">
          {children}
        </div>
      )}
    </div>
  );
};

export default SettingsSection;