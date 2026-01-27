import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Transfer {
  id: number;
  recipient_phone: string;
  amount_usd: number;
  amount_ghs: number;
  fee: number;
  status: string;
  created_at: string;
}

const TransferHistory = () => {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');
      try {
        const res = await axios.get('http://localhost:5000/transfers', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTransfers(res.data);
      } catch (err) {
        navigate('/login');
      }
    };
    fetchData();
  }, [navigate]);

  return (
    <div className="p-8">
      <h1 className="text-3xl mb-4">Transfer History</h1>
      <button onClick={() => navigate('/dashboard')} className="bg-purple-600 p-2 rounded mb-4">Back to Dashboard</button>
      <ul>
        {transfers.map((t) => (
          <li key={t.id} className="bg-purple-700 p-4 mb-2 rounded">
            <p>To: {t.recipient_phone}</p>
            <p>Amount: ${t.amount_usd} USD / ₵{t.amount_ghs} GHS</p>
            <p>Fee: ${t.fee}</p>
            <p>Status: {t.status}</p>
            <p>Date: {new Date(t.created_at).toLocaleString()}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TransferHistory;