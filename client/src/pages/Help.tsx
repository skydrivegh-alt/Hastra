import { useLocation } from 'wouter';
import { ArrowLeft, Shield, MessageCircle, Mail, Phone, ChevronRight, ChevronDown, HelpCircle } from 'lucide-react';
import { useState } from 'react';

interface FAQ {
  question: string;
  answer: string;
}

const Help = () => {
  const [, navigate] = useLocation();
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const faqs: FAQ[] = [
    {
      question: 'How does HastraPay protect against fraud?',
      answer: 'Every account is protected by 4-layer fraud detection: Device fingerprinting analyzes 900+ signals, SmileID verifies your identity, AI monitors behavior patterns, and real-time analysis scans every transfer in milliseconds.',
    },
    {
      question: 'How long does a transfer take?',
      answer: 'Most transfers are delivered within minutes to the recipient\'s mobile money wallet. Bank transfers may take 1-2 business days.',
    },
    {
      question: 'What are the transfer fees?',
      answer: 'Our fees are transparent and competitive. The exact fee is always shown before you confirm your transfer—no hidden charges.',
    },
    {
      question: 'What is the maximum I can send?',
      answer: 'You can send up to $10,000 per transaction. Daily and monthly limits may apply based on your verification level.',
    },
    {
      question: 'Is my money safe?',
      answer: 'Yes! HastraPay uses bank-level encryption and partners with SEON, SmileID, Stripe, and Paystack for maximum security. Your funds are protected at every step.',
    },
    {
      question: 'What if my recipient doesn\'t have mobile money?',
      answer: 'Your recipient will need to register for mobile money with their network provider (MTN, Vodafone, AirtelTigo, or Telecel). Once registered, they can receive funds instantly.',
    },
  ];

  const contactOptions = [
    { 
      icon: MessageCircle, 
      title: 'Live Chat', 
      subtitle: 'Available 24/7',
      color: 'bg-[#7C3AED]/10 text-[#7C3AED]',
    },
    { 
      icon: Mail, 
      title: 'Email Us', 
      subtitle: 'support@hastrapay.com',
      color: 'bg-blue-50 text-blue-600',
    },
    { 
      icon: Phone, 
      title: 'Call Us', 
      subtitle: '+1 (800) 123-4567',
      color: 'bg-green-50 text-green-600',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-100">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7C3AED]">
                <Shield className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-semibold text-gray-900">HastraPay</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Title */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#7C3AED]/10 rounded-2xl mb-4">
            <HelpCircle size={32} className="text-[#7C3AED]" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Help & Support</h1>
          <p className="text-gray-600">We're here to help you 24/7</p>
        </div>

        {/* Contact Options */}
        <section className="mb-10">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
            Contact Us
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {contactOptions.map((option, index) => {
              const Icon = option.icon;
              return (
                <button
                  key={index}
                  className="bg-white rounded-xl p-4 border border-gray-200 hover:border-[#7C3AED]/30 hover:shadow-md transition-all text-left"
                >
                  <div className={`w-10 h-10 ${option.color} rounded-lg flex items-center justify-center mb-3`}>
                    <Icon size={20} />
                  </div>
                  <h3 className="font-semibold text-gray-900">{option.title}</h3>
                  <p className="text-sm text-gray-500">{option.subtitle}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* FAQs */}
        <section>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
            Frequently Asked Questions
          </h2>
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {faqs.map((faq, index) => (
              <div key={index}>
                <button
                  onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                >
                  <span className="font-medium text-gray-900 pr-4">{faq.question}</span>
                  {expandedFaq === index ? (
                    <ChevronDown size={20} className="text-[#7C3AED] flex-shrink-0" />
                  ) : (
                    <ChevronRight size={20} className="text-gray-400 flex-shrink-0" />
                  )}
                </button>
                {expandedFaq === index && (
                  <div className="px-5 pb-4">
                    <p className="text-gray-600 text-sm leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Back to Home */}
        <div className="mt-10 text-center">
          <button
            onClick={() => navigate('/')}
            className="text-[#7C3AED] font-medium hover:text-[#6D28D9] transition-colors"
          >
            ← Back to Home
          </button>
        </div>
      </main>
    </div>
  );
};

export default Help;
