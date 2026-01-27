import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import axios from 'axios';

const SendMoney = () => {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [ghs, setGhs] = useState(0);
  const [step, setStep] = useState(1); // 1: details, 2: review, 3: payment, 4: success
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const stripe = useStripe();
  const elements = useElements();

  const rate = 12;

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const usd = parseFloat(e.target.value) || 0;
    setAmount(e.target.value);
    setGhs(usd * rate);
  };

  const handleNext = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
    else if (step === 3) {
      handleSend();
    }
  };

  const handleSend = async () => {
    if (!stripe || !elements) return;

    setLoading(true);
    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardElement,
    });

    if (error) {
      alert(error.message);
      setLoading(false);
      return;
    }

    const token = localStorage.getItem('token');
    try {
      const res = await axios.post('http://localhost:5000/send', {
        phone,
        amount: parseFloat(amount),
        paymentMethodId: paymentMethod.id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatus(res.data.status);
      setStep(4);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Error');
    }
    setLoading(false);
  };

  return (
    <div className="p-8">
      {step === 1 && (
        <div>
          <h2 className="text-2xl mb-4">Send Money</h2>
          <input
            type="tel"
            placeholder="Ghana phone number (0244123456)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full p-2 mb-4 text-black"
            required
          />
          <input
            type="number"
            placeholder="Amount in USD"
            value={amount}
            onChange={handleAmountChange}
            className="w-full p-2 mb-4 text-black"
            required
          />
          <p>Equivalent: ₵{ghs.toFixed(2)} GHS</p>
          <button onClick={handleNext} className="bg-purple-600 p-2 rounded">Next</button>
        </div>
      )}
      {step === 2 && (
        <div>
          <h2 className="text-2xl mb-4">Review</h2>
          <p>Recipient: {phone}</p>
          <p>Amount: ${amount} USD</p>
          <p>Equivalent: ₵{ghs.toFixed(2)} GHS</p>
          <p>Fee: $3</p>
          <p>Total: ${(parseFloat(amount) + 3).toFixed(2)}</p>
          <button onClick={handleNext} className="bg-purple-600 p-2 rounded">Pay</button>
        </div>
      )}
      {step === 3 && (
        <div>
          <h2 className="text-2xl mb-4">Enter Card Details</h2>
          <div className="bg-white p-4 rounded mb-4">
            <CardElement options={{ style: { base: { fontSize: '16px', color: '#000' } } }} />
          </div>
          <button onClick={handleNext} disabled={loading} className="bg-purple-600 p-2 rounded">
            {loading ? 'Processing...' : 'Confirm'}
          </button>
        </div>
      )}
      {step === 4 && (
        <div>
          <h2 className="text-2xl mb-4">Success!</h2>
          <p>Transfer {status === 'completed' ? 'instantly received' : 'pending, SMS sent'}</p>
          <button onClick={() => navigate('/dashboard')} className="bg-purple-600 p-2 rounded">Back to Dashboard</button>
        </div>
      )}
    </div>
  );
};

export default SendMoney;