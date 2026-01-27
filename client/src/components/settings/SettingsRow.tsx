import type { ReactNode } from 'react';

interface SettingsRowProps {
  label: string;
  value: ReactNode;
}

const SettingsRow = ({ label, value }: SettingsRowProps) => {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
      <div className="text-lg font-medium text-gray-700 min-w-0 flex-1">
        {label}
      </div>
      <div className="text-lg text-gray-900 ml-4 text-right">
        {value}
      </div>
    </div>
  );
};

export default SettingsRow;