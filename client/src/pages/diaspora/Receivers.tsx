import { useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Search, Plus, User, MoreVertical, Trash2, Edit, Home, ArrowLeftRight, Send, Users, HelpCircle, X } from 'lucide-react';

interface Receiver {
  id: string;
  name: string;
  phone: string;
  lastTransfer?: string;
}

const DiasporaReceivers = () => {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  // Mock receivers (in real app, use state management)
  const [receivers, setReceivers] = useState<Receiver[]>([
    { id: '1', name: 'Kwame Mensah', phone: '+233244123456', lastTransfer: 'Jan 15, 2026' },
    { id: '2', name: 'Ama Serwaa', phone: '+233502345678', lastTransfer: 'Jan 12, 2026' },
    { id: '3', name: 'Kofi Asante', phone: '+233249876543', lastTransfer: 'Jan 10, 2026' },
    { id: '4', name: 'Yaa Asantewaa', phone: '+233271234567', lastTransfer: 'Dec 20, 2025' },
  ]);

  const filteredReceivers = receivers.filter(r =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.phone.includes(searchQuery)
  );

  const handleAddReceiver = () => {
    if (newName && newPhone) {
      const newReceiver: Receiver = {
        id: Date.now().toString(),
        name: newName,
        phone: newPhone,
      };
      setReceivers([newReceiver, ...receivers]);
      setNewName('');
      setNewPhone('');
      setShowAddModal(false);
    }
  };

  const handleDeleteReceiver = (id: string) => {
    setReceivers(receivers.filter(r => r.id !== id));
    setActiveMenu(null);
  };

  const handleSendToReceiver = (receiver: Receiver) => {
    navigate(`/diaspora/send-money?recipientId=${receiver.id}&name=${encodeURIComponent(receiver.name)}&phone=${encodeURIComponent(receiver.phone)}`);
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] pb-24">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/diaspora/dashboard')}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
            >
              <ArrowLeft size={24} className="text-[#1F2937]" />
            </button>
            <h1 className="text-xl font-semibold text-[#1F2937]">Receivers</h1>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="w-10 h-10 bg-[#7C3AED] rounded-full flex items-center justify-center hover:bg-[#6D28D9] transition-colors"
          >
            <Plus size={20} className="text-white" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            placeholder="Search receivers"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
          />
        </div>
      </header>

      {/* Receivers List */}
      <div className="p-4">
        {filteredReceivers.length > 0 ? (
          <div className="bg-white rounded-xl shadow-sm divide-y divide-[#F3F4F6]">
            {filteredReceivers.map((receiver) => (
              <div
                key={receiver.id}
                className="p-4 flex items-center gap-3 first:rounded-t-xl last:rounded-b-xl relative"
              >
                <button
                  onClick={() => handleSendToReceiver(receiver)}
                  className="flex items-center gap-3 flex-1 text-left"
                >
                  <div className="w-12 h-12 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                    <User size={24} className="text-[#6B7280]" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#1F2937]">{receiver.name}</p>
                    <p className="text-sm text-[#6B7280]">{receiver.phone}</p>
                    {receiver.lastTransfer && (
                      <p className="text-xs text-[#9CA3AF] mt-0.5">Last sent: {receiver.lastTransfer}</p>
                    )}
                  </div>
                </button>
                <span className="text-xl">🇬🇭</span>
                <button
                  onClick={() => setActiveMenu(activeMenu === receiver.id ? null : receiver.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors"
                >
                  <MoreVertical size={18} className="text-[#9CA3AF]" />
                </button>

                {/* Dropdown menu */}
                {activeMenu === receiver.id && (
                  <div className="absolute right-4 top-14 bg-white rounded-lg shadow-lg border border-[#E5E7EB] py-1 z-10 min-w-[140px]">
                    <button
                      onClick={() => handleSendToReceiver(receiver)}
                      className="w-full px-4 py-2 text-left text-sm text-[#1F2937] hover:bg-[#F3F4F6] flex items-center gap-2"
                    >
                      <Send size={16} /> Send money
                    </button>
                    <button
                      onClick={() => handleDeleteReceiver(receiver.id)}
                      className="w-full px-4 py-2 text-left text-sm text-[#EF4444] hover:bg-[#FEE2E2] flex items-center gap-2"
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-8 text-center shadow-sm">
            <div className="w-16 h-16 bg-[#F3F4F6] rounded-full flex items-center justify-center mx-auto mb-4">
              <Users size={32} className="text-[#9CA3AF]" />
            </div>
            <p className="text-[#6B7280] mb-4">No receivers yet</p>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-[#7C3AED] text-white px-6 py-2 rounded-full font-medium hover:bg-[#6D28D9] transition-colors"
            >
              Add receiver
            </button>
          </div>
        )}
      </div>

      {/* Add Receiver Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-[#1F2937]">Add new receiver</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#F3F4F6]"
              >
                <X size={20} className="text-[#6B7280]" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#374151] mb-1">Full name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter receiver's name"
                  className="w-full px-4 py-3 border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#374151] mb-1">Phone number</label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+233..."
                  className="w-full px-4 py-3 border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                />
              </div>
              <button
                onClick={handleAddReceiver}
                disabled={!newName || !newPhone}
                className="w-full bg-[#7C3AED] text-white py-4 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#6D28D9] transition-colors"
              >
                Add receiver
              </button>
            </div>
          </div>
        </div>
      )}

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
          <button className="flex flex-col items-center py-2 px-3 text-[#7C3AED]">
            <Users size={22} />
            <span className="text-xs mt-1 font-medium">Receivers</span>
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

export default DiasporaReceivers;
