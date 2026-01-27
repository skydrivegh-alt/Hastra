import { useLocation } from 'wouter';
import { Globe, MapPin, ArrowLeft, Shield, ChevronRight } from 'lucide-react';

const Register = () => {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back</span>
          </button>
        </div>
      </header>

      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex items-center justify-center gap-2 mb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED]">
              <Shield size={22} className="text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">HastraPay</span>
          </div>

          {/* Title */}
          <div className="text-center mb-10">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
              Create your account
            </h1>
            <p className="text-gray-600">
              How will you be using HastraPay?
            </p>
          </div>

          {/* Options */}
          <div className="space-y-4">
            {/* Diaspora Option */}
            <button
              onClick={() => navigate('/register/diaspora')}
              className="w-full bg-white rounded-2xl p-6 border-2 border-gray-200 hover:border-[#7C3AED] transition-all group text-left shadow-sm hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-14 h-14 bg-[#7C3AED]/10 rounded-xl flex items-center justify-center group-hover:bg-[#7C3AED] transition-colors">
                  <Globe size={28} className="text-[#7C3AED] group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 text-lg mb-1">I'm sending money TO Ghana</h3>
                  <p className="text-sm text-gray-500">
                    Send money to family and friends from abroad
                  </p>
                </div>
                <ChevronRight size={24} className="text-gray-400 group-hover:text-[#7C3AED] transition-colors flex-shrink-0" />
              </div>
            </button>

            {/* Local Option */}
            <button
              onClick={() => navigate('/register/local')}
              className="w-full bg-white rounded-2xl p-6 border-2 border-gray-200 hover:border-[#10B981] transition-all group text-left shadow-sm hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-14 h-14 bg-[#10B981]/10 rounded-xl flex items-center justify-center group-hover:bg-[#10B981] transition-colors">
                  <MapPin size={28} className="text-[#10B981] group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 text-lg mb-1">I'm IN Ghana</h3>
                  <p className="text-sm text-gray-500">
                    Receive money, send locally, buy airtime, pay bills
                  </p>
                </div>
                <ChevronRight size={24} className="text-gray-400 group-hover:text-[#10B981] transition-colors flex-shrink-0" />
              </div>
            </button>
          </div>

          {/* Login link */}
          <p className="text-center mt-10 text-gray-600">
            Already have an account?{' '}
            <button
              onClick={() => navigate('/login')}
              className="text-[#7C3AED] font-semibold hover:text-[#6D28D9] transition-colors"
            >
              Log in
            </button>
          </p>

          {/* Trust message */}
          <div className="mt-12 text-center">
            <p className="text-xs text-gray-400 flex items-center justify-center gap-1.5">
              <Shield size={14} className="text-[#7C3AED]" />
              Your data is protected with bank-level encryption
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
