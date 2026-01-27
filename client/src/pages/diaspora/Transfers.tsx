import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Search, Filter, Home, ArrowLeftRight, Send, Users, HelpCircle } from 'lucide-react';

interface Transfer {
  id: string;
  name: string;
  phone: string;
  status: 'delivered' | 'pending' | 'failed';
  date: string;
  amountGhs: number;
  amountUsd: number;
}

const DiasporaTransfers = () => {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'delivered' | 'pending'>('all');

  // Mock transfers data
  const transfers: Transfer[] = [
    { id: '1', name: 'Kwame Mensah', phone: '+233244123456', status: 'delivered', date: 'Jan 15, 2026', amountGhs: 1250.00, amountUsd: 100.00 },
    { id: '2', name: 'Ama Serwaa', phone: '+233502345678', status: 'delivered', date: 'Jan 12, 2026', amountGhs: 625.00, amountUsd: 50.00 },
    { id: '3', name: 'Kofi Asante', phone: '+233249876543', status: 'pending', date: 'Jan 10, 2026', amountGhs: 2500.00, amountUsd: 200.00 },
    { id: '4', name: 'Ama Serwaa', phone: '+233502345678', status: 'delivered', date: 'Jan 5, 2026', amountGhs: 375.00, amountUsd: 30.00 },
    { id: '5', name: 'Kwame Mensah', phone: '+233244123456', status: 'delivered', date: 'Dec 28, 2025', amountGhs: 1875.00, amountUsd: 150.00 },
    { id: '6', name: 'Yaa Asantewaa', phone: '+233271234567', status: 'delivered', date: 'Dec 20, 2025', amountGhs: 625.00, amountUsd: 50.00 },
  ];

  const filteredTransfers = transfers.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         t.phone.includes(searchQuery);
    const matchesFilter = filter === 'all' || t.status === filter;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'text-[#10B981]';
      case 'pending': return 'text-[#F59E0B]';
      case 'failed': return 'text-[#EF4444]';
      default: return 'text-[#6B7280]';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered': return '✓';
      case 'pending': return '⏱';
      case 'failed': return '✗';
      default: return '';
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] pb-24">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={() => navigate('/diaspora/dashboard')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
          >
            <ArrowLeft size={24} className="text-[#1F2937]" />
          </button>
          <h1 className="text-xl font-semibold text-[#1F2937]">Transfer history</h1>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            placeholder="Search transfers"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2 mt-4">
          {(['all', 'delivered', 'pending'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </header>

      {/* Transfers List */}
      <div className="p-4">
        {filteredTransfers.length > 0 ? (
          <div className="bg-white rounded-xl shadow-sm divide-y divide-[#F3F4F6]">
            {filteredTransfers.map((transfer) => (
              <button
                key={transfer.id}
                onClick={() => navigate(`/diaspora/transfer-details/${transfer.id}`)}
                className="w-full p-4 flex items-center justify-between hover:bg-[#FAFBFC] transition-colors first:rounded-t-xl last:rounded-b-xl"
              >
                <div className="text-left">
                  <p className="font-semibold text-[#1F2937]">{transfer.name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`text-xs font-medium flex items-center gap-0.5 ${getStatusColor(transfer.status)}`}>
                      {getStatusIcon(transfer.status)} {transfer.status.charAt(0).toUpperCase() + transfer.status.slice(1)}
                    </span>
                    <span className="text-[#9CA3AF] text-xs">•</span>
                    <span className="text-[#6B7280] text-xs">{transfer.date}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#1F2937]">GHS {transfer.amountGhs.toFixed(2)}</p>
                  <p className="text-[#6B7280] text-xs mt-0.5">USD {transfer.amountUsd.toFixed(2)}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-8 text-center shadow-sm">
            <p className="text-[#6B7280]">No transfers found</p>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#F3F4F6] px-2 py-2">
        <div className="flex items-center justify-around max-w-md mx-auto">
          <button 
            onClick={() => navigate('/diaspora/dashboard')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <Home size={22} />
            <span className="text-xs mt-1">Home</span>
          </button>
          <button className="flex flex-col items-center py-2 px-3 text-[#7C3AED]">
            <ArrowLeftRight size={22} />
            <span className="text-xs mt-1 font-medium">Transfers</span>
          </button>
          <button 
            onClick={() => navigate('/diaspora/send-money')}
            className="flex flex-col items-center py-2 px-3"
          >
            <div className="w-12 h-12 bg-[#7C3AED] rounded-full flex items-center justify-center -mt-4 shadow-lg hover:bg-[#6D28D9] transition-colors">
              <Send size={22} className="text-white" />
            </div>
            <span className="text-xs mt-1 text-[#7C3AED] font-medium">Send</span>
          </button>
          <button 
            onClick={() => navigate('/diaspora/receivers')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <Users size={22} />
            <span className="text-xs mt-1">Receivers</span>
          </button>
          <button 
            onClick={() => navigate('/diaspora/help')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <HelpCircle size={22} />
            <span className="text-xs mt-1">Help</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default DiasporaTransfers;
