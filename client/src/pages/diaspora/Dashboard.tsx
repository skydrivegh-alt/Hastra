import { useLocation } from 'wouter';
import { useAuth } from '../../context/AuthContext';
import { Home, ArrowLeftRight, Send, Users, HelpCircle, User, ChevronRight } from 'lucide-react';

const DiasporaDashboard = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  // Mock recent recipients
  const recentRecipients = [
    { id: '1', name: 'Kwame Mensah', phone: '+233244123456', type: 'Mobile money' },
    { id: '2', name: 'Ama Serwaa', phone: '+233502345678', type: 'Mobile money' },
    { id: '3', name: 'Kofi Asante', phone: '+233249876543', type: 'Mobile money' },
  ];

  // Mock recent transfers
  const recentTransfers = [
    { id: '1', name: 'Kwame Mensah', status: 'delivered', date: 'Jan 15, 2026', amountGhs: 1250.00, amountUsd: 100.00 },
    { id: '2', name: 'Ama Serwaa', status: 'delivered', date: 'Jan 12, 2026', amountGhs: 625.00, amountUsd: 50.00 },
    { id: '3', name: 'Kofi Asante', status: 'delivered', date: 'Jan 8, 2026', amountGhs: 2500.00, amountUsd: 200.00 },
  ];

  const handleSendAgain = (recipient: typeof recentRecipients[0]) => {
    navigate(`/diaspora/send-money?recipientId=${recipient.id}&name=${encodeURIComponent(recipient.name)}&phone=${encodeURIComponent(recipient.phone)}`);
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] pb-24">
      {/* Header */}
      <header className="bg-white px-6 pt-14 pb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-[#1F2937]">
            Welcome, {user?.name?.split(' ')[0] || 'there'}!
          </h1>
          <button 
            onClick={() => navigate('/diaspora/profile')}
            className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center hover:bg-[#E5E7EB] transition-colors"
          >
            <User size={20} className="text-[#6B7280]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-6 py-6 space-y-8">
        {/* Send Again Section */}
        <section>
          <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-4">
            Send again to
          </h2>
          
          {recentRecipients.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-2 -mx-6 px-6 scrollbar-hide">
              {recentRecipients.map((recipient) => (
                <div
                  key={recipient.id}
                  className="flex-shrink-0 bg-white rounded-xl p-4 w-44 shadow-sm"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-[#1F2937] text-sm">{recipient.name}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{recipient.type}</p>
                    </div>
                    <span className="text-lg">🇬🇭</span>
                  </div>
                  <button
                    onClick={() => handleSendAgain(recipient)}
                    className="w-full bg-[#7C3AED] text-white text-sm font-medium py-2 px-4 rounded-full hover:bg-[#6D28D9] transition-colors"
                  >
                    Send again
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-6 text-center shadow-sm">
              <p className="text-[#6B7280] text-sm">No recent recipients yet</p>
              <button
                onClick={() => navigate('/diaspora/send-money')}
                className="mt-3 bg-[#7C3AED] text-white text-sm font-medium py-2 px-6 rounded-full hover:bg-[#6D28D9] transition-colors"
              >
                Send money
              </button>
            </div>
          )}
        </section>

        {/* Recent Transfers Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider">
              Recent transfers
            </h2>
            <button 
              onClick={() => navigate('/diaspora/transfers')}
              className="text-[#7C3AED] text-sm font-medium hover:text-[#6D28D9] transition-colors"
            >
              See all
            </button>
          </div>

          {recentTransfers.length > 0 ? (
            <div className="bg-white rounded-xl shadow-sm divide-y divide-[#F3F4F6]">
              {recentTransfers.map((transfer) => (
                <button
                  key={transfer.id}
                  onClick={() => navigate(`/diaspora/transfer-details/${transfer.id}`)}
                  className="w-full p-4 flex items-center justify-between hover:bg-[#FAFBFC] transition-colors first:rounded-t-xl last:rounded-b-xl"
                >
                  <div className="text-left">
                    <p className="font-semibold text-[#1F2937]">{transfer.name}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[#10B981] text-xs font-medium flex items-center gap-0.5">
                        ✓ Delivered
                      </span>
                      <span className="text-[#9CA3AF] text-xs">•</span>
                      <span className="text-[#6B7280] text-xs">{transfer.date}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#1F2937]">GHS {transfer.amountGhs.toFixed(2)}</p>
                    <p className="text-[#6B7280] text-xs mt-0.5">USD {transfer.amountUsd.toFixed(2)}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl p-8 text-center shadow-sm">
              <p className="text-[#6B7280]">No transfers yet</p>
            </div>
          )}
        </section>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#F3F4F6] px-2 py-2">
        <div className="flex items-center justify-around max-w-md mx-auto">
          <button className="flex flex-col items-center py-2 px-3 text-[#7C3AED]">
            <Home size={22} />
            <span className="text-xs mt-1 font-medium">Home</span>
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
          <button 
            onClick={() => navigate('/diaspora/help')}
            className="flex flex-col items-center py-2 px-3 text-[#9CA3AF] hover:text-[#7C3AED] transition-colors"
          >
            <HelpCircle size={22} />
            <span className="text-xs mt-1">Help</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default DiasporaDashboard;
