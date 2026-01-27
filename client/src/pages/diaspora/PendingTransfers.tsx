import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import BottomNav from '../../components/BottomNav';
import { Clock, Phone, DollarSign, AlertTriangle } from 'lucide-react';

interface PendingTransfer {
  id: number;
  recipientPhone: string;
  amountGhs: string;
  amountUsd: string;
  expiresAt: string;
  createdAt: string;
  status: string;
  hoursRemaining: number;
}

const PendingTransfers = () => {
  const [pendingTransfers, setPendingTransfers] = useState<PendingTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { getAuthHeaders } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    fetchPendingTransfers();
  }, []);

  const fetchPendingTransfers = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/diaspora/pending-transfers`, {
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const data = await response.json();
        setPendingTransfers(data.pendingTransfers || []);
      } else {
        setError('Failed to load pending transfers');
      }
    } catch (error) {
      console.error('Fetch pending transfers error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelTransfer = async (transferId: number) => {
    if (!confirm('Are you sure you want to cancel this transfer? This will refund the payment to your original payment method.')) {
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/diaspora/cancel-transfer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ transferId }),
      });

      if (response.ok) {
        alert('Transfer cancelled and refunded successfully!');
        // Refresh the list after cancellation
        fetchPendingTransfers();
      } else {
        const error = await response.json();
        alert(`Failed to cancel transfer: ${error.error}`);
      }
    } catch (error) {
      console.error('Cancel transfer error:', error);
      alert('Network error. Please try again.');
    }
  };

  const formatTimeRemaining = (hours: number) => {
    if (hours <= 0) return 'Expired';
    if (hours < 24) return `${hours}h remaining`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h remaining`;
  };

  const getUrgencyColor = (hours: number) => {
    if (hours <= 0) return 'text-red-600 bg-red-50';
    if (hours <= 24) return 'text-orange-600 bg-orange-50';
    return 'text-blue-600 bg-blue-50';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <div className="text-gray-600">Loading pending transfers...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Pending Transfers</h1>
              <p className="text-gray-600 text-sm">
                {pendingTransfers.length} transfer{pendingTransfers.length !== 1 ? 's' : ''} waiting to be claimed
              </p>
            </div>
            <button
              onClick={() => navigate('/diaspora/dashboard')}
              className="text-purple-600 hover:text-purple-700"
            >
              ← Back
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <AlertTriangle className="text-red-600 mr-2" size={20} />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}

        {pendingTransfers.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📦</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No pending transfers</h3>
            <p className="text-gray-600 mb-6">All your transfers have been claimed or expired.</p>
            <button
              onClick={() => navigate('/diaspora/send')}
              className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700"
            >
              Send New Transfer
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingTransfers.map((transfer) => (
              <div key={transfer.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-3">
                      <Phone className="text-gray-400 mr-2" size={20} />
                      <span className="font-medium text-gray-900">{transfer.recipientPhone}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center">
                        <DollarSign className="text-green-600 mr-1" size={16} />
                        <div>
                          <div className="text-sm text-gray-600">USD Amount</div>
                          <div className="font-semibold text-gray-900">${transfer.amountUsd}</div>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <span className="text-green-600 mr-1">₵</span>
                        <div>
                          <div className="text-sm text-gray-600">GHS Amount</div>
                          <div className="font-semibold text-gray-900">₵{transfer.amountGhs}</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Clock className="text-gray-400 mr-2" size={16} />
                        <span className={`text-sm px-2 py-1 rounded-full ${getUrgencyColor(transfer.hoursRemaining)}`}>
                          {formatTimeRemaining(transfer.hoursRemaining)}
                        </span>
                      </div>

                      <div className="text-xs text-gray-500">
                        Created {new Date(transfer.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="ml-4">
                    <button
                      onClick={() => handleCancelTransfer(transfer.id)}
                      className="bg-red-100 text-red-600 px-3 py-1 rounded text-sm hover:bg-red-200"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav activeTab="home" />
    </div>
  );
};

export default PendingTransfers;