import { useLocation } from 'wouter';
import { ArrowLeft, User, Mail, Phone, MapPin, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const DiasporaPersonalInfo = () => {
  const [, navigate] = useLocation();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAFBFC]">
      {/* Header */}
      <header className="bg-white px-4 pt-12 pb-4 border-b border-[#F3F4F6]">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/diaspora/profile')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#F3F4F6] transition-colors cursor-pointer"
          >
            <ArrowLeft size={24} className="text-[#1F2937]" />
          </button>
          <h1 className="text-xl font-semibold text-[#1F2937]">Personal Information</h1>
        </div>
      </header>

      {/* Content */}
      <div className="p-4">
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[#F3F4F6] flex items-center gap-4">
            <div className="w-16 h-16 bg-[#7C3AED] rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-white">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            <div>
              <p className="text-lg font-semibold text-[#1F2937]">{user?.name || 'User'}</p>
              <p className="text-sm text-[#6B7280]">Member since Jan 2025</p>
            </div>
          </div>

          <div className="divide-y divide-[#F3F4F6]">
            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <User size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Full name</p>
                <p className="font-medium text-[#1F2937]">{user?.name || 'Not set'}</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Mail size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Email address</p>
                <p className="font-medium text-[#1F2937]">{user?.email || 'Not set'}</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Phone size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Phone number</p>
                <p className="font-medium text-[#1F2937]">{user?.phone || 'Not added'}</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <MapPin size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Country</p>
                <p className="font-medium text-[#1F2937]">United States</p>
              </div>
            </div>

            <div className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-[#F3F4F6] rounded-full flex items-center justify-center">
                <Calendar size={20} className="text-[#6B7280]" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-[#6B7280]">Date of birth</p>
                <p className="font-medium text-[#1F2937]">Not set</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-[#9CA3AF] text-sm mt-6">
          Contact support to update your personal information
        </p>
      </div>
    </div>
  );
};

export default DiasporaPersonalInfo;
