import { formatCurrency } from '../../lib/exchangeRate';
import { displayGhanaPhone } from '../../lib/phone';

interface Transfer {
  id: string;
  recipientPhone: string;
  recipientName: string;
  amount: number;
  amountUsd: number;
  amountGhs: number;
  fee: number;
  status: string;
  createdAt: Date;
}

interface TransferListProps {
  transfers: Transfer[];
}

const TransferList = ({ transfers }: TransferListProps) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="text-green-600 text-sm">✓</span>;
      case 'pending':
        return <span className="text-orange-600 text-sm">⏱</span>;
      case 'failed':
      case 'refunded':
        return <span className="text-red-600 text-sm">✗</span>;
      default:
        return <span className="text-gray-600 text-sm">○</span>;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Delivered';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      case 'refunded':
        return 'Refunded';
      default:
        return status;
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    } else if (days === 1) {
      return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    } else if (days < 7) {
      return `${days} days ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  if (transfers.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <div className="text-4xl mb-2">📭</div>
        <div>No transfers yet</div>
        <div className="text-sm">Your recent transfers will appear here</div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {transfers.map((transfer) => (
        <div
          key={transfer.id}
          className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-gray-100"
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <div className="font-medium text-gray-900 text-sm">
                  {transfer.recipientName}
                </div>
                <div className={`flex items-center text-xs font-medium px-2 py-1 rounded-full ${
                  transfer.status === 'completed'
                    ? 'bg-green-100 text-green-700'
                    : transfer.status === 'pending'
                    ? 'bg-orange-100 text-orange-700'
                    : transfer.status === 'failed' || transfer.status === 'refunded'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {getStatusIcon(transfer.status)}
                  <span className="ml-1">{getStatusText(transfer.status)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  {formatDate(new Date(transfer.createdAt))}
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">
                    ₵{transfer.amountGhs.toFixed(0)} <span className="text-gray-500 font-normal">${transfer.amountUsd.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default TransferList;