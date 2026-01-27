import { Link, useLocation } from 'wouter';
import { ArrowLeft, User, Phone, MapPin, Calendar, Home, Send, Clock, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const LocalProfile = () => {
  const [, navigate] = useLocation();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-b from-[#0B814A] to-[#0F9D58] text-white px-6 pt-12 pb-6">
        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={() => navigate('/local/settings')}
            className="p-2 bg-white/15 rounded-full hover:bg-white/25 transition-colors cursor-pointer"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Personal Information</h1>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4">
        {/* Profile header */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-[#0B814A] rounded-full flex items-center justify-center text-white text-2xl font-bold">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div>
              <p className="text-lg font-semibold text-gray-800">{user?.name || 'User'}</p>
              <p className="text-sm text-gray-500">Member since Jan 2025</p>
            </div>
          </div>
        </div>

        {/* Info cards */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="divide-y divide-gray-100">
            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <User size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500">Full name</p>
                <p className="font-medium text-gray-800">{user?.name || 'Not set'}</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <Phone size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500">Phone number</p>
                <p className="font-medium text-gray-800">{user?.phone || 'Not set'}</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <MapPin size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500">City</p>
                <p className="font-medium text-gray-800">Accra, Ghana</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                <Calendar size={18} className="text-gray-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-gray-500">Date of birth</p>
                <p className="font-medium text-gray-800">Not set</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-gray-400 text-sm mt-6">
          Contact support to update your personal information
        </p>
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-2">
        <div className="flex justify-around items-center">
          <Link href="/local/dashboard" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors cursor-pointer">
            <Home size={22} />
            <span className="text-xs mt-1">Home</span>
          </Link>
          <Link href="/local/send" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors cursor-pointer">
            <Send size={22} />
            <span className="text-xs mt-1">Send</span>
          </Link>
          <Link href="/local/history" className="flex flex-col items-center py-2 px-4 text-gray-400 hover:text-[#0B814A] transition-colors cursor-pointer">
            <Clock size={22} />
            <span className="text-xs mt-1">History</span>
          </Link>
          <Link href="/local/settings" className="flex flex-col items-center py-2 px-4 text-[#0B814A] cursor-pointer">
            <Settings size={22} />
            <span className="text-xs mt-1 font-medium">Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LocalProfile;
