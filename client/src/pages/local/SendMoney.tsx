import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { CheckCircle, ArrowLeft, Eye, EyeOff, Phone, DollarSign, User, X } from 'lucide-react';
import LocalBottomNav from '../../components/local/LocalBottomNav';

interface RecipientData {
  exists: boolean;
  userName: string | null;
  formattedPhone: string;
}

const SendMoney = () => {
  const [currentStep, setCurrentStep] = useState<'recipient' | 'amount' | 'confirm' | 'success'>('recipient');
  const [recipientData, setRecipientData] = useState<RecipientData | null>(null);
  const [amount, setAmount] = useState<number>(0);
  const [recipientPhone, setRecipientPhone] = useState('');
  const [transferType, setTransferType] = useState<'wallet' | 'momo'>('wallet');
  const [network, setNetwork] = useState<'mtn' | 'vodafone' | 'airteltigo' | 'telecel'>('mtn');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showBalance, setShowBalance] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(500);
  const [remainingLimit, setRemainingLimit] = useState(500);
  const [, navigate] = useLocation();

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/local/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setWalletBalance(data.walletBalance);
        setDailyLimit(500); // Basic KYC limit - in production would check actual KYC status
        setRemainingLimit(500); // Simplified - would calculate actual remaining
      }
    } catch (error) {
      console.error('Load user data error:', error);
    }
  };

  const checkRecipient = async (phone: string) => {
    if (!phone || phone.length < 10) return;

    setLoading(true);
    setError('');

    try {
      // For wallet transfers, check if recipient exists in our system
      if (transferType === 'wallet') {
        const token = localStorage.getItem('token');
        const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/local/check-recipient`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ phone }),
        });

        const data = await response.json();

        if (response.ok && data.exists) {
          setRecipientData({
            exists: true,
            userName: data.userName,
            formattedPhone: phone,
          });
          setCurrentStep('amount');
        } else {
          setRecipientData({
            exists: false,
            userName: null,
            formattedPhone: phone,
          });
          setError('Phone number not registered');
        }
      } else {
        // For MoMo transfers, just validate phone format
        const phoneRegex = /^\+233\d{9}$/;
        let formattedPhone = phone;
        if (phone.startsWith('0') && phone.length === 10) {
          formattedPhone = '+233' + phone.substring(1);
        }

        if (phoneRegex.test(formattedPhone)) {
          setRecipientData({
            exists: true, // MoMo numbers are always "valid" for sending
            userName: 'MoMo Recipient',
            formattedPhone,
          });
          setCurrentStep('amount');
        } else {
          setError('Invalid phone format. Use 0244123456 or +233244123456');
        }
      }
    } catch (error) {
      console.error('Check recipient error:', error);
      setError('Failed to check recipient');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMoney = async () => {
    if (!recipientData || amount <= 0) return;

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');

      if (transferType === 'wallet') {
        const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/local/send-money`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            recipientPhone: recipientData.formattedPhone,
            amount,
            type: 'wallet',
          }),
        });

        const data = await response.json();

        if (response.ok) {
          setWalletBalance(data.newBalance);
          setCurrentStep('success');
        } else {
          setError(data.error || 'Failed to send money');
        }
      } else {
        // MoMo transfer
        const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/local/send-to-momo`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            recipientPhone: recipientData.formattedPhone,
            amount,
            network,
          }),
        });

        const data = await response.json();

        if (response.ok) {
          setWalletBalance(data.newBalance);
          setCurrentStep('success');
        } else {
          setError(data.error || 'Failed to send money to MoMo');
        }
      }
    } catch (error) {
      console.error('Send money error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [10, 20, 50, 100, 200];

  // Step 1: Select Recipient
  if (currentStep === 'recipient') {
    return (
      <div className="min-h-screen bg-green-50">
        <div className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white px-6 pt-12 pb-8">
          <div className="flex items-center mb-6">
            <button
              onClick={() => navigate('/local/dashboard')}
              className="p-3 bg-green-800/50 rounded-full mr-4"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-2xl font-bold">Send Money</h1>
          </div>
        </div>

        <div className="px-6 pb-24">
          <div className="bg-white rounded-2xl p-8 shadow-lg">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Send Money</h2>

            <div className="space-y-6">
              {/* Transfer Type Selection */}
              <div>
                <label className="block text-lg font-medium text-gray-700 mb-3">
                  How would you like to send?
                </label>
                <div className="space-y-3">
                  <label className="flex items-center p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-green-300">
                    <input
                      type="radio"
                      name="transferType"
                      value="wallet"
                      checked={transferType === 'wallet'}
                      onChange={(e) => setTransferType(e.target.value as 'wallet')}
                      className="mr-3 w-5 h-5 text-green-600"
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-gray-800">HastraPay Wallet</div>
                      <div className="text-sm text-gray-600">Send to another HastraPay user</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-600">FREE</div>
                      <div className="text-xs text-gray-500">Instant</div>
                    </div>
                  </label>

                  <label className="flex items-center p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-green-300">
                    <input
                      type="radio"
                      name="transferType"
                      value="momo"
                      checked={transferType === 'momo'}
                      onChange={(e) => setTransferType(e.target.value as 'momo')}
                      className="mr-3 w-5 h-5 text-green-600"
                    />
                    <div className="flex-1">
                      <div className="font-semibold text-gray-800">Mobile Money</div>
                      <div className="text-sm text-gray-600">Send to any MoMo number</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-orange-600">₵{amount < 500 ? '2' : '5'}</div>
                      <div className="text-xs text-gray-500">Fee</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Phone Number Input */}
              <div>
                <label className="block text-lg font-medium text-gray-700 mb-3">
                  Recipient's Phone Number
                </label>
                <input
                  type="tel"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="0244123456"
                  className="w-full text-xl p-4 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none"
                />
              </div>

              {/* Network Selection for MoMo */}
              {transferType === 'momo' && (
                <div>
                  <label className="block text-lg font-medium text-gray-700 mb-3">
                    Select Network
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: 'mtn', name: 'MTN', color: 'bg-yellow-400' },
                      { id: 'vodafone', name: 'Vodafone', color: 'bg-red-500' },
                      { id: 'airteltigo', name: 'AirtelTigo', color: 'bg-blue-500' },
                      { id: 'telecel', name: 'Telecel', color: 'bg-green-500' },
                    ].map((net) => (
                      <button
                        key={net.id}
                        onClick={() => setNetwork(net.id as any)}
                        className={`p-4 rounded-xl border-2 flex items-center justify-center ${
                          network === net.id
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-full ${net.color} mr-3`}></div>
                        <span className="font-semibold text-gray-800">{net.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <div className="flex items-center">
                    <X className="text-red-600 mr-3" size={24} />
                    <span className="text-red-800 text-lg">{error}</span>
                  </div>
                </div>
              )}

              <button
                onClick={() => checkRecipient(recipientPhone)}
                disabled={loading || !recipientPhone}
                className="w-full bg-green-600 text-white py-5 px-8 rounded-xl text-xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                {loading ? 'Checking...' : 'Continue'}
              </button>
            </div>
          </div>
        </div>

        <LocalBottomNav activeTab="send" />
      </div>
    );
  }

  // Step 2: Enter Amount
  if (currentStep === 'amount') {
    return (
      <div className="min-h-screen bg-green-50">
        <div className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white px-6 pt-12 pb-8">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentStep('recipient')}
              className="p-3 bg-green-800/50 rounded-full"
            >
              <ArrowLeft size={24} />
            </button>
            <div className="text-center flex-1">
              <div className="text-lg">Sending to</div>
              <div className="text-xl font-bold">{recipientData?.userName}</div>
              <div className="text-sm opacity-90">{recipientData?.formattedPhone}</div>
            </div>
            <div className="w-12"></div>
          </div>
        </div>

        <div className="px-6 pb-24">
          <div className="bg-white rounded-2xl p-8 shadow-lg space-y-6">
            <div>
              <label className="block text-lg font-medium text-gray-700 mb-3">
                How much to send?
              </label>
              <input
                type="number"
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                placeholder="0.00"
                className="w-full text-3xl p-4 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none text-center font-bold"
                min="0"
                step="0.01"
              />
            </div>

            {/* Quick Amounts */}
            <div>
              <div className="text-lg font-medium text-gray-700 mb-3">Quick Amounts</div>
              <div className="grid grid-cols-3 gap-3">
                {quickAmounts.map((quickAmount) => (
                  <button
                    key={quickAmount}
                    onClick={() => setAmount(quickAmount)}
                    className="bg-gray-100 hover:bg-green-100 text-gray-800 hover:text-green-800 py-3 px-4 rounded-xl text-lg font-semibold transition-colors"
                  >
                    ₵{quickAmount}
                  </button>
                ))}
              </div>
            </div>

            {/* Balance Display */}
            <div className="bg-green-50 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-lg font-medium text-gray-700">Your Balance</span>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-2 hover:bg-green-100 rounded-full"
                >
                  {showBalance ? <Eye size={20} /> : <EyeOff size={20} />}
                </button>
              </div>
              <div className="text-2xl font-bold text-green-600">
                ₵{showBalance ? walletBalance.toFixed(2) : '••••••'}
              </div>
              {amount > 0 && (
                <div className="text-lg text-gray-600 mt-2">
                  After send: ₵{(
                    walletBalance -
                    amount -
                    (transferType === 'momo' ? (amount < 500 ? 2 : 5) : 0)
                  ).toFixed(2)}
                  {transferType === 'momo' && (
                    <span className="text-orange-600"> (includes ₵{amount < 500 ? '2' : '5'} fee)</span>
                  )}
                </div>
              )}
              <div className="text-sm text-gray-500 mt-1">
                Daily limit: ₵{remainingLimit.toFixed(2)} remaining
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <span className="text-red-800">{error}</span>
              </div>
            )}

              <button
                onClick={() => setCurrentStep('confirm')}
                disabled={
                  amount <= 0 ||
                  amount > walletBalance - (transferType === 'momo' ? (amount < 500 ? 2 : 5) : 0) ||
                  amount > remainingLimit
                }
                className="w-full bg-green-600 text-white py-5 px-8 rounded-xl text-xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                Continue
              </button>
          </div>
        </div>

        <LocalBottomNav activeTab="send" />
      </div>
    );
  }

  // Step 3: Confirm
  if (currentStep === 'confirm') {
    return (
      <div className="min-h-screen bg-green-50">
        <div className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white px-6 pt-12 pb-8">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setCurrentStep('amount')}
              className="p-3 bg-green-800/50 rounded-full"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-2xl font-bold">Confirm Transfer</h1>
            <div className="w-12"></div>
          </div>
        </div>

        <div className="px-6 pb-24">
          <div className="bg-white rounded-2xl p-8 shadow-lg space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="text-green-600" size={32} />
              </div>
              <h2 className="text-xl font-bold text-gray-800">Review Transfer</h2>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-lg text-gray-600">Recipient</span>
                <span className="text-lg font-semibold text-gray-800">{recipientData?.userName}</span>
              </div>

              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-lg text-gray-600">Phone</span>
                <span className="text-lg font-semibold text-gray-800">{recipientData?.formattedPhone}</span>
              </div>

              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-lg text-gray-600">Amount</span>
                <span className="text-2xl font-bold text-green-600">₵{amount.toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-lg text-gray-600">Fee</span>
                <div className="text-right">
                  {transferType === 'wallet' ? (
                    <>
                      <span className="text-2xl font-bold text-green-600">₵0.00</span>
                      <div className="text-sm text-green-600 font-medium">FREE</div>
                    </>
                  ) : (
                    <>
                      <span className="text-2xl font-bold text-orange-600">₵{amount < 500 ? '2' : '5'}.00</span>
                      <div className="text-sm text-gray-600">Transfer fee</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <span className="text-red-800">{error}</span>
              </div>
            )}

            <button
              onClick={handleSendMoney}
              disabled={loading}
              className="w-full bg-green-600 text-white py-6 px-8 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Sending...' : 'Send Money'}
            </button>
          </div>
        </div>

        <LocalBottomNav activeTab="send" />
      </div>
    );
  }

  // Step 4: Success
  if (currentStep === 'success') {
    return (
      <div className="min-h-screen bg-green-50">
        <div className="bg-gradient-to-br from-green-600 via-green-700 to-green-800 text-white px-6 pt-12 pb-8">
          <div className="flex items-center justify-center mb-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="text-green-600" size={40} />
              </div>
              <h1 className="text-2xl font-bold">Money Sent!</h1>
            </div>
          </div>
        </div>

        <div className="px-6 pb-24">
          <div className="bg-white rounded-2xl p-8 shadow-lg text-center space-y-6">
            <div>
              <div className="text-xl text-gray-600 mb-2">
                {transferType === 'wallet' ? 'Successfully sent' : 'MoMo transfer initiated'}
              </div>
              <div className="text-3xl font-bold text-green-600 mb-2">₵{amount.toFixed(2)}</div>
              <div className="text-lg text-gray-800">
                {transferType === 'wallet'
                  ? `to ${recipientData?.userName}`
                  : `to ${recipientData?.formattedPhone} (${network.toUpperCase()})`
                }
              </div>
              {transferType === 'momo' && (
                <div className="text-sm text-gray-600 mt-2 bg-orange-50 p-3 rounded-lg">
                  📱 Recipient can withdraw at any MoMo vendor or ATM
                </div>
              )}
            </div>

            <div className="bg-green-50 rounded-xl p-4">
              <div className="text-lg font-medium text-gray-700 mb-2">New Balance</div>
              <div className="text-2xl font-bold text-green-600">₵{walletBalance.toFixed(2)}</div>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  setCurrentStep('recipient');
                  setRecipientData(null);
                  setAmount(0);
                  setRecipientPhone('');
                  setError('');
                }}
                className="w-full bg-green-600 text-white py-4 px-6 rounded-xl text-lg font-bold hover:bg-green-700 shadow-lg"
              >
                Send Again
              </button>

              <button
                onClick={() => navigate('/local/dashboard')}
                className="w-full bg-white text-green-600 py-4 px-6 rounded-xl text-lg font-bold border-2 border-green-600 hover:bg-green-50"
              >
                Go Home
              </button>
            </div>
          </div>
        </div>

        <LocalBottomNav activeTab="send" />
      </div>
    );
  }

  return null;
};

const RecipientStep = ({
  onSubmit,
  loading,
  error
}: {
  onSubmit: (phone: string) => void;
  loading: boolean;
  error: string;
}) => {
  const [phone, setPhone] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(phone);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Who to send to?</h2>
        <p className="text-xl text-gray-600">Enter their phone number</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
            <span className="text-gray-500 text-xl">🇬🇭 +233</span>
          </div>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="w-full pl-28 pr-6 py-6 text-2xl border-2 border-gray-300 rounded-xl focus:outline-none focus:border-green-500"
            placeholder="0241234567"
            maxLength={10}
          />
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-lg">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || phone.length !== 10}
          className="w-full bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Checking...' : 'Find Person'}
        </button>
      </form>
    </div>
  );
};

const AmountStep = ({
  recipientData,
  amount,
  transferType,
  network,
  onAmountChange,
  onTransferTypeChange,
  onNetworkChange,
  walletBalance,
  dailyLimit,
  showBalance,
  onToggleBalance,
  onContinue,
  onBack,
  quickAmounts,
}: {
  recipientData: RecipientData;
  amount: number;
  transferType: 'wallet' | 'momo';
  network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
  onAmountChange: (amount: number) => void;
  onTransferTypeChange: (type: 'wallet' | 'momo') => void;
  onNetworkChange: (network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel') => void;
  walletBalance: number;
  dailyLimit: number;
  showBalance: boolean;
  onToggleBalance: () => void;
  onContinue: () => void;
  onBack: () => void;
  quickAmounts: number[];
}) => {
  const fee = transferType === 'momo' ? (amount < 500 ? 2 : 5) : 0;
  const totalAmount = amount + fee;
  const remainingBalance = walletBalance - totalAmount;
  const canSend = amount > 0 && totalAmount <= walletBalance && remainingBalance >= 0;

  const networks = [
    { id: 'mtn' as const, name: 'MTN', color: 'bg-yellow-500' },
    { id: 'vodafone' as const, name: 'Vodafone', color: 'bg-red-500' },
    { id: 'airteltigo' as const, name: 'AirtelTigo', color: 'bg-blue-500' },
    { id: 'telecel' as const, name: 'Telecel', color: 'bg-green-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          Send to {recipientData.userName}
        </h2>
        <p className="text-xl text-gray-600">How much to send?</p>
      </div>

      {/* Transfer Type Selection */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="text-xl font-bold text-gray-800 mb-4">How to send?</div>
        <div className="space-y-3">
          <label className="flex items-center space-x-4 cursor-pointer">
            <input
              type="radio"
              name="transferType"
              value="wallet"
              checked={transferType === 'wallet'}
              onChange={(e) => onTransferTypeChange(e.target.value as 'wallet' | 'momo')}
              className="w-6 h-6 text-green-600"
            />
            <div className="flex-1">
              <div className="text-xl font-bold text-gray-800">HastraPay Wallet</div>
              <div className="text-lg text-green-600">FREE - Instant</div>
            </div>
          </label>

          <label className="flex items-center space-x-4 cursor-pointer">
            <input
              type="radio"
              name="transferType"
              value="momo"
              checked={transferType === 'momo'}
              onChange={(e) => onTransferTypeChange(e.target.value as 'wallet' | 'momo')}
              className="w-6 h-6 text-green-600"
            />
            <div className="flex-1">
              <div className="text-xl font-bold text-gray-800">Mobile Money</div>
              <div className="text-lg text-orange-600">₵{fee.toFixed(2)} fee - Withdraw at vendor</div>
            </div>
          </label>
        </div>
      </div>

      {/* Network Selection for MoMo */}
      {transferType === 'momo' && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="text-xl font-bold text-gray-800 mb-4">Select Network</div>
          <div className="grid grid-cols-2 gap-4">
            {networks.map((net) => (
              <button
                key={net.id}
                onClick={() => onNetworkChange(net.id)}
                className={`p-4 rounded-xl text-white font-bold text-lg ${
                  network === net.id ? `${net.color} ring-4 ring-offset-2 ring-gray-300` : `${net.color} opacity-75`
                }`}
              >
                {net.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Current Balance */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xl text-gray-700">Your Balance</span>
          <button
            onClick={onToggleBalance}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            {showBalance ? <Eye size={24} /> : <EyeOff size={24} />}
          </button>
        </div>
        <div className="text-4xl font-bold text-green-600">
          ₵{showBalance ? walletBalance.toFixed(2) : '••••••'}
        </div>
        <div className="text-lg text-gray-600 mt-1">
          Daily limit: ₵{dailyLimit.toFixed(2)}
        </div>
      </div>

      {/* Amount Input */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <input
          type="number"
          value={amount || ''}
          onChange={(e) => onAmountChange(parseFloat(e.target.value) || 0)}
          className="w-full text-center text-4xl font-bold border-none outline-none"
          placeholder="0.00"
          min="0"
          step="0.01"
        />
        <div className="text-center text-xl text-gray-600 mt-2">GHS</div>
      </div>

      {/* Quick Amounts */}
      <div className="grid grid-cols-3 gap-4">
        {quickAmounts.map((quickAmount) => (
          <button
            key={quickAmount}
            onClick={() => onAmountChange(quickAmount)}
            className="bg-white border-2 border-gray-200 rounded-xl py-4 text-xl font-bold hover:border-green-500 hover:bg-green-50"
          >
            ₵{quickAmount}
          </button>
        ))}
      </div>

      {/* Fee and Total Preview */}
      {amount > 0 && (
        <div className="bg-orange-50 rounded-xl p-6 border border-orange-200">
          <div className="space-y-2">
            <div className="flex justify-between text-xl">
              <span>Amount:</span>
              <span className="font-bold">₵{amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl">
              <span>Fee:</span>
              <span className="font-bold">₵{fee.toFixed(2)}</span>
            </div>
            <div className="border-t pt-2">
              <div className="flex justify-between text-2xl font-bold">
                <span>Total:</span>
                <span>₵{totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remaining Balance Preview */}
      {amount > 0 && (
        <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
          <div className="text-center">
            <div className="text-xl text-gray-700 mb-2">After sending</div>
            <div className="text-3xl font-bold text-blue-600">
              ₵{remainingBalance.toFixed(2)}
            </div>
            <div className="text-lg text-gray-600">will remain</div>
          </div>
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
          onClick={onContinue}
          disabled={!canSend}
          className="flex-1 bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </div>
  );
};

const ConfirmStep = ({
  recipientData,
  amount,
  transferType,
  network,
  onConfirm,
  loading,
  error,
  onBack,
}: {
  recipientData: RecipientData;
  amount: number;
  transferType: 'wallet' | 'momo';
  network: 'mtn' | 'vodafone' | 'airteltigo' | 'telecel';
  onConfirm: () => void;
  loading: boolean;
  error: string;
  onBack: () => void;
}) => {
  const fee = transferType === 'momo' ? (amount < 500 ? 2 : 5) : 0;
  const totalAmount = amount + fee;

  const networkNames = {
    mtn: 'MTN',
    vodafone: 'Vodafone',
    airteltigo: 'AirtelTigo',
    telecel: 'Telecel',
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Confirm Send</h2>
        <p className="text-xl text-gray-600">Please check details</p>
      </div>

      {/* Summary Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Send to:</span>
            <span className="text-xl font-bold text-gray-800">{recipientData.userName}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Method:</span>
            <span className="text-xl font-bold text-gray-800">
              {transferType === 'wallet' ? 'HastraPay Wallet' : 'Mobile Money'}
            </span>
          </div>

          {transferType === 'momo' && (
            <div className="flex justify-between items-center">
              <span className="text-xl text-gray-700">Network:</span>
              <span className="text-xl font-bold text-gray-800">{networkNames[network]}</span>
            </div>
          )}

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Amount:</span>
            <span className="text-3xl font-bold text-green-600">₵{amount.toFixed(2)}</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-xl text-gray-700">Fee:</span>
            <span className="text-xl font-bold text-green-600">
              {fee === 0 ? 'FREE' : `₵${fee.toFixed(2)}`}
            </span>
          </div>

          <div className="border-t pt-4">
            <div className="flex justify-between items-center">
              <span className="text-xl font-bold text-gray-800">Total:</span>
              <span className="text-3xl font-bold text-green-600">₵{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {transferType === 'momo' && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-lg text-blue-800">
                💰 Recipient can withdraw money at any {networkNames[network]} vendor or agent
              </p>
            </div>
          )}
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
          {loading ? 'Sending...' : 'Send Money'}
        </button>
      </div>
    </div>
  );
};

const SuccessStep = ({
  recipientData,
  amount,
  newBalance,
  onSendAgain,
  onGoHome,
}: {
  recipientData: RecipientData;
  amount: number;
  newBalance: number;
  onSendAgain: () => void;
  onGoHome: () => void;
}) => {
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
          Money Sent!
        </h2>
        <p className="text-2xl text-gray-600 mb-6">
          ₵{amount.toFixed(2)} sent to {recipientData.userName}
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
          onClick={onSendAgain}
          className="w-full bg-green-600 text-white py-6 rounded-xl text-2xl font-bold hover:bg-green-700"
        >
          Send Again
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

export default SendMoney;