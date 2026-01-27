import { useEffect, useState } from 'react';

// Simple localStorage helpers
const getFlag = (key: string) => localStorage.getItem(key) === 'true';
const setFlag = (key: string, value: boolean) => localStorage.setItem(key, value ? 'true' : 'false');

const AddToHomeBanner = () => {
  const [promptEvent, setPromptEvent] = useState<any>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setPromptEvent(e);
      if (!getFlag('a2hs-dismissed')) {
        // Show after first action; here we show immediately when available
        setVisible(true);
      }
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!visible || !promptEvent) return null;

  const install = async () => {
    promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setVisible(false);
      setFlag('a2hs-dismissed', true);
    }
  };

  const dismiss = () => {
    setVisible(false);
    setFlag('a2hs-dismissed', true);
  };

  return (
    <div className="fixed bottom-4 inset-x-4 z-50 bg-white shadow-xl border border-gray-200 rounded-2xl p-4 flex items-center justify-between space-x-3">
      <div>
        <div className="text-sm font-semibold text-gray-900">Add HastraPay to Home</div>
        <div className="text-xs text-gray-600">Get faster access like a native app.</div>
      </div>
      <div className="flex items-center space-x-2">
        <button
          onClick={dismiss}
          className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1"
        >
          Dismiss
        </button>
        <button
          onClick={install}
          className="text-xs bg-green-600 text-white px-3 py-2 rounded-lg font-semibold hover:bg-green-700"
        >
          Install
        </button>
      </div>
    </div>
  );
};

export default AddToHomeBanner;
