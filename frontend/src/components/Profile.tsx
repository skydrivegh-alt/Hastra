import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Profile = () => {
  const [email, setEmail] = useState('');
  const [balance, setBalance] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');
      try {
        const res = await axios.get('http://localhost:5000/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEmail(res.data.email);
        setBalance(res.data.balance);
      } catch (err) {
        navigate('/login');
      }
    };
    fetchData();
  }, [navigate]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.put('http://localhost:5000/profile', { email }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Profile updated');
    } catch (err: any) {
      alert(err.response.data.error);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl mb-4">Profile Settings</h1>
      <button onClick={() => navigate('/dashboard')} className="bg-purple-600 p-2 rounded mb-4">Back to Dashboard</button>
      <form onSubmit={handleUpdate}>
        <div className="mb-4">
          <label className="block mb-2">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2 text-black"
            required
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2">Balance</label>
          <p>${balance} USD</p>
        </div>
        <button type="submit" className="bg-purple-600 p-2 rounded">Update</button>
      </form>
    </div>
  );
};

export default Profile;