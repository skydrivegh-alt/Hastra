import { Link, useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { Send, Smartphone, Zap, Wallet, LogOut, Eye, EyeOff, Home, Clock, Settings, ChevronRight, RefreshCw, AlertCircle } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

interface WalletBalance {
  walletId: number;
  balance: number;
  balanceCents: number;
  formattedBalance: string;
  currency: string;
  dailyLimit: number;
  dailyRemaining: number;
  status: string;
  lastTransactionAt: string | null;
}

interface WalletTransaction {
  id: number;
  type: string;
  direction: string;
  amount: number;
  formattedAmount: string;
  description: string | null;
  channel: string;
  createdAt: string;
  metadata?: Record<string, any>;
}

const LocalDashboard = () => {
  const { user, logout, token } = useAuth();
  const [, navigate] = useLocation();
  const [showBalance, setShowBalance] = useState(true);
  
  // Wallet state
  const [walletData, setWalletData] = useState<WalletBalance | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch wallet data
  const fetchWalletData = useCallback(async () => {
    if (!token) return;
    
    try {
      setError(null);
      
      // Fetch balance and transactions in parallel
      const [balanceRes, txRes] = await Promise.all([
        fetch('/api/wallet/balance', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/wallet/transactions?limit=5', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);
      
      if (!balanceRes.ok) {
        const errorData = await balanceRes.json();
        throw new Error(errorData.error || 'Failed to fetch wallet balance');
      }
      
      const balanceData = await balanceRes.json();
      setWalletData(balanceData);
      
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData.transactions || []);
      }
      
    } catch (err: any) {
      console.error('Wallet fetch error:', err);
      setError(err.message || 'Failed to load wallet data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    // Redirect to login if not authenticated
    if (!user) {
      navigate('/login');
      return;
    }
    
    fetchWalletData();
  }, [user, navigate, fetchWalletData]);
  
  const handleRefresh = () => {
    setRefreshing(true);
    fetchWalletData();
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const actionButtons = [
    {
      id: 'send',
      label: 'Send Money',
      description: 'Transfer to wallet or MoMo',
      icon: Send,
      bgColor: 'bg-emerald-50 hover:bg-emerald-100',
      iconBg: 'bg-emerald-100',
      iconColor: 'text-emerald-600',
      textColor: 'text-emerald-900',
      route: '/local/send',
    },
    {
      id: 'airtime',
      label: 'Buy Airtime',
      description: 'Top up any network',
      icon: Smartphone,
      bgColor: 'bg-sky-50 hover:bg-sky-100',
      iconBg: 'bg-sky-100',
      iconColor: 'text-sky-600',
      textColor: 'text-sky-900',
      route: '/local/airtime',
    },
    {
      id: 'bills',
      label: 'Pay Bills',
      description: 'ECG, Water, Internet',
      icon: Zap,
      bgColor: 'bg-amber-50 hover:bg-amber-100',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      textColor: 'text-amber-900',
      route: '/local/bills',
    },
    {
      id: 'momo',
      label: 'MoMo Transfer',
      description: 'Send to mobile money',
      icon: Wallet,
      bgColor: 'bg-violet-50 hover:bg-violet-100',
      iconBg: 'bg-violet-100',
      iconColor: 'text-violet-600',
      textColor: 'text-violet-900',
      route: '/local/momo',
    },
  ];

  // Format transaction date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return date.toLocaleDateString('en-US', { weekday: 'long' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };
  
  // Get display name for transaction
  const getTxDisplayName = (tx: WalletTransaction) => {
    if (tx.type === 'P2P_RECEIVE') {
      return tx.metadata?.senderName || 'Received';
    } else if (tx.type === 'P2P_SEND') {
      return tx.metadata?.recipientName || 'Sent';
    } else if (tx.type === 'TOP_UP') {
      return tx.channel === 'STRIPE' ? 'Diaspora Transfer' : tx.channel === 'MOMO' ? 'MoMo Top-up' : 'Top-up';
    } else if (tx.type === 'AIRTIME') {
      return `${tx.metadata?.network?.toUpperCase() || ''} Airtime`;
    } else if (tx.type === 'BILL_PAYMENT') {
      return `${tx.metadata?.provider?.toUpperCase() || ''} Bill`;
    } else if (tx.type === 'CASH_OUT') {
      return 'MoMo Cash-out';
    } else if (tx.type === 'CARD_SPEND') {
      return tx.metadata?.merchantName || 'Card Payment';
    }
    return tx.description || tx.type;
  };

  if (!user) {
    return null;
  }
  
  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-[#0B814A] animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your wallet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header - Deep green with subtle gradient */}
      <div className="bg-gradient-to-b from-[#0B814A] to-[#0F9D58] text-white px-6 pt-12 pb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Welcome, {user.name}!</h1>
            <p className="text-emerald-200 text-sm">Your money is safe with HastraPay</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-3 bg-white/15 rounded-full hover:bg-white/25 transition-colors"
            title="Logout"
          >
            <LogOut size={22} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 -mt-6">
        {/* Error Banner */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button 
              onClick={handleRefresh}
              className="text-red-600 text-sm font-medium hover:underline"
            >
              Retry
            </button>
          </div>
        )}
        
        {/* Balance Card - White with shadow */}
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">Available Balance</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors disabled:opacity-50"
                title="Refresh"
              >
                <RefreshCw size={16} className={`text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setShowBalance(!showBalance)}
                className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
              >
                {showBalance ? <Eye size={18} className="text-gray-600" /> : <EyeOff size={18} className="text-gray-600" />}
              </button>
            </div>
          </div>
          <div className="text-4xl font-bold text-[#0B814A] tracking-tight">
            {showBalance 
              ? (walletData?.formattedBalance || `₵${(walletData?.balance || 0).toFixed(2)}`)
              : '••••••'
            }
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-sm text-gray-500">
              Daily limit: ₵{(walletData?.dailyLimit || 500).toFixed(2)}
            </p>
            {walletData?.status && walletData.status !== 'active' && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
                {walletData.status}
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons - Muted card style */}
        <div className="space-y-3 mb-8">
          {actionButtons.map((button) => {
            const IconComponent = button.icon;
            return (
              <Link key={button.id} href={button.route} className="block">
                <div className={`${button.bgColor} rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-sm transition-colors`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 ${button.iconBg} rounded-xl flex items-center justify-center`}>
                      <IconComponent size={24} className={button.iconColor} />
                    </div>
                    <div>
                      <span className={`text-base font-semibold ${button.textColor}`}>{button.label}</span>
                      <p className="text-sm text-gray-500">{button.description}</p>
                    </div>
                  </div>
                  <ChevronRight size={20} className="text-gray-400" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Recent Transactions */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Recent Activity</h2>
            <Link href="/local/history" className="text-sm text-[#0B814A] font-medium hover:underline">
              See all
            </Link>
          </div>
          
          {transactions.length > 0 ? (
            <div className="space-y-3">
              {transactions.map((tx) => {
                const isCredit = tx.direction === 'CREDIT';
                return (
                  <div
                    key={tx.id}
                    className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-800">{getTxDisplayName(tx)}</div>
                        <div className="text-sm text-gray-500">{formatDate(tx.createdAt)}</div>
                      </div>
                      <div className={`text-lg font-semibold ${isCredit ? 'text-emerald-600' : 'text-gray-800'}`}>
                        {isCredit ? '+' : '-'}{tx.formattedAmount || `₵${tx.amount.toFixed(2)}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : !loading && (
            <div className="bg-white rounded-xl p-8 text-center shadow-sm border border-gray-100">
              <div className="text-4xl mb-3">💰</div>
              <p className="text-gray-500">No recent transactions</p>
              <p className="text-xs text-gray-400 mt-2">Your wallet activity will appear here</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation - Clean fintech style */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2 safe-area-bottom">
        <div className="flex justify-around items-center">
          <Link href="/local/dashboard" className="flex flex-col items-center py-2 px-4 text-[#0B814A]">
            <Home size={22} />
            <span className="text-xs mt-1 font-medium">Home</span>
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

export default LocalDashboard;
