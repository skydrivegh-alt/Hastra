import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

interface Recipient {
  id: number;
  phone: string;
  name: string;
}

const Recipients = () => {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');
      try {
        const res = await axios.get('http://localhost:5000/recipients', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecipients(res.data);
      } catch (err) {
        navigate('/login');
      }
    };
    fetchData();
  }, [navigate]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://localhost:5000/recipients', { phone, name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRecipients([...recipients, { id: Date.now(), phone, name }]);
      setPhone('');
      setName('');
    } catch (err: any) {
      alert(err.response.data.error);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl mb-4">Recipients</h1>
      <button onClick={() => navigate('/dashboard')} className="bg-purple-600 p-2 rounded mb-4">Back to Dashboard</button>
      <form onSubmit={handleAdd} className="mb-8">
        <input
          type="tel"
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full p-2 mb-4 text-black"
          required
        />
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full p-2 mb-4 text-black"
          required
        />
        <button type="submit" className="bg-purple-600 p-2 rounded">Add Recipient</button>
      </form>
      <ul>
        {recipients.map((r) => (
          <li key={r.id} className="bg-purple-700 p-4 mb-2 rounded">
            <p>{r.name}: {r.phone}</p>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Recipients;