import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { formatCurrency } from '../../lib/exchangeRate';
import { displayGhanaPhone } from '../../lib/phone';

const Success = () => {
  const [, navigate] = useLocation();
  const [transactionData, setTransactionData] = useState<any>(null);
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const transactionId = searchParams.get('id');
    const status = searchParams.get('status');

    if (transactionId && status) {
      setTransactionData({ transactionId, status });
    }

    // Hide confetti after 3 seconds
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const isCompleted = transactionData?.status === 'completed';

  return (
    <div className="min-h-screen bg-purple-900 text-white p-4 flex items-center justify-center relative overflow-hidden">
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 50 }).map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-bounce"
              style={{
                left: `${Math.random() * 100}%`,
                top: `-10px`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="bg-white rounded-lg p-8 max-w-md w-full text-center relative z-10">
        {/* Success Icon */}
        <div className="mb-6">
          <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center ${
            isCompleted ? 'bg-green-100' : 'bg-orange-100'
          }`}>
            {isCompleted ? (
              <svg className="w-10 h-10 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-10 h-10 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        </div>

        {/* Success Message */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {isCompleted ? 'Money Sent!' : 'Transfer Pending'}
        </h1>

        <p className="text-gray-600 mb-6">
          {isCompleted
            ? 'Your money has been sent successfully!'
            : 'Your transfer has been created. The recipient will receive an SMS to claim the funds.'
          }
        </p>

        {/* Transaction Details */}
        {transactionData && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <div className="text-sm text-gray-500 mb-1">Transaction ID</div>
            <div className="font-mono text-sm text-gray-900 mb-3">
              {transactionData.transactionId}
            </div>

            <div className="text-sm text-gray-500 mb-1">Status</div>
            <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              isCompleted
                ? 'bg-green-100 text-green-800'
                : 'bg-orange-100 text-orange-800'
            }`}>
              {isCompleted ? 'Completed' : 'Pending'}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={() => navigate('/diaspora/send')}
            className="w-full bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
          >
            Send Again
          </button>

          <button
            onClick={() => navigate('/dashboard')}
            className="w-full bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Go to Dashboard
          </button>
        </div>

        {/* Additional Info */}
        {!isCompleted && (
          <div className="mt-6 p-4 bg-orange-50 rounded-lg">
            <div className="flex items-start">
              <svg className="w-5 h-5 text-orange-600 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="text-sm text-orange-800">
                <div className="font-medium mb-1">What happens next?</div>
                <div>The recipient will receive an SMS with instructions to download HastraPay and claim their funds. Funds will be held for 72 hours.</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Success;