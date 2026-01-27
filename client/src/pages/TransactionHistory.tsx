import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, Clock, X, ArrowLeft, Download, Flag, Phone, User } from 'lucide-react';

interface Transaction {
  id: number;
  type: string;
  amount: number;
  currency: string;
  fee: number;
  status: string;
  date: string;
  completedAt?: string;
  direction: 'sent' | 'received';
  counterpartyName: string;
  counterpartyPhone?: string;
  amountGhs?: number;
  amountUsd?: number;
}

interface Pagination {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

const TransactionHistory = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const { user, getAuthHeaders } = useAuth();
  const [, navigate] = useLocation();

  const isDiaspora = user?.userType === 'diaspora';

  useEffect(() => {
    loadTransactions();
  }, [activeFilter]);

  const loadTransactions = async (loadMore = false) => {
    try {
      if (loadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setTransactions([]);
      }

      const offset = loadMore ? transactions.length : 0;
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/transactions/history?type=${activeFilter}&limit=20&offset=${offset}`,
        { headers: getAuthHeaders() }
      );

      if (response.ok) {
        const data = await response.json();
        if (loadMore) {
          setTransactions(prev => [...prev, ...data.transactions]);
        } else {
          setTransactions(data.transactions);
        }
      } else {
        setError('Failed to load transactions');
      }
    } catch (error) {
      console.error('Load transactions error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-orange-600" />;
      case 'failed':
      case 'refunded':
        return <X className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-3 py-1 rounded-full text-xs font-medium";
    switch (status) {
      case 'completed':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'pending':
        return `${baseClasses} bg-orange-100 text-orange-800`;
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'refunded':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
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

  const getTransactionIcon = (type: string, direction: string) => {
    if (isDiaspora) {
      return <User className="w-5 h-5 text-gray-600" />;
    }

    // Local user icons
    switch (type) {
      case 'local_p2p':
        return direction === 'received' ? <ArrowLeft className="w-5 h-5 text-green-600 rotate-180" /> : <ArrowLeft className="w-5 h-5 text-gray-600" />;
      case 'momo_out':
        return <Phone className="w-5 h-5 text-purple-600" />;
      case 'airtime':
        return <Phone className="w-5 h-5 text-blue-600" />;
      case 'bill':
        return <Flag className="w-5 h-5 text-orange-600" />;
      default:
        return <User className="w-5 h-5 text-gray-600" />;
    }
  };

  const getTransactionDescription = (transaction: Transaction) => {
    if (isDiaspora) {
      return transaction.counterpartyName || transaction.counterpartyPhone || 'Unknown';
    }

    // Local descriptions
    switch (transaction.type) {
      case 'local_p2p':
        return transaction.direction === 'received'
          ? `From ${transaction.counterpartyName}`
          : `To ${transaction.counterpartyName}`;
      case 'momo_out':
        return `MoMo to ${transaction.counterpartyPhone}`;
      case 'airtime':
        return `Airtime to ${transaction.counterpartyPhone}`;
      case 'bill':
        return `Bill payment - ${transaction.counterpartyName}`;
      default:
        return transaction.counterpartyName || 'Transaction';
    }
  };

  const openReceipt = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowReceiptModal(true);
  };

  const closeReceipt = () => {
    setShowReceiptModal(false);
    setSelectedTransaction(null);
  };

  const filterTabs = isDiaspora
    ? [
        { id: 'all' as const, label: 'All' },
        { id: 'sent' as const, label: 'Sent' },
        { id: 'received' as const, label: 'Pending' }, // For diaspora, received means pending transfers
      ]
    : [
        { id: 'all' as const, label: 'All' },
        { id: 'received' as const, label: 'Received' },
        { id: 'sent' as const, label: 'Sent' },
      ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <div className="text-gray-600">Loading transactions...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDiaspora ? 'bg-gray-50' : 'bg-green-50'}`}>
      {/* Header */}
      <div className={`bg-gradient-to-br ${isDiaspora ? 'from-purple-600 via-purple-800 to-purple-700' : 'from-green-600 via-green-700 to-green-800'} text-white px-6 pt-12 pb-8`}>
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate(isDiaspora ? '/diaspora/dashboard' : '/local/dashboard')}
            className="p-3 bg-black/20 rounded-full mr-4"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold">Transaction History</h1>
        </div>

        {/* Filter Tabs */}
        <div className="flex space-x-2 bg-white/10 rounded-xl p-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-colors ${
                activeFilter === tab.id
                  ? 'bg-white text-purple-600'
                  : 'text-white/80 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-6 pb-20">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center">
              <X className="text-red-600 mr-3" size={24} />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}

        {transactions.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <User className="text-gray-400" size={32} />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No transactions yet</h3>
            <p className="text-gray-600 mb-6">Your transaction history will appear here</p>
            <button
              onClick={() => navigate(isDiaspora ? '/diaspora/send' : '/send-local')}
              className={`px-6 py-3 rounded-lg text-white font-medium ${
                isDiaspora ? 'bg-purple-600 hover:bg-purple-700' : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              Make Your First Transaction
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                onClick={() => openReceipt(transaction)}
                className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer"
              >
                {isDiaspora ? (
                  // Diaspora view
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(transaction.status)}
                      <div>
                        <div className="font-medium text-gray-900">
                          {transaction.counterpartyName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {transaction.counterpartyPhone}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm text-gray-500 mb-1">
                        {formatDate(transaction.date)}
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-right">
                          <div className="font-semibold text-gray-900">
                            ${transaction.amountUsd || transaction.amount}
                          </div>
                          <div className="text-sm text-gray-600">
                            ₵{transaction.amountGhs || transaction.amount}
                          </div>
                        </div>
                        <div className={getStatusBadge(transaction.status)}>
                          {getStatusText(transaction.status)}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Local view
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getTransactionIcon(transaction.type, transaction.direction)}
                      <div>
                        <div className="font-medium text-gray-900">
                          {getTransactionDescription(transaction)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(transaction.date)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`text-xl font-bold ${
                        transaction.direction === 'received' ? 'text-green-600' : 'text-gray-900'
                      }`}>
                        {transaction.direction === 'received' ? '+' : '-'}₵{transaction.amount}
                      </div>
                      {transaction.fee > 0 && (
                        <div className="text-sm text-gray-500">
                          Fee: ₵{transaction.fee}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Load More Button */}
            {transactions.length >= 20 && (
              <div className="text-center pt-4">
                <button
                  onClick={() => loadTransactions(true)}
                  disabled={loadingMore}
                  className={`px-6 py-3 rounded-lg font-medium ${
                    isDiaspora
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  } disabled:opacity-50`}
                >
                  {loadingMore ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {showReceiptModal && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Transaction Receipt</h2>
                <button
                  onClick={closeReceipt}
                  className="p-2 hover:bg-gray-100 rounded-full"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  {getStatusIcon(selectedTransaction.status)}
                </div>
                <div className="text-lg font-semibold text-gray-900">
                  {getTransactionDescription(selectedTransaction)}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">Transaction ID</span>
                  <span className="font-medium">#{selectedTransaction.id}</span>
                </div>

                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">Date & Time</span>
                  <span className="font-medium">{new Date(selectedTransaction.date).toLocaleString()}</span>
                </div>

                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">Type</span>
                  <span className="font-medium capitalize">{selectedTransaction.type.replace('_', ' ')}</span>
                </div>

                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">
                    {selectedTransaction.direction === 'sent' ? 'To' : 'From'}
                  </span>
                  <span className="font-medium">{selectedTransaction.counterpartyName}</span>
                </div>

                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">Amount</span>
                  <span className="font-bold text-lg">
                    {isDiaspora ? `$${selectedTransaction.amountUsd || selectedTransaction.amount}` : `₵${selectedTransaction.amount}`}
                  </span>
                </div>

                {selectedTransaction.fee > 0 && (
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-600">Fee</span>
                    <span className="font-medium">₵{selectedTransaction.fee}</span>
                  </div>
                )}

                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">Status</span>
                  <div className={getStatusBadge(selectedTransaction.status)}>
                    {getStatusText(selectedTransaction.status)}
                  </div>
                </div>

                <div className="flex justify-between py-2">
                  <span className="text-gray-600">Reference</span>
                  <span className="font-medium font-mono text-sm">TXN_{selectedTransaction.id}</span>
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => {/* TODO: Implement PDF download */}}
                  className="flex-1 flex items-center justify-center space-x-2 py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  <Download size={20} />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={() => {/* TODO: Implement report issue */}}
                  className="flex-1 py-3 px-4 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                >
                  Report Issue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionHistory;