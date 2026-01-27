import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, CheckCircle, AlertTriangle } from 'lucide-react';

interface Stats {
  users: { total: number; diaspora: number; local: number };
  transactions: { total: number; volume: { ghs: number; usd: number } };
  pendingTransfers: number;
  pendingKyc: number;
}

interface Transaction {
  id: number;
  type: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: string;
  senderId: number;
  recipientId: number | null;
  recipientPhone: string | null;
}

interface PendingKYC {
  id: number;
  userId: number;
  documentType: string;
  documentNumber: string;
  documentImageUrl: string;
  selfieImageUrl: string;
  createdAt: string;
  userName: string | null;
  userEmail: string | null;
  userPhone: string | null;
  userType: string | null;
}

const AdminDashboard = () => {
  const { getAuthHeaders, user } = useAuth();
  const [, navigate] = useLocation();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [pendingKyc, setPendingKyc] = useState<PendingKYC[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || user.userType !== 'admin') {
      navigate('/login');
      return;
    }
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, txRes, kycRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/api/admin/stats`, { headers: getAuthHeaders() }),
        fetch(`${import.meta.env.VITE_API_URL}/api/admin/recent-transactions`, { headers: getAuthHeaders() }),
        fetch(`${import.meta.env.VITE_API_URL}/api/admin/pending-kyc`, { headers: getAuthHeaders() }),
      ]);

      if (!statsRes.ok || !txRes.ok || !kycRes.ok) {
        throw new Error('Failed to load admin data');
      }

      const statsData = await statsRes.json();
      const txData = await txRes.json();
      const kycData = await kycRes.json();

      setStats(statsData);
      setRecentTx(txData.transactions || []);
      setPendingKyc(kycData.pending || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const approveKyc = async (userId: number) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/approve-kyc/${userId}`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        setPendingKyc(p => p.filter(k => k.userId !== userId));
        loadData();
      }
    } catch (err) {
      console.error('Approve KYC error', err);
    }
  };

  const rejectKyc = async (userId: number) => {
    const reason = prompt('Enter rejection reason');
    if (!reason) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/reject-kyc/${userId}`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        setPendingKyc(p => p.filter(k => k.userId !== userId));
        loadData();
      }
    } catch (err) {
      console.error('Reject KYC error', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-700">Loading admin dashboard...</div>
      </div>
    );
  }

  if (!user || user.userType !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-700">Admin access required</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Users" value={stats.users.total} subtitle={`Diaspora: ${stats.users.diaspora} • Local: ${stats.users.local}`} />
            <StatCard title="Transactions" value={stats.transactions.total} subtitle="All types" />
            <StatCard title="Volume (₵)" value={`₵${stats.transactions.volume.ghs.toLocaleString(undefined, { maximumFractionDigits: 2 })}`} subtitle="Total GHS" />
            <StatCard title="Pending KYC" value={stats.pendingKyc} subtitle={`Pending transfers: ${stats.pendingTransfers}`} />
          </div>
        )}

        {/* Pending KYC */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">Pending KYC Reviews</h2>
            <span className="text-sm text-gray-500">{pendingKyc.length} pending</span>
          </div>
          <div className="divide-y divide-gray-100">
            {pendingKyc.length === 0 && (
              <div className="p-4 text-gray-500 text-sm">No pending KYC.</div>
            )}
            {pendingKyc.map(item => (
              <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <div className="font-semibold text-gray-800">{item.userName || 'Unknown User'}</div>
                  <div className="text-sm text-gray-600">{item.userEmail || item.userPhone || 'No contact'}</div>
                  <div className="text-xs text-gray-500">Submitted: {new Date(item.createdAt).toLocaleString()}</div>
                  <div className="text-xs text-gray-500">Doc: {item.documentType} • {item.documentNumber}</div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    className="px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
                    onClick={() => approveKyc(item.userId)}
                  >
                    Approve
                  </button>
                  <button
                    className="px-3 py-2 bg-red-100 text-red-700 text-sm rounded-lg hover:bg-red-200"
                    onClick={() => rejectKyc(item.userId)}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">Recent Transactions</h2>
            <span className="text-sm text-gray-500">Last 50</span>
          </div>
          <div className="divide-y divide-gray-100">
            {recentTx.length === 0 && (
              <div className="p-4 text-gray-500 text-sm">No transactions.</div>
            )}
            {recentTx.map(tx => (
              <div key={tx.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-800">{tx.type}</div>
                  <div className="text-xs text-gray-500">{new Date(tx.createdAt).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-gray-900">
                    {tx.currency === 'GHS' ? `₵${tx.amount}` : `$${tx.amount}`}
                  </div>
                  <div className="text-xs text-gray-500">{tx.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, subtitle }: { title: string; value: any; subtitle?: string }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
    <div className="text-sm text-gray-500">{title}</div>
    <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
    {subtitle && <div className="text-xs text-gray-500 mt-1">{subtitle}</div>}
  </div>
);

export default AdminDashboard;
