import React, { useState } from 'react';

export default function PayBill() {
  const [selectedBill, setSelectedBill] = useState('');
  const [amount, setAmount] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const billTypes = [
    'Electricity',
    'Water',
    'Internet',
    'Cable TV',
    'Phone',
    'Insurance'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // TODO: Implement bill payment logic
      console.log('Paying bill:', { selectedBill, amount, accountNumber });
    } catch (error) {
      console.error('Bill payment failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6 text-center">Pay Bills</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="billType" className="block text-sm font-medium text-gray-700 mb-2">
            Bill Type
          </label>
          <select
            id="billType"
            value={selectedBill}
            onChange={(e) => setSelectedBill(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            required
          >
            <option value="">Select a bill type</option>
            {billTypes.map((bill) => (
              <option key={bill} value={bill}>
                {bill}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="accountNumber" className="block text-sm font-medium text-gray-700 mb-2">
            Account Number
          </label>
          <input
            type="text"
            id="accountNumber"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Enter account number"
            required
          />
        </div>

        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
            Amount
          </label>
          <input
            type="number"
            id="amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="0.00"
            min="0"
            step="0.01"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
        >
          {isLoading ? 'Processing...' : 'Pay Bill'}
        </button>
      </form>
    </div>
  );
}