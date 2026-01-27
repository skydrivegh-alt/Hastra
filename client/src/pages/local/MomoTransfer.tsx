import { Link, useLocation } from 'wouter';
import { ArrowLeft, Wallet, Home, Send, Clock, Settings } from 'lucide-react';

const MomoTransfer = () => {
  const [, navigate] = useLocation();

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
          <h1 className="text-xl font-bold">MoMo Transfer</h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-8">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
          <div className="w-16 h-16 bg-violet-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wallet size={32} className="text-violet-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">MoMo Transfer</h2>
          <p className="text-gray-500 mb-6">
            Send money directly to any mobile money wallet (MTN, Vodafone, AirtelTigo, Telecel).
          </p>
          <p className="text-sm text-gray-400">
            This feature is coming soon. You'll be able to transfer funds from your HastraPay wallet to any MoMo number.
          </p>
        </div>

        <div className="mt-6 bg-violet-50 rounded-xl p-4 border border-violet-100">
          <p className="text-sm text-violet-800">
            <strong>Transfer fees:</strong> ₵2 for amounts under ₵500, ₵5 for larger amounts.
          </p>
        </div>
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
          <Link href="/local/settings" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors">
            <Settings size={22} />
            <span className="text-xs mt-1">Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default MomoTransfer;
