import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Search, MessageCircle, Phone, Mail, ChevronRight, ChevronDown, Home, ArrowLeftRight, Send, Users, HelpCircle } from 'lucide-react';

interface FAQ {
  id: string;
  question: string;
  answer: string;
}

const DiasporaHelp = () => {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);

  const faqs: FAQ[] = [
    {
      id: '1',
      question: 'How long does a transfer take?',
      answer: 'Most transfers are delivered within minutes to the recipient\'s mobile money wallet. Bank transfers may take 1-2 business days.',
    },
    {
      id: '2',
      question: 'What are the transfer fees?',
      answer: 'Our fees are competitive and transparent. We charge a small percentage (typically 2%) of the amount you send. The exact fee is always shown before you confirm your transfer.',
    },
    {
      id: '3',
      question: 'What is the maximum I can send?',
      answer: 'You can send up to $10,000 per transaction. Daily and monthly limits may apply based on your verification level. Contact support to increase your limits.',
    },
    {
      id: '4',
      question: 'How do I track my transfer?',
      answer: 'Go to the Transfers tab to see all your transfers. Click on any transfer to see its detailed status and tracking information.',
    },
    {
      id: '5',
      question: 'What if my recipient doesn\'t have mobile money?',
      answer: 'Your recipient will need to register for mobile money with their network provider (MTN, Vodafone, AirtelTigo, or Telecel). Once registered, they can receive funds instantly.',
    },
    {
      id: '6',
      question: 'Is my money safe?',
      answer: 'Yes! HastraPay uses bank-level encryption and is fully licensed and regulated. Your funds are protected at every step of the transfer.',
    },
  ];

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const contactOptions = [
    { icon: MessageCircle, label: 'Live chat', sublabel: 'Available 24/7', action: () => {} },
    { icon: Phone, label: 'Call us', sublabel: '+1 (800) 123-4567', action: () => {} },
    { icon: Mail, label: 'Email', sublabel: 'support@hastrapay.com', action: () => {} },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFC] pb-24">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={() => navigate('/diaspora/dashboard')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
          >
            <ArrowLeft size={24} className="text-[#1F2937]" />
          </button>
          <h1 className="text-xl font-semibold text-[#1F2937]">Help & Support</h1>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            placeholder="Search for help"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
          />
        </div>
      </header>

      <div className="p-4">
        {/* Contact options */}
        <section className="mb-6">
          <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
            Contact us
          </h2>
          <div className="bg-white rounded-xl shadow-sm divide-y divide-[#F3F4F6]">
            {contactOptions.map((option, index) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.label}
                  onClick={option.action}
                  className={`w-full p-4 flex items-center gap-4 hover:bg-[#FAFBFC] transition-colors ${
                    index === 0 ? 'rounded-t-xl' : ''
                  } ${index === contactOptions.length - 1 ? 'rounded-b-xl' : ''}`}
                >
                  <div className="w-10 h-10 bg-[#F5F3FF] rounded-full flex items-center justify-center">
                    <Icon size={20} className="text-[#7C3AED]" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium text-[#1F2937]">{option.label}</p>
                    <p className="text-sm text-[#6B7280]">{option.sublabel}</p>
                  </div>
                  <ChevronRight size={20} className="text-[#9CA3AF]" />
                </button>
              );
            })}
          </div>
        </section>

        {/* FAQs */}
        <section>
          <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
            Frequently asked questions
          </h2>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            {filteredFaqs.map((faq, index) => (
              <div
                key={faq.id}
                className={`${index !== filteredFaqs.length - 1 ? 'border-b border-[#F3F4F6]' : ''}`}
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-[#FAFBFC] transition-colors"
                >
                  <span className="font-medium text-[#1F2937] pr-4">{faq.question}</span>
                  {expandedFaq === faq.id ? (
                    <ChevronDown size={20} className="text-[#7C3AED] flex-shrink-0" />
                  ) : (
                    <ChevronRight size={20} className="text-[#9CA3AF] flex-shrink-0" />
                  )}
                </button>
                {expandedFaq === faq.id && (
                  <div className="px-4 pb-4">
                    <p className="text-[#6B7280] text-sm leading-relaxed">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {filteredFaqs.length === 0 && (
            <div className="bg-white rounded-xl p-8 text-center shadow-sm">
              <p className="text-[#6B7280]">No results found</p>
            </div>
          )}
        </section>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#F3F4F6] px-2 py-2">
        <div className="flex items-center justify-around max-w-md mx-auto">
          <button 
            onClick={() => navigate('/diaspora/dashboard')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <Home size={22} />
            <span className="text-xs mt-1">Home</span>
          </button>
          <button 
            onClick={() => navigate('/diaspora/transfers')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <ArrowLeftRight size={22} />
            <span className="text-xs mt-1">Transfers</span>
          </button>
          <button 
            onClick={() => navigate('/diaspora/send-money')}
            className="flex flex-col items-center py-2 px-3"
          >
            <div className="w-12 h-12 bg-[#7C3AED] rounded-full flex items-center justify-center -mt-4 shadow-lg hover:bg-[#6D28D9] transition-colors">
              <Send size={22} className="text-white" />
            </div>
            <span className="text-xs mt-1 text-[#7C3AED] font-medium">Send</span>
          </button>
          <button 
            onClick={() => navigate('/diaspora/receivers')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <Users size={22} />
            <span className="text-xs mt-1">Receivers</span>
          </button>
          <button className="flex flex-col items-center py-2 px-3 text-[#7C3AED]">
            <HelpCircle size={22} />
            <span className="text-xs mt-1 font-medium">Help</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default DiasporaHelp;
