import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { CheckCircle, ArrowLeft, Smartphone } from 'lucide-react';
import LocalBottomNav from '../../components/local/LocalBottomNav';
import NetworkSelector from '../../components/airtime/NetworkSelector';
import AmountButtons from '../../components/airtime/AmountButtons';

const BuyAirtime = () => {
  const [currentStep, setCurrentStep] = useState<'network' | 'amount' | 'confirm' | 'success'>('network');
  const [selectedNetwork, setSelectedNetwork] = useState<'mtn' | 'vodafone' | 'airteltigo' | 'telecel' | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [walletBalance, setWalletBalance] = useState(0);
  const [, navigate] = useLocation();

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/local/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setWalletBalance(data.walletBalance);

        // Auto-fill user's phone number
        const userData = localStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          if (user.phone) {
            // Convert +233XXXXXXXXX to 0XXXXXXXXX for display
            const displayPhone = user.phone.replace('+233', '0');
            setPhoneNumber(displayPhone);
          }
        }
      }
    } catch (error) {
      console.error('Load user data error:', error);
    }
  };

  const quickAmounts = [5, 10, 20, 50, 100];

  const handleNetworkSelect = (network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel') => {
    setSelectedNetwork(network);
    setCurrentStep('amount');
  };

  const handleAmountSelect = (selectedAmount: number) => {
    if (selectedAmount === -1) {
      // Show custom input, don't proceed to confirm yet
      setAmount(0);
    } else {
      setAmount(selectedAmount);
      if (selectedAmount > 0) {
        setCurrentStep('confirm');
      }
    }
  };

  const handleConfirmPurchase = async () => {
    if (!selectedNetwork || !phoneNumber || !amount) return;

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      // Format phone number to +233XXXXXXXXX
      let formattedPhone = phoneNumber;
      if (phoneNumber.startsWith('0') && phoneNumber.length === 10) {
        formattedPhone = '+233' + phoneNumber.substring(1);
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/local/buy-airtime`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          phone: formattedPhone,
          amount,
          network: selectedNetwork,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setWalletBalance(data.newBalance);
        setCurrentStep('success');
      } else {
        setError(data.error || 'Failed to purchase airtime');
      }
    } catch (error) {
      console.error('Buy airtime error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const networkNames = {
    mtn: 'MTN',
    vodafone: 'Vodafone',
    airteltigo: 'AirtelTigo',
    telecel: 'Telecel',
  };

  return (
    <div className="min-h-screen bg-green-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-2 bg-green-700 rounded-full hover:bg-green-600"
          >
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold">Buy Airtime</h1>
          <div></div> {/* Spacer */}
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center space-x-4">
          {(['network', 'amount', 'confirm', 'success'] as const).map((step, index) => (
            <div key={step} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                currentStep === step
                  ? 'bg-white text-green-600'
                  : index < (['network', 'amount', 'confirm', 'success'] as const).indexOf(currentStep)
                  ? 'bg-green-400 text-white'
                  : 'bg-green-800 text-white'
              }`}>
                {index + 1}
              </div>
              {index < 3 && (
                <div className={`w-8 h-0.5 mx-2 ${
                  index < (['network', 'amount', 'confirm', 'success'] as const).indexOf(currentStep)
                    ? 'bg-green-400'
                    : 'bg-green-800'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-8">
        {currentStep === 'network' && (
          <NetworkStep onNetworkSelect={handleNetworkSelect} />
        )}

        {currentStep === 'amount' && selectedNetwork && (
          <AmountStep
            selectedNetwork={selectedNetwork}
            phoneNumber={phoneNumber}
            onPhoneChange={setPhoneNumber}
            amount={amount}
            onAmountSelect={handleAmountSelect}
            walletBalance={walletBalance}
            onBack={() => setCurrentStep('network')}
            quickAmounts={quickAmounts}
          />
        )}

        {currentStep === 'confirm' && selectedNetwork && (
          <ConfirmStep
            selectedNetwork={selectedNetwork}
            phoneNumber={phoneNumber}
            amount={amount}
            onConfirm={handleConfirmPurchase}
            loading={loading}
            error={error}
            onBack={() => setCurrentStep('amount')}
          />
        )}

        {currentStep === 'success' && selectedNetwork && (
          <SuccessStep
            selectedNetwork={selectedNetwork}
            phoneNumber={phoneNumber}
            amount={amount}
            newBalance={walletBalance}
            onBuyMore={() => {
              setCurrentStep('network');
              setSelectedNetwork(null);
              setAmount(0);
              setError('');
            }}
            onGoHome={() => navigate('/dashboard')}
          />
        )}
      </div>

      <LocalBottomNav activeTab="home" />
    </div>
  );
};

const NetworkStep = ({ onNetworkSelect }: { onNetworkSelect: (network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel') => void }) => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-gray-800 mb-4">Choose Network</h2>
        <p className="text-xl text-gray-600">Select your mobile network</p>
      </div>

      <NetworkSelector onNetworkSelect={onNetworkSelect} />
    </div>
  );
};

const AmountStep = ({
  selectedNetwork,
  phoneNumber,
  onPhoneChange,
  amount,
  onAmountSelect,
  walletBalance,
  onBack,
  quickAmounts,
}: {
  selectedNetwork: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
  phoneNumber: string;
  onPhoneChange: (phone: string) => void;
  amount: number;
  onAmountSelect: (amount: number) => void;
  walletBalance: number;
  onBack: () => void;
  quickAmounts: number[];
}) => {
  const networkNames = {
    mtn: 'MTN',
    vodafone: 'Vodafone',
    airteltigo: 'AirtelTigo',
    telecel: 'Telecel',
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">
          {networkNames[selectedNetwork]} Airtime
        </h2>
        <p className="text-lg text-gray-600">Enter phone number and amount</p>
      </div>

      {/* Phone Number */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <label className="block text-lg font-medium text-gray-700 mb-3">
          Phone Number
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
            <span className="text-gray-500 text-xl">🇬🇭 +233</span>
          </div>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => onPhoneChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="w-full pl-28 pr-6 py-4 text-2xl border-2 border-gray-300 rounded-xl focus:outline-none focus:border-green-500"
            placeholder="0241234567"
            maxLength={10}
          />
        </div>
      </div>

      {/* Quick Amounts */}
      <AmountButtons
        amounts={quickAmounts}
        selectedAmount={amount}
        onAmountSelect={onAmountSelect}
      />

      {/* Custom Amount Input */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <label className="block text-lg font-medium text-gray-700 mb-3">
          Custom Amount
        </label>
        <input
          type="number"
          value={amount || ''}
          onChange={(e) => onAmountSelect(parseFloat(e.target.value) || 0)}
          className="w-full text-center text-3xl font-bold border-none outline-none"
          placeholder="Enter amount"
          min="1"
          max="500"
        />
        <div className="text-center text-lg text-gray-600 mt-2">GHS (₵1 - ₵500)</div>
      </div>

      {/* Balance Display */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-xl text-gray-700">Your Balance</span>
          <span className="text-2xl font-bold text-green-600">₵{walletBalance.toFixed(2)}</span>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex space-x-4">
        <button
          onClick={onBack}
          className="flex-1 bg-gray-300 text-gray-700 py-6 rounded-xl text-2xl font-bold hover:bg-gray-400"
        >
          Back
        </button>
        <button
          onClick={() => amount > 0 && onAmountSelect(amount)}
          disabled={!phoneNumber || phoneNumber.length !== 10 || amount < 1 || amount > 500 || amount > walletBalance}
          className="flex-1 bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </div>
  );
};

const ConfirmStep = ({
  selectedNetwork,
  phoneNumber,
  amount,
  onConfirm,
  loading,
  error,
  onBack,
}: {
  selectedNetwork: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
  phoneNumber: string;
  amount: number;
  onConfirm: () => void;
  loading: boolean;
  error: string;
  onBack: () => void;
}) => {
  const networkNames = {
    mtn: 'MTN',
    vodafone: 'Vodafone',
    airteltigo: 'AirtelTigo',
    telecel: 'Telecel',
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Confirm Purchase</h2>
        <p className="text-xl text-gray-600">Please check details</p>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Network:</span>
            <span className="text-xl font-bold text-gray-800">{networkNames[selectedNetwork]}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Phone:</span>
            <span className="text-xl font-bold text-gray-800">{phoneNumber}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Amount:</span>
            <span className="text-3xl font-bold text-green-600">₵{amount.toFixed(2)}</span>
          </div>

          <div className="border-t pt-4">
            <div className="text-center">
              <div className="text-lg text-gray-600 mb-2">Buy ₵{amount.toFixed(2)} {networkNames[selectedNetwork]} Airtime</div>
              <div className="text-lg text-gray-600">For {phoneNumber}</div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-lg">
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex space-x-4">
        <button
          onClick={onBack}
          className="flex-1 bg-gray-300 text-gray-700 py-6 rounded-xl text-2xl font-bold hover:bg-gray-400"
        >
          Back
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="flex-1 bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Purchasing...' : 'Buy Airtime'}
        </button>
      </div>
    </div>
  );
};

const SuccessStep = ({
  selectedNetwork,
  phoneNumber,
  amount,
  newBalance,
  onBuyMore,
  onGoHome,
}: {
  selectedNetwork: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
  phoneNumber: string;
  amount: number;
  newBalance: number;
  onBuyMore: () => void;
  onGoHome: () => void;
}) => {
  const networkNames = {
    mtn: 'MTN',
    vodafone: 'Vodafone',
    airteltigo: 'AirtelTigo',
    telecel: 'Telecel',
  };

  return (
    <div className="text-center space-y-8">
      {/* Success Icon */}
      <div className="flex justify-center">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle size={48} className="text-green-600" />
        </div>
      </div>

      <div>
        <h2 className="text-4xl font-bold text-gray-800 mb-4">
          ✓ Airtime Sent!
        </h2>
        <p className="text-2xl text-gray-600 mb-2">
          ₵{amount.toFixed(2)} {networkNames[selectedNetwork]} airtime
        </p>
        <p className="text-xl text-gray-600">
          Sent to {phoneNumber}
        </p>
      </div>

      {/* New Balance */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="text-xl text-gray-700 mb-2">Your new balance</div>
        <div className="text-4xl font-bold text-green-600">
          ₵{newBalance.toFixed(2)}
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-4">
        <button
          onClick={onBuyMore}
          className="w-full bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 flex items-center justify-center space-x-2"
        >
          <Smartphone size={28} />
          <span>Buy More Airtime</span>
        </button>

        <button
          onClick={onGoHome}
          className="w-full bg-gray-300 text-gray-700 py-4 rounded-xl text-xl font-bold hover:bg-gray-400"
        >
          Go Home
        </button>
      </div>
    </div>
  );
};

export default BuyAirtime;