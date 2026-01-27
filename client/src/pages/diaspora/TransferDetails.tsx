import { useLocation, useParams } from 'wouter';
import { ArrowLeft, Share2, Download, User, Check, Clock, AlertCircle } from 'lucide-react';

const DiasporaTransferDetails = () => {
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();

  // Mock transfer data (in real app, fetch by ID)
  const transfers: Record<string, {
    id: string;
    name: string;
    phone: string;
    status: 'delivered' | 'pending' | 'failed';
    date: string;
    time: string;
    amountGhs: number;
    amountUsd: number;
    fee: number;
    exchangeRate: number;
    transferId: string;
  }> = {
    '1': { id: '1', name: 'Kwame Mensah', phone: '+233244123456', status: 'delivered', date: 'Jan 15, 2026', time: '2:30 PM', amountGhs: 1250.00, amountUsd: 100.00, fee: 2.00, exchangeRate: 12.50, transferId: 'TRF82734561' },
    '2': { id: '2', name: 'Ama Serwaa', phone: '+233502345678', status: 'delivered', date: 'Jan 12, 2026', time: '10:15 AM', amountGhs: 625.00, amountUsd: 50.00, fee: 1.00, exchangeRate: 12.50, transferId: 'TRF82734562' },
    '3': { id: '3', name: 'Kofi Asante', phone: '+233249876543', status: 'pending', date: 'Jan 10, 2026', time: '4:45 PM', amountGhs: 2500.00, amountUsd: 200.00, fee: 4.00, exchangeRate: 12.50, transferId: 'TRF82734563' },
  };

  const transfer = transfers[params.id || '1'] || transfers['1'];

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'delivered':
        return { color: 'bg-[#ECFDF5] text-[#10B981]', icon: Check, label: 'Delivered' };
      case 'pending':
        return { color: 'bg-[#FEF3C7] text-[#F59E0B]', icon: Clock, label: 'Pending' };
      case 'failed':
        return { color: 'bg-[#FEE2E2] text-[#EF4444]', icon: AlertCircle, label: 'Failed' };
      default:
        return { color: 'bg-[#F3F4F6] text-[#6B7280]', icon: Clock, label: 'Unknown' };
    }
  };

  const statusInfo = getStatusInfo(transfer.status);
  const StatusIcon = statusInfo.icon;

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/diaspora/transfers')}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
            >
              <ArrowLeft size={24} className="text-[#1F2937]" />
            </button>
            <h1 className="text-xl font-semibold text-[#1F2937]">Transfer details</h1>
          </div>
          <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors">
            <Share2 size={20} className="text-[#6B7280]" />
          </button>
        </div>
      </header>

      <div className="p-6">
        {/* Status */}
        <div className="flex flex-col items-center mb-8">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${statusInfo.color}`}>
            <StatusIcon size={32} />
          </div>
          <span className={`text-lg font-semibold ${statusInfo.color.split(' ')[1]}`}>
            {statusInfo.label}
          </span>
          <p className="text-[#6B7280] text-sm mt-1">{transfer.date} at {transfer.time}</p>
        </div>

        {/* Amount */}
        <div className="bg-white rounded-xl p-6 shadow-sm mb-4">
          <div className="text-center mb-6">
            <p className="text-[#6B7280] text-sm mb-1">Amount received</p>
            <p className="text-4xl font-bold text-[#1F2937]">GHS {transfer.amountGhs.toFixed(2)}</p>
          </div>

          {/* Recipient */}
          <div className="border-t border-[#F3F4F6] pt-4">
            <p className="text-xs text-[#6B7280] uppercase tracking-wider mb-3">Recipient</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <User size={20} className="text-[#6B7280]" />
              </div>
              <div>
                <p className="font-semibold text-[#1F2937]">{transfer.name}</p>
                <p className="text-sm text-[#6B7280]">{transfer.phone}</p>
              </div>
              <span className="ml-auto text-lg">🇬🇭</span>
            </div>
          </div>
        </div>

        {/* Transfer details */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-4">
          <div className="p-4 border-b border-[#F3F4F6]">
            <p className="text-xs text-[#6B7280] uppercase tracking-wider">Transfer details</p>
          </div>
          <div className="divide-y divide-[#F3F4F6]">
            <div className="px-4 py-3 flex justify-between">
              <span className="text-[#6B7280]">You sent</span>
              <span className="font-medium text-[#1F2937]">USD {transfer.amountUsd.toFixed(2)}</span>
            </div>
            <div className="px-4 py-3 flex justify-between">
              <span className="text-[#6B7280]">Transfer fee</span>
              <span className="text-[#1F2937]">USD {transfer.fee.toFixed(2)}</span>
            </div>
            <div className="px-4 py-3 flex justify-between">
              <span className="text-[#6B7280]">Total paid</span>
              <span className="font-semibold text-[#1F2937]">USD {(transfer.amountUsd + transfer.fee).toFixed(2)}</span>
            </div>
            <div className="px-4 py-3 flex justify-between">
              <span className="text-[#6B7280]">Exchange rate</span>
              <span className="text-[#1F2937]">1 USD = {transfer.exchangeRate} GHS</span>
            </div>
            <div className="px-4 py-3 flex justify-between">
              <span className="text-[#6B7280]">Transfer ID</span>
              <span className="font-mono text-[#1F2937]">{transfer.transferId}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => navigate(`/diaspora/send-money?recipientId=${transfer.id}&name=${encodeURIComponent(transfer.name)}&phone=${encodeURIComponent(transfer.phone)}`)}
            className="w-full bg-[#7C3AED] text-white py-4 rounded-xl font-semibold hover:bg-[#6D28D9] transition-colors"
          >
            Send again
          </button>
          <button className="w-full bg-white border border-[#E5E7EB] text-[#1F2937] py-4 rounded-xl font-medium hover:bg-[#F9FAFB] transition-colors flex items-center justify-center gap-2">
            <Download size={20} />
            Download receipt
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiasporaTransferDetails;
