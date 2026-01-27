import { Link, useLocation } from 'wouter';
import { ArrowLeft, Home, Send, Clock, Settings, ArrowUpRight, ArrowDownLeft, Smartphone, Zap } from 'lucide-react';

const History = () => {
  const [, navigate] = useLocation();

  // Mock transaction history
  const transactions = [
    { id: '1', name: 'Ama Serwaa', amount: 50.00, date: 'Today, 2:30 PM', type: 'received', icon: ArrowDownLeft },
    { id: '2', name: 'MTN Airtime', amount: -20.00, date: 'Today, 10:15 AM', type: 'airtime', icon: Smartphone },
    { id: '3', name: 'Kofi Mensah', amount: -100.00, date: 'Yesterday', type: 'sent', icon: ArrowUpRight },
    { id: '4', name: 'ECG Prepaid', amount: -75.00, date: 'Jan 14, 2026', type: 'bill', icon: Zap },
    { id: '5', name: 'Daniel Owusu', amount: 200.00, date: 'Jan 13, 2026', type: 'received', icon: ArrowDownLeft },
    { id: '6', name: 'Vodafone Airtime', amount: -10.00, date: 'Jan 12, 2026', type: 'airtime', icon: Smartphone },
  ];

  const getIconBg = (type: string) => {
    switch (type) {
      case 'received': return 'bg-emerald-100 text-emerald-600';
      case 'sent': return 'bg-red-100 text-red-600';
      case 'airtime': return 'bg-sky-100 text-sky-600';
      case 'bill': return 'bg-amber-100 text-amber-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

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
          <h1 className="text-xl font-bold">Transaction History</h1>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="px-6 py-4 bg-white border-b border-gray-100">
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-[#0B814A] text-white text-sm font-medium rounded-full">
            All
          </button>
          <button className="px-4 py-2 bg-gray-100 text-gray-600 text-sm font-medium rounded-full hover:bg-gray-200 transition-colors">
            Received
          </button>
          <button className="px-4 py-2 bg-gray-100 text-gray-600 text-sm font-medium rounded-full hover:bg-gray-200 transition-colors">
            Sent
          </button>
        </div>
      </div>

      {/* Transactions List */}
      <div className="px-6 py-4">
        <div className="space-y-3">
          {transactions.map((tx) => {
            const IconComponent = tx.icon;
            return (
              <div
                key={tx.id}
                className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getIconBg(tx.type)}`}>
                      <IconComponent size={18} />
                    </div>
                    <div>
                      <div className="font-medium text-gray-800">{tx.name}</div>
                      <div className="text-sm text-gray-500">{tx.date}</div>
                    </div>
                  </div>
                  <div className={`text-lg font-semibold ${tx.amount > 0 ? 'text-emerald-600' : 'text-gray-800'}`}>
                    {tx.amount > 0 ? '+' : ''}₵{Math.abs(tx.amount).toFixed(2)}
                  </div>
                </div>
              </div>
            );
          })}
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
          <Link href="/local/history" className="flex flex-col items-center py-2 px-4 text-[#0B814A]">
            <Clock size={22} />
            <span className="text-xs mt-1 font-medium">History</span>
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

export default History;
