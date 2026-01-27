import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import {
  User, Shield, DollarSign, Settings, HelpCircle,
  LogOut, Trash2, ChevronDown, ChevronRight,
  CheckCircle, AlertTriangle, Eye, EyeOff
} from 'lucide-react';
import SettingsSection from '../../components/settings/SettingsSection';
import SettingsRow from '../../components/settings/SettingsRow';
import PasswordChangeModal from '../../components/settings/PasswordChangeModal';
import DeleteAccountModal from '../../components/settings/DeleteAccountModal';

interface ProfileData {
  user: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    userType: 'diaspora' | 'local';
    emailVerified: boolean;
    phoneVerified: boolean;
    kycStatus: string | null;
    language: 'en' | 'twi' | 'ga';
    smsNotifications: boolean;
    emailNotifications: boolean;
    createdAt: string;
    updatedAt: string;
  };
  wallet: {
    balance: number;
    dailyLimit: number;
  } | null;
}

const SettingsPage = () => {
  const [, navigate] = useLocation();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [showBalance, setShowBalance] = useState(true);
  const [language, setLanguage] = useState<'en' | 'twi' | 'ga'>('en');
  const [smsOptIn, setSmsOptIn] = useState(true);
  const [emailOptIn, setEmailOptIn] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/user/profile`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setProfileData(data);
        setNewName(data.user.name);
        setLanguage(data.user.language || 'en');
        setSmsOptIn(data.user.smsNotifications);
        setEmailOptIn(data.user.emailNotifications);
      } else {
        setError('Failed to load profile');
      }
    } catch (error) {
      console.error('Profile fetch error:', error);
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (payload: Record<string, any>) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/user/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok) {
        await fetchProfile();
        setEditingName(false);
        setError('');
      } else {
        setError(data.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setError('Network error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

const getKycStatusDisplay = (kycStatus: string | null) => {
  switch (kycStatus) {
      case 'basic':
        return { text: 'Basic (₵500 daily)', color: 'text-orange-600', icon: AlertTriangle };
      case 'verified':
        return { text: 'Verified (₵10,000 daily)', color: 'text-green-600', icon: CheckCircle };
      default:
        return { text: 'Not Verified', color: 'text-gray-600', icon: AlertTriangle };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600 mx-auto mb-4"></div>
          <div className="text-2xl text-gray-700">Loading settings...</div>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-red-600 text-6xl mb-4">⚠️</div>
          <div className="text-2xl text-gray-700 mb-4">{error || 'Failed to load settings'}</div>
          <button
            onClick={fetchProfile}
            className="bg-green-600 text-white px-8 py-4 rounded-lg text-xl hover:bg-green-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const kycStatus = getKycStatusDisplay(profileData.user.kycStatus);
  const KycIcon = kycStatus.icon;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-800">Settings</h1>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-gray-600 hover:text-gray-800 text-2xl"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        {/* Profile Information */}
        <SettingsSection title="Profile Information" icon={User}>
          <SettingsRow
            label="Name"
            value={editingName ? (
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="Enter your name"
                />
                <button
                  onClick={() => updateProfile({ name: newName })}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setEditingName(false);
                    setNewName(profileData.user.name);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span>{profileData.user.name}</span>
                <button
                  onClick={() => setEditingName(true)}
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  Edit
                </button>
              </div>
            )}
          />

          <SettingsRow
            label={profileData.user.userType === 'diaspora' ? 'Email' : 'Phone'}
            value={
              <div className="flex items-center space-x-2">
                <span>
                  {profileData.user.userType === 'diaspora'
                    ? profileData.user.email
                    : profileData.user.phone
                  }
                </span>
                {(profileData.user.emailVerified || profileData.user.phoneVerified) ? (
                  <div className="flex items-center space-x-1 text-green-600 text-sm">
                    <CheckCircle size={18} />
                    <span>Verified</span>
                  </div>
                ) : (
                  <div className="text-orange-600 text-sm flex items-center space-x-1">
                    <AlertTriangle size={18} />
                    <span>Unverified</span>
                  </div>
                )}
              </div>
            }
          />

          <SettingsRow
            label="Member Since"
            value={formatDate(profileData.user.createdAt)}
          />
        </SettingsSection>

        {/* Security */}
        <SettingsSection title="Security" icon={Shield}>
          <SettingsRow
            label="Password"
            value={
              <button
                onClick={() => setShowPasswordModal(true)}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                Change Password
              </button>
            }
          />

          {profileData.user.userType === 'local' && (
            <SettingsRow
              label="KYC Status"
              value={
                <div className="flex items-center space-x-2">
                  <KycIcon size={20} className={kycStatus.color} />
                  <span className={kycStatus.color}>{kycStatus.text}</span>
                  {profileData.user.kycStatus !== 'verified' && (
                    <button className="text-blue-600 hover:text-blue-800 font-medium">
                      Verify Account
                    </button>
                  )}
                </div>
              }
            />
          )}

          <SettingsRow
            label="Account Created"
            value={formatDate(profileData.user.createdAt)}
          />
        </SettingsSection>

        {/* Limits (Local Users Only) */}
        {profileData.user.userType === 'local' && profileData.wallet && (
          <SettingsSection title="Account Limits" icon={DollarSign}>
            <SettingsRow
              label="Daily Transfer Limit"
              value={
                <div className="space-y-1">
                  <div className="text-xl font-bold text-green-600">
                    ₵{profileData.wallet.dailyLimit.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">
                    {profileData.user.kycStatus === 'verified'
                      ? 'Verified account limit'
                      : 'Basic account limit - upgrade for higher limits'
                    }
                  </div>
                </div>
              }
            />

            <SettingsRow
              label="Current Balance"
              value={
                <div className="flex items-center space-x-2">
                  <span className="text-xl font-bold text-green-600">
                    ₵{showBalance ? profileData.wallet.balance.toFixed(2) : '••••••'}
                  </span>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    {showBalance ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                </div>
              }
            />
          </SettingsSection>
        )}

        {/* Preferences */}
        <SettingsSection title="Preferences" icon={Settings}>
          <SettingsRow
            label="Language"
            value={
              <select
                className="border border-gray-300 rounded-lg px-3 py-2"
                value={language}
                onChange={(e) => {
                  const lang = e.target.value as 'en' | 'twi' | 'ga';
                  setLanguage(lang);
                  updateProfile({ language: lang });
                }}
              >
                <option value="en">English</option>
                <option value="twi">Twi (coming soon)</option>
                <option value="ga">Ga (coming soon)</option>
              </select>
            }
          />

          <SettingsRow
            label="SMS Notifications"
            value={
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={smsOptIn}
                  className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                  onChange={(e) => {
                    setSmsOptIn(e.target.checked);
                    updateProfile({ smsNotifications: e.target.checked });
                  }}
                />
                <span className="text-gray-600">Receive SMS notifications</span>
              </div>
            }
          />

          <SettingsRow
            label="Email Notifications"
            value={
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={emailOptIn}
                  className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                  onChange={(e) => {
                    setEmailOptIn(e.target.checked);
                    updateProfile({ emailNotifications: e.target.checked });
                  }}
                />
                <span className="text-gray-600">Receive email notifications</span>
              </div>
            }
          />
        </SettingsSection>

        {/* Support */}
        <SettingsSection title="Support" icon={HelpCircle}>
          <SettingsRow
            label="Help Center"
            value={
              <button className="text-blue-600 hover:text-blue-800 font-medium">
                Visit Help Center →
              </button>
            }
          />

          <SettingsRow
            label="Contact Us"
            value={
              <button className="text-blue-600 hover:text-blue-800 font-medium">
                Get Support →
              </button>
            }
          />

          <SettingsRow
            label="FAQ"
            value={
              <button className="text-blue-600 hover:text-blue-800 font-medium">
                View FAQ →
              </button>
            }
          />
        </SettingsSection>

        {/* Danger Zone */}
        <SettingsSection title="Danger Zone" icon={AlertTriangle} danger>
          <SettingsRow
            label="Logout"
            value={
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-orange-600 hover:text-orange-800 font-medium"
              >
                <LogOut size={20} />
                <span>Logout from this device</span>
              </button>
            }
          />

          <SettingsRow
            label="Delete Account"
            value={
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center space-x-2 text-red-600 hover:text-red-800 font-medium"
              >
                <Trash2 size={20} />
                <span>Delete my account</span>
              </button>
            }
          />
        </SettingsSection>
      </div>

      {/* Modals */}
      {showPasswordModal && (
        <PasswordChangeModal
          onClose={() => setShowPasswordModal(false)}
          onSuccess={() => setShowPasswordModal(false)}
        />
      )}

      {showDeleteModal && (
        <DeleteAccountModal
          walletBalance={profileData.wallet?.balance || 0}
          onClose={() => setShowDeleteModal(false)}
          onSuccess={handleLogout}
        />
      )}
    </div>
  );
};

export default SettingsPage;