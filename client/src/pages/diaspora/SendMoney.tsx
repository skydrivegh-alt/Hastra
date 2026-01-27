import { useState, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ArrowLeft, Search, User, Check, ChevronRight, X, CreditCard, Smartphone, Apple, AlertTriangle, Clock } from 'lucide-react';

type Step = 'recipient' | 'amount' | 'review' | 'payment' | 'success';

interface Recipient {
  id: string;
  name: string;
  phone: string;
  network?: string;
}

type PaymentMethod = 'apple_pay' | 'debit_card' | 'credit_card';

const REASONS_FOR_SENDING = [
  'Family support',
  'Bills',
  'Business',
  'Gift',
  'Education',
  'Medical',
  'Other',
];

const DiasporaSendMoney = () => {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  
  const [step, setStep] = useState<Step>('recipient');
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(null);
  const [amountUsd, setAmountUsd] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientPhone, setNewRecipientPhone] = useState('');
  const [showNewRecipientForm, setShowNewRecipientForm] = useState(false);
  const [reasonForSending, setReasonForSending] = useState('Family support');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transferId, setTransferId] = useState('');

  // Exchange rate (mock)
  const exchangeRate = 12.50;
  const amountGhs = amountUsd ? (parseFloat(amountUsd) * exchangeRate).toFixed(2) : '0.00';
  const fee = amountUsd ? (parseFloat(amountUsd) * 0.02).toFixed(2) : '0.00'; // 2% fee
  const creditCardFee = '2.82'; // Additional fee for credit card
  const totalUsd = amountUsd ? (parseFloat(amountUsd) + parseFloat(fee)).toFixed(2) : '0.00';
  const totalWithCreditCardFee = amountUsd 
    ? (parseFloat(amountUsd) + parseFloat(fee) + parseFloat(creditCardFee)).toFixed(2) 
    : '0.00';

  // Mock saved recipients
  const savedRecipients: Recipient[] = [
    { id: '1', name: 'Kwame Mensah', phone: '+233244123456', network: 'MTN' },
    { id: '2', name: 'Ama Serwaa', phone: '+233502345678', network: 'Vodafone' },
    { id: '3', name: 'Kofi Asante', phone: '+233249876543', network: 'MTN' },
  ];

  const filteredRecipients = savedRecipients.filter(r => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.phone.includes(searchQuery)
  );

  // Pre-fill recipient from URL params
  useEffect(() => {
    const recipientId = params.get('recipientId');
    const name = params.get('name');
    const phone = params.get('phone');
    
    if (recipientId && name && phone) {
      setSelectedRecipient({ id: recipientId, name, phone, network: 'MTN' });
      setStep('amount');
    }
  }, []);

  const handleSelectRecipient = (recipient: Recipient) => {
    setSelectedRecipient(recipient);
    setStep('amount');
  };

  const handleAddNewRecipient = () => {
    if (newRecipientName && newRecipientPhone) {
      const newRecipient: Recipient = {
        id: Date.now().toString(),
        name: newRecipientName,
        phone: newRecipientPhone,
        network: 'MTN',
      };
      setSelectedRecipient(newRecipient);
      setShowNewRecipientForm(false);
      setStep('amount');
    }
  };

  const handleContinueToReview = () => {
    if (parseFloat(amountUsd) > 0) {
      setStep('review');
    }
  };

  const handleContinueToPayment = () => {
    setStep('payment');
  };

  const handleSelectPaymentMethod = (method: PaymentMethod) => {
    setSelectedPaymentMethod(method);
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = () => {
    setIsProcessing(true);
    // Simulate payment processing
    setTimeout(() => {
      setTransferId(`TRF${Date.now().toString().slice(-8)}`);
      setShowPaymentModal(false);
      setIsProcessing(false);
      setStep('success');
    }, 1500);
  };

  const handleBack = () => {
    if (step === 'amount') setStep('recipient');
    else if (step === 'review') setStep('amount');
    else if (step === 'payment') setStep('review');
    else navigate('/diaspora/dashboard');
  };

  // Quick amount buttons
  const quickAmounts = [50, 100, 200, 500];

  const getFinalTotal = () => {
    if (selectedPaymentMethod === 'credit_card') {
      return totalWithCreditCardFee;
    }
    return totalUsd;
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center gap-4">
          {step !== 'success' && (
            <button
              onClick={handleBack}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
            >
              <ArrowLeft size={24} className="text-[#1F2937]" />
            </button>
          )}
          <h1 className="text-xl font-semibold text-[#1F2937]">
            {step === 'recipient' && 'Send money'}
            {step === 'amount' && 'Enter amount'}
            {step === 'review' && 'Review transfer'}
            {step === 'payment' && 'Select how to pay'}
            {step === 'success' && 'Transfer sent!'}
          </h1>
        </div>

        {/* Progress indicator */}
        {step !== 'success' && (
          <div className="flex gap-2 mt-4">
            <div className={`h-1 flex-1 rounded-full ${['recipient', 'amount', 'review', 'payment'].includes(step) ? 'bg-[#7C3AED]' : 'bg-[#E5E7EB]'}`} />
            <div className={`h-1 flex-1 rounded-full ${['amount', 'review', 'payment'].includes(step) ? 'bg-[#7C3AED]' : 'bg-[#E5E7EB]'}`} />
            <div className={`h-1 flex-1 rounded-full ${['review', 'payment'].includes(step) ? 'bg-[#7C3AED]' : 'bg-[#E5E7EB]'}`} />
            <div className={`h-1 flex-1 rounded-full ${step === 'payment' ? 'bg-[#7C3AED]' : 'bg-[#E5E7EB]'}`} />
          </div>
        )}
      </header>

      {/* Step 1: Select Recipient */}
      {step === 'recipient' && (
        <div className="p-6">
          {/* Search */}
          <div className="relative mb-6">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search by name or phone"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
            />
          </div>

          {/* Add new recipient */}
          {!showNewRecipientForm ? (
            <button
              onClick={() => setShowNewRecipientForm(true)}
              className="w-full bg-white border border-dashed border-[#7C3AED] rounded-xl p-4 mb-6 flex items-center gap-3 hover:bg-[#F5F3FF] transition-colors"
            >
              <div className="w-10 h-10 bg-[#F5F3FF] rounded-full flex items-center justify-center">
                <span className="text-[#7C3AED] text-xl">+</span>
              </div>
              <span className="text-[#7C3AED] font-medium">Add new recipient</span>
            </button>
          ) : (
            <div className="bg-white rounded-xl p-4 mb-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-[#1F2937]">New recipient</h3>
                <button onClick={() => setShowNewRecipientForm(false)}>
                  <X size={20} className="text-[#9CA3AF]" />
                </button>
              </div>
              <input
                type="text"
                placeholder="Full name"
                value={newRecipientName}
                onChange={(e) => setNewRecipientName(e.target.value)}
                className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg mb-3 text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
              />
              <input
                type="tel"
                placeholder="Phone number (+233...)"
                value={newRecipientPhone}
                onChange={(e) => setNewRecipientPhone(e.target.value)}
                className="w-full px-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg mb-4 text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
              />
              <button
                onClick={handleAddNewRecipient}
                disabled={!newRecipientName || !newRecipientPhone}
                className="w-full bg-[#7C3AED] text-white py-3 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#6D28D9] transition-colors"
              >
                Continue
              </button>
            </div>
          )}

          {/* Saved recipients */}
          <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
            Saved recipients
          </h2>
          <div className="bg-white rounded-xl shadow-sm divide-y divide-[#F3F4F6]">
            {filteredRecipients.map((recipient) => (
              <button
                key={recipient.id}
                onClick={() => handleSelectRecipient(recipient)}
                className="w-full p-4 flex items-center gap-3 hover:bg-[#FAFBFC] transition-colors first:rounded-t-xl last:rounded-b-xl"
              >
                <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                  <User size={20} className="text-[#6B7280]" />
                </div>
                <div className="flex-1 text-left">
                  <p className="font-medium text-[#1F2937]">{recipient.name}</p>
                  <p className="text-sm text-[#6B7280]">{recipient.phone}</p>
                </div>
                <span className="text-lg">🇬🇭</span>
                <ChevronRight size={20} className="text-[#9CA3AF]" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Enter Amount */}
      {step === 'amount' && selectedRecipient && (
        <div className="p-6">
          {/* Selected recipient */}
          <div className="bg-white rounded-xl p-4 mb-6 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
              <User size={20} className="text-[#6B7280]" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-[#1F2937]">{selectedRecipient.name}</p>
              <p className="text-sm text-[#6B7280]">{selectedRecipient.phone}</p>
            </div>
            <span className="text-lg">🇬🇭</span>
          </div>

          {/* Amount input */}
          <div className="bg-white rounded-xl p-6 mb-6 shadow-sm">
            <label className="text-sm text-[#6B7280] mb-2 block">You send</label>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-3xl font-bold text-[#1F2937]">$</span>
              <input
                type="number"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                placeholder="0.00"
                className="flex-1 text-4xl font-bold text-[#1F2937] bg-transparent outline-none placeholder-[#D1D5DB]"
                autoFocus
              />
              <span className="text-[#6B7280] font-medium">USD</span>
            </div>
            
            {/* Quick amounts */}
            <div className="flex gap-2 mb-6">
              {quickAmounts.map((amount) => (
                <button
                  key={amount}
                  onClick={() => setAmountUsd(amount.toString())}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                    amountUsd === amount.toString()
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]'
                  }`}
                >
                  ${amount}
                </button>
              ))}
            </div>

            <div className="border-t border-[#F3F4F6] pt-4">
              <label className="text-sm text-[#6B7280] mb-2 block">They receive</label>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-[#1F2937]">GHS {amountGhs}</span>
                <span className="text-sm text-[#6B7280]">Rate: 1 USD = {exchangeRate} GHS</span>
              </div>
            </div>
          </div>

          {/* Fee breakdown */}
          <div className="bg-[#F5F3FF] rounded-xl p-4 mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-[#6B7280]">Transfer fee</span>
              <span className="text-[#1F2937] font-medium">${fee}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280] font-medium">Total to pay</span>
              <span className="text-[#1F2937] font-bold">${totalUsd}</span>
            </div>
          </div>

          <button
            onClick={handleContinueToReview}
            disabled={!amountUsd || parseFloat(amountUsd) <= 0}
            className="w-full bg-[#7C3AED] text-white py-4 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#6D28D9] transition-colors"
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 3: Review - WorldRemit Style */}
      {step === 'review' && selectedRecipient && (
        <div className="pb-6">
          {/* Top Banner - Purple gradient */}
          <div className="bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-6 py-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white/80 text-sm mb-1">
                  {selectedRecipient.name} will receive
                </p>
                <p className="text-white text-3xl font-bold">
                  {parseFloat(amountGhs).toLocaleString()} GHS
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Clock size={14} className="text-white/80" />
                  <p className="text-white/80 text-sm">Within minutes</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-3xl">🇬🇭</span>
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Smartphone size={20} className="text-white" />
                </div>
              </div>
            </div>
          </div>

          <div className="px-6">
            {/* Transfer details card */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-4">
              <div className="px-4 py-3 bg-[#F9FAFB] border-b border-[#F3F4F6]">
                <h3 className="font-semibold text-[#1F2937]">Transfer details</h3>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Receive method</span>
                  <span className="text-[#1F2937] font-medium">Mobile Money</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Mobile money account</span>
                  <span className="text-[#1F2937] font-medium">{selectedRecipient.network || 'MTN'} Mobile Money</span>
                </div>
                <div className="border-t border-[#F3F4F6] pt-3">
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">You send</span>
                    <span className="text-[#1F2937] font-medium">${amountUsd} USD</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Transfer fee</span>
                  <span className="text-[#1F2937]">${fee} USD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Exchange rate</span>
                  <span className="text-[#1F2937]">1 USD = {exchangeRate} GHS</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Total to recipient</span>
                  <span className="text-[#1F2937] font-semibold">GHS {amountGhs}</span>
                </div>
              </div>
              <div className="px-4 py-3 bg-[#F9FAFB] border-t border-[#F3F4F6]">
                <p className="text-xs text-[#9CA3AF]">
                  Your recipient may receive less due to fees charged by the mobile wallet provider, banks, or local taxes.
                </p>
              </div>
              <div className="px-4 py-3 bg-[#F5F3FF] flex justify-between items-center">
                <span className="font-semibold text-[#1F2937]">Total amount</span>
                <span className="text-xl font-bold text-[#7C3AED]">${totalUsd} USD</span>
              </div>
            </div>

            {/* Receiver's details card */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-4">
              <div className="px-4 py-3 bg-[#F9FAFB] border-b border-[#F3F4F6]">
                <h3 className="font-semibold text-[#1F2937]">Receiver's details</h3>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Name</span>
                  <span className="text-[#1F2937] font-medium">{selectedRecipient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Mobile money number</span>
                  <span className="text-[#1F2937] font-medium">{selectedRecipient.phone}</span>
                </div>
                <div className="border-t border-[#F3F4F6] pt-3">
                  <label className="text-[#6B7280] text-sm mb-2 block">Reason for sending</label>
                  <select
                    value={reasonForSending}
                    onChange={(e) => setReasonForSending(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                  >
                    {REASONS_FOR_SENDING.map((reason) => (
                      <option key={reason} value={reason}>{reason}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Fraud warning */}
            <div className="bg-[#FEF3C7] rounded-xl p-4 mb-6 flex gap-3">
              <AlertTriangle size={20} className="text-[#D97706] flex-shrink-0 mt-0.5" />
              <p className="text-sm text-[#92400E]">
                Do you know this person? Only send money to people you know and trust. If their details are wrong or this is a scam, you may not be able to get your money back.
              </p>
            </div>

            <button
              onClick={handleContinueToPayment}
              className="w-full bg-[#7C3AED] text-white py-4 rounded-xl font-semibold hover:bg-[#6D28D9] transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Select Payment Method */}
      {step === 'payment' && selectedRecipient && (
        <div className="p-6">
          <p className="text-[#6B7280] mb-6">
            Choose how you'd like to pay for your transfer of <span className="font-semibold text-[#1F2937]">${totalUsd} USD</span>
          </p>

          <div className="space-y-3">
            {/* Apple Pay */}
            <button
              onClick={() => handleSelectPaymentMethod('apple_pay')}
              className="w-full bg-white rounded-xl p-4 shadow-sm flex items-center gap-4 hover:bg-[#FAFBFC] transition-colors border border-[#E5E7EB] hover:border-[#7C3AED]"
            >
              <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
                <Apple size={24} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-semibold text-[#1F2937]">Apple Pay</p>
                <p className="text-sm text-[#6B7280]">Pay instantly with Apple Pay</p>
              </div>
              <ChevronRight size={20} className="text-[#9CA3AF]" />
            </button>

            {/* Debit Card */}
            <button
              onClick={() => handleSelectPaymentMethod('debit_card')}
              className="w-full bg-white rounded-xl p-4 shadow-sm flex items-center gap-4 hover:bg-[#FAFBFC] transition-colors border border-[#E5E7EB] hover:border-[#7C3AED]"
            >
              <div className="w-12 h-12 bg-[#7C3AED] rounded-xl flex items-center justify-center">
                <CreditCard size={24} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-semibold text-[#1F2937]">Debit card</p>
                <p className="text-sm text-[#6B7280]">Visa, Mastercard, or other debit cards</p>
              </div>
              <ChevronRight size={20} className="text-[#9CA3AF]" />
            </button>

            {/* Credit Card */}
            <button
              onClick={() => handleSelectPaymentMethod('credit_card')}
              className="w-full bg-white rounded-xl p-4 shadow-sm flex items-center gap-4 hover:bg-[#FAFBFC] transition-colors border border-[#E5E7EB] hover:border-[#7C3AED]"
            >
              <div className="w-12 h-12 bg-[#10B981] rounded-xl flex items-center justify-center">
                <CreditCard size={24} className="text-white" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-semibold text-[#1F2937]">Credit card</p>
                <p className="text-sm text-[#6B7280]">Visa, Mastercard, Amex</p>
                <p className="text-xs text-[#D97706] font-medium mt-1">Additional fee: ${creditCardFee} USD</p>
              </div>
              <ChevronRight size={20} className="text-[#9CA3AF]" />
            </button>
          </div>

          {/* Security note */}
          <div className="mt-8 flex items-center justify-center gap-2 text-[#6B7280]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-[#10B981]">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-sm">Secured by bank-level encryption</span>
          </div>
        </div>
      )}

      {/* Step 5: Success */}
      {step === 'success' && selectedRecipient && (
        <div className="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center">
          <div className="w-20 h-20 bg-[#ECFDF5] rounded-full flex items-center justify-center mb-6">
            <Check size={40} className="text-[#10B981]" />
          </div>
          <h2 className="text-2xl font-bold text-[#1F2937] mb-2">Transfer sent!</h2>
          <p className="text-[#6B7280] mb-1">
            <span className="font-semibold text-[#1F2937]">GHS {parseFloat(amountGhs).toLocaleString()}</span> is on its way to
          </p>
          <p className="font-semibold text-[#1F2937] text-lg mb-8">{selectedRecipient.name}</p>
          
          <div className="bg-white rounded-xl p-4 w-full max-w-sm shadow-sm mb-8 space-y-3">
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Transfer ID</span>
              <span className="font-mono text-[#1F2937]">{transferId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Estimated arrival</span>
              <span className="text-[#10B981] font-medium">Within minutes</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Reason</span>
              <span className="text-[#1F2937]">{reasonForSending}</span>
            </div>
            {selectedPaymentMethod && (
              <div className="flex justify-between border-t border-[#F3F4F6] pt-3">
                <span className="text-[#6B7280]">Paid with</span>
                <span className="text-[#1F2937] font-medium">
                  {selectedPaymentMethod === 'apple_pay' && 'Apple Pay'}
                  {selectedPaymentMethod === 'debit_card' && 'Debit card'}
                  {selectedPaymentMethod === 'credit_card' && 'Credit card'}
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => navigate('/diaspora/dashboard')}
            className="w-full max-w-sm bg-[#7C3AED] text-white py-4 rounded-xl font-semibold hover:bg-[#6D28D9] transition-colors mb-3"
          >
            Back to home
          </button>
          <button
            onClick={() => {
              setStep('recipient');
              setSelectedRecipient(null);
              setAmountUsd('');
              setSelectedPaymentMethod(null);
              setReasonForSending('Family support');
            }}
            className="text-[#7C3AED] font-medium hover:text-[#6D28D9] transition-colors"
          >
            Send another transfer
          </button>
        </div>
      )}

      {/* Payment Bottom Sheet Modal */}
      {showPaymentModal && (
        <>
          {/* Overlay */}
          <div 
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => !isProcessing && setShowPaymentModal(false)}
          />
          
          {/* Bottom Sheet */}
          <div className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 p-6 animate-slide-up">
            <div className="w-12 h-1 bg-[#E5E7EB] rounded-full mx-auto mb-6" />
            
            <h3 className="text-xl font-bold text-[#1F2937] text-center mb-2">
              Complete payment
            </h3>
            <p className="text-[#6B7280] text-center mb-6">
              {selectedPaymentMethod === 'apple_pay' 
                ? 'Pay instantly with Apple Pay.'
                : 'Pay instantly with your saved card.'
              }
              {' '}
              <span className="text-sm">This is a demo transaction, no real charge will be made.</span>
            </p>

            {/* Payment summary */}
            <div className="bg-[#F9FAFB] rounded-xl p-4 mb-6">
              <div className="flex justify-between mb-2">
                <span className="text-[#6B7280]">Sending to</span>
                <span className="text-[#1F2937] font-medium">{selectedRecipient?.name}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-[#6B7280]">They receive</span>
                <span className="text-[#1F2937] font-medium">GHS {amountGhs}</span>
              </div>
              <div className="flex justify-between border-t border-[#E5E7EB] pt-2 mt-2">
                <span className="text-[#1F2937] font-semibold">You pay</span>
                <span className="text-[#7C3AED] font-bold text-lg">${getFinalTotal()} USD</span>
              </div>
            </div>

            <button
              onClick={handleConfirmPayment}
              disabled={isProcessing}
              className="w-full bg-[#7C3AED] text-white py-4 rounded-xl font-semibold hover:bg-[#6D28D9] transition-colors disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {selectedPaymentMethod === 'apple_pay' ? (
                    <>
                      <Apple size={20} />
                      Pay with Apple Pay
                    </>
                  ) : (
                    `Pay $${getFinalTotal()}`
                  )}
                </>
              )}
            </button>

            <button
              onClick={() => !isProcessing && setShowPaymentModal(false)}
              disabled={isProcessing}
              className="w-full text-[#6B7280] py-3 font-medium mt-2 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </>
      )}

      {/* Add animation styles */}
      <style>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default DiasporaSendMoney;
