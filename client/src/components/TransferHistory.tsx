import React from 'react';

export default function TransferHistory() {
  // Mock data - replace with actual API call
  const transactions = [
    {
      id: 1,
      type: 'Sent',
      amount: '$100.00',
      recipient: 'John Doe',
      date: '2024-01-15',
      status: 'Completed'
    },
    {
      id: 2,
      type: 'Received',
      amount: '$50.00',
      recipient: 'Jane Smith',
      date: '2024-01-14',
      status: 'Completed'
    },
  ];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Transfer History</h1>

      <div className="bg-white rounded-lg shadow-md">
        {transactions.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {transactions.map((transaction) => (
              <div key={transaction.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900">
                      {transaction.type} to {transaction.recipient}
                    </p>
                    <p className="text-sm text-gray-600">{transaction.date}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${
                      transaction.type === 'Received' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'Received' ? '+' : '-'}{transaction.amount}
                    </p>
                    <p className="text-sm text-gray-600">{transaction.status}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <p>No transactions yet</p>
          </div>
        )}
      </div>
    </div>
  );
}