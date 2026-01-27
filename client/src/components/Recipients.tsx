import React from 'react';

export default function Recipients() {
  // Mock data - replace with actual API call
  const recipients = [
    {
      id: 1,
      name: 'John Doe',
      phone: '+1234567890',
      email: 'john@example.com',
      lastTransfer: '2024-01-15'
    },
    {
      id: 2,
      name: 'Jane Smith',
      phone: '+0987654321',
      email: 'jane@example.com',
      lastTransfer: '2024-01-14'
    },
  ];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Recipients</h1>

      <div className="space-y-4">
        {recipients.length > 0 ? (
          recipients.map((recipient) => (
            <div key={recipient.id} className="bg-white rounded-lg p-4 shadow-md hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">{recipient.name}</h3>
                  <p className="text-gray-600">{recipient.phone}</p>
                  <p className="text-gray-600">{recipient.email}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    Last transfer: {recipient.lastTransfer}
                  </p>
                </div>
                <div className="space-x-2">
                  <button className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                    Send Money
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-lg p-8 text-center text-gray-500 shadow-md">
            <p>No recipients added yet</p>
            <button className="mt-4 bg-purple-600 text-white px-6 py-2 rounded hover:bg-purple-700">
              Add Recipient
            </button>
          </div>
        )}
      </div>
    </div>
  );
}