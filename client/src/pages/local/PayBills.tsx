import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { CheckCircle, ArrowLeft, Receipt } from 'lucide-react';
import LocalBottomNav from '../../components/local/LocalBottomNav';
import BillTypeSelector from '../../components/bills/BillTypeSelector';

const PayBills = () => {
  const [currentStep, setCurrentStep] = useState<'type' | 'details' | 'confirm' | 'success'>('type');
  const [selectedBillType, setSelectedBillType] = useState<'electricity' | 'water' | 'internet' | 'tv' | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [accountName, setAccountName] = useState('');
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
      }
    } catch (error) {
      console.error('Load user data error:', error);
    }
  };

  const billTypeOptions = {
    electricity: { name: 'Electricity', providers: ['ecg'], emoji: '💡' },
    water: { name: 'Water', providers: ['ghana_water'], emoji: '💧' },
    internet: { name: 'Internet', providers: ['surfline', 'busy_internet'], emoji: '🌐' },
    tv: { name: 'TV', providers: ['dstv'], emoji: '📺' },
  };

  const providerNames = {
    ecg: 'ECG',
    ghana_water: 'Ghana Water',
    surfline: 'Surfline',
    busy_internet: 'Busy Internet',
    dstv: 'DSTV',
  };

  const handleBillTypeSelect = (billType: 'electricity' | 'water' | 'internet' | 'tv') => {
    setSelectedBillType(billType);
    // Auto-select the first provider for this bill type
    setSelectedProvider(billTypeOptions[billType].providers[0]);
    setCurrentStep('details');
  };

  const handleProviderSelect = (provider: string) => {
    setSelectedProvider(provider);
  };

  const handleAccountValidation = async () => {
    if (!accountNumber.trim()) return;

    setLoading(true);
    setError('');

    try {
      // In production, this would call an API to validate the account
      // For demo, we'll simulate validation
      const mockAccountNames: { [key: string]: string } = {
        '12345678': 'John Agyeman',
        '87654321': 'Mary Osei',
        '11111111': 'Kwame Boateng',
        '22222222': 'Abena Mensah',
      };

      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call

      const foundName = mockAccountNames[accountNumber] || `Account Holder (${accountNumber})`;
      setAccountName(foundName);
    } catch (error) {
      setError('Failed to validate account number');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!selectedBillType || !selectedProvider || !accountNumber || !amount) return;

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/local/pay-bill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          billType: selectedBillType,
          provider: selectedProvider,
          accountNumber,
          amount,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setWalletBalance(data.transaction.newBalance);
        setCurrentStep('success');
      } else {
        setError(data.error || 'Failed to pay bill');
      }
    } catch (error) {
      console.error('Pay bill error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white px-6 pt-12 pb-8">
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate('/local/dashboard')}
            className="p-4 bg-green-800/50 rounded-full mr-4"
          >
            <ArrowLeft size={32} />
          </button>
          <h1 className="text-3xl font-bold">Pay Bills</h1>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 pb-24">
        {currentStep === 'type' && (
          <BillTypeStep onBillTypeSelect={handleBillTypeSelect} />
        )}

        {currentStep === 'details' && selectedBillType && (
          <DetailsStep
            selectedBillType={selectedBillType}
            selectedProvider={selectedProvider}
            onProviderChange={handleProviderSelect}
            accountNumber={accountNumber}
            onAccountNumberChange={setAccountNumber}
            amount={amount}
            onAmountChange={setAmount}
            accountName={accountName}
            onValidateAccount={handleAccountValidation}
            loading={loading}
            walletBalance={walletBalance}
            error={error}
            onBack={() => setCurrentStep('type')}
            onConfirm={() => setCurrentStep('confirm')}
          />
        )}

        {currentStep === 'confirm' && selectedBillType && (
          <ConfirmStep
            selectedBillType={selectedBillType}
            selectedProvider={selectedProvider}
            accountNumber={accountNumber}
            accountName={accountName}
            amount={amount}
            onConfirm={handleConfirmPayment}
            loading={loading}
            error={error}
            onBack={() => setCurrentStep('details')}
          />
        )}

        {currentStep === 'success' && selectedBillType && (
          <SuccessStep
            selectedBillType={selectedBillType}
            selectedProvider={selectedProvider}
            accountNumber={accountNumber}
            accountName={accountName}
            amount={amount}
            newBalance={walletBalance - amount}
            onPayAnother={() => {
              setCurrentStep('type');
              setSelectedBillType(null);
              setSelectedProvider('');
              setAccountNumber('');
              setAmount(0);
              setAccountName('');
              setError('');
            }}
            onGoHome={() => navigate('/local/dashboard')}
          />
        )}
      </div>

      <LocalBottomNav activeTab="home" />
    </div>
  );
};

const BillTypeStep = ({ onBillTypeSelect }: { onBillTypeSelect: (billType: 'electricity' | 'water' | 'internet' | 'tv') => void }) => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-gray-800 mb-4">Choose Bill Type</h2>
        <p className="text-xl text-gray-600">Select what bill you want to pay</p>
      </div>

      <BillTypeSelector onBillTypeSelect={onBillTypeSelect} />
    </div>
  );
};

const DetailsStep = ({
  selectedBillType,
  selectedProvider,
  accountNumber,
  amount,
  accountName,
  walletBalance,
  loading,
  error,
  onProviderChange,
  onAccountNumberChange,
  onAmountChange,
  onValidateAccount,
  onConfirm,
  onBack,
}: {
  selectedBillType: 'electricity' | 'water' | 'internet' | 'tv';
  selectedProvider: string;
  accountNumber: string;
  amount: number;
  accountName: string;
  walletBalance: number;
  loading: boolean;
  error: string;
  onProviderChange: (provider: string) => void;
  onAccountNumberChange: (account: string) => void;
  onAmountChange: (amount: number) => void;
  onValidateAccount: () => void;
  onConfirm: () => void;
  onBack: () => void;
}) => {
  const billTypeOptions = {
    electricity: { name: 'Electricity', providers: ['ecg'], emoji: '💡' },
    water: { name: 'Water', providers: ['ghana_water'], emoji: '💧' },
    internet: { name: 'Internet', providers: ['surfline', 'busy_internet'], emoji: '🌐' },
    tv: { name: 'TV', providers: ['dstv'], emoji: '📺' },
  };

  const providerNames = {
    ecg: 'ECG',
    ghana_water: 'Ghana Water',
    surfline: 'Surfline',
    busy_internet: 'Busy Internet',
    dstv: 'DSTV',
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">
          {billTypeOptions[selectedBillType].name} Bill
        </h2>
        <p className="text-lg text-gray-600">Enter account details and amount</p>
      </div>

      {/* Provider Selection */}
      {billTypeOptions[selectedBillType].providers.length > 1 && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <label className="block text-lg font-medium text-gray-700 mb-3">
            Select Provider
          </label>
          <div className="grid grid-cols-2 gap-3">
            {billTypeOptions[selectedBillType].providers.map((provider) => (
              <button
                key={provider}
                onClick={() => onProviderChange(provider)}
                className={`p-4 rounded-lg border-2 transition-all ${
                  selectedProvider === provider
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 bg-gray-50 text-gray-700 hover:border-gray-400'
                }`}
              >
                <div className="font-medium">{providerNames[provider as keyof typeof providerNames]}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Account Number */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <label className="block text-lg font-medium text-gray-700 mb-3">
          Account/Meter Number
        </label>
        <div className="flex space-x-3">
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => onAccountNumberChange(e.target.value.replace(/\D/g, '').slice(0, 12))}
            className="flex-1 px-4 py-3 text-2xl border-2 border-gray-300 rounded-lg focus:outline-none focus:border-green-500"
            placeholder="12345678"
          />
          <button
            onClick={onValidateAccount}
            disabled={!accountNumber || loading}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Validating...' : 'Validate'}
          </button>
        </div>

        {accountName && (
          <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-lg text-green-800">✓ Account validated</div>
            <div className="text-sm text-green-600">{accountName}</div>
          </div>
        )}
      </div>

      {/* Amount Input */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <label className="block text-lg font-medium text-gray-700 mb-3">
          Amount to Pay
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-2xl text-gray-500">₵</span>
          <input
            type="number"
            value={amount || ''}
            onChange={(e) => onAmountChange(parseFloat(e.target.value) || 0)}
            className="w-full pl-12 pr-6 py-4 text-3xl border-none outline-none"
            placeholder="0.00"
            min="1"
            max="5000"
          />
        </div>
        <div className="text-center text-lg text-gray-600 mt-2">GHS (₵1 - ₵5000)</div>
      </div>

      {/* Balance Display */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-xl text-gray-700">Your Balance</span>
          <span className="text-2xl font-bold text-green-600">₵{walletBalance.toFixed(2)}</span>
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
          disabled={!accountName || amount < 1 || amount > 5000 || amount > walletBalance}
          className="flex-1 bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </div>
  );
};

const ConfirmStep = ({
  selectedBillType,
  selectedProvider,
  accountNumber,
  accountName,
  amount,
  onConfirm,
  loading,
  error,
  onBack,
}: {
  selectedBillType: 'electricity' | 'water' | 'internet' | 'tv';
  selectedProvider: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  onConfirm: () => void;
  loading: boolean;
  error: string;
  onBack: () => void;
}) => {
  const billTypeOptions = {
    electricity: 'Electricity',
    water: 'Water',
    internet: 'Internet',
    tv: 'TV',
  };

  const providerNames = {
    ecg: 'ECG',
    ghana_water: 'Ghana Water',
    surfline: 'Surfline',
    busy_internet: 'Busy Internet',
    dstv: 'DSTV',
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Confirm Payment</h2>
        <p className="text-xl text-gray-600">Please check details</p>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Bill Type:</span>
            <span className="text-xl font-bold text-gray-800">{billTypeOptions[selectedBillType]}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Provider:</span>
            <span className="text-xl font-bold text-gray-800">{providerNames[selectedProvider as keyof typeof providerNames]}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Account:</span>
            <span className="text-xl font-bold text-gray-800">{accountNumber}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Account Name:</span>
            <span className="text-lg font-bold text-gray-800">{accountName}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Amount:</span>
            <span className="text-3xl font-bold text-green-600">₵{amount.toFixed(2)}</span>
          </div>

          <div className="border-t pt-4">
            <div className="text-center">
              <div className="text-lg text-gray-600 mb-2">Pay ₵{amount.toFixed(2)} {providerNames[selectedProvider as keyof typeof providerNames]} bill</div>
              <div className="text-lg text-gray-600">Account: {accountNumber}</div>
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
          {loading ? 'Paying Bill...' : 'Pay Bill'}
        </button>
      </div>
    </div>
  );
};

const SuccessStep = ({
  selectedBillType,
  selectedProvider,
  accountNumber,
  accountName,
  amount,
  newBalance,
  onPayAnother,
  onGoHome,
}: {
  selectedBillType: 'electricity' | 'water' | 'internet' | 'tv';
  selectedProvider: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  newBalance: number;
  onPayAnother: () => void;
  onGoHome: () => void;
}) => {
  const billTypeOptions = {
    electricity: 'Electricity',
    water: 'Water',
    internet: 'Internet',
    tv: 'TV',
  };

  const providerNames = {
    ecg: 'ECG',
    ghana_water: 'Ghana Water',
    surfline: 'Surfline',
    busy_internet: 'Busy Internet',
    dstv: 'DSTV',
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
          ✓ Bill Paid!
        </h2>
        <p className="text-2xl text-gray-600 mb-2">
          ₵{amount.toFixed(2)} {providerNames[selectedProvider as keyof typeof providerNames]} bill
        </p>
        <p className="text-xl text-gray-600">
          Account: {accountNumber}
        </p>
        <p className="text-lg text-gray-500">
          {accountName}
        </p>
      </div>

      {/* Receipt Info */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-center mb-3">
          <Receipt size={24} className="text-gray-600 mr-2" />
          <span className="text-lg font-medium text-gray-700">Receipt Number</span>
        </div>
        <div className="text-2xl font-mono text-gray-800">BILL_001234567890</div>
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
          onClick={onPayAnother}
          className="w-full bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 flex items-center justify-center space-x-2"
        >
          <Receipt size={28} />
          <span>Pay Another Bill</span>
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

export default PayBills;