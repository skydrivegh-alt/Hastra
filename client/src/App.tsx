import { Router, Route, Switch, useLocation } from 'wouter'
import { useAuth } from './context/AuthContext'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import RegisterDiaspora from './pages/RegisterDiaspora'
import RegisterLocal from './pages/RegisterLocal'
import Help from './pages/Help'

// Diaspora pages
import DiasporaDashboard from './pages/diaspora/Dashboard'
import DiasporaSendMoney from './pages/diaspora/SendMoney'
import DiasporaTransfers from './pages/diaspora/Transfers'
import DiasporaTransferDetails from './pages/diaspora/TransferDetails'
import DiasporaReceivers from './pages/diaspora/Receivers'
import DiasporaProfile from './pages/diaspora/Profile'
import DiasporaHelp from './pages/diaspora/Help'
import DiasporaPersonalInfo from './pages/diaspora/PersonalInfo'
import DiasporaSecurity from './pages/diaspora/Security'
import DiasporaNotifications from './pages/diaspora/Notifications'

// Local pages
import LocalDashboard from './pages/local/Dashboard'
import LocalSendMoney from './pages/local/SendMoney'
import LocalBuyAirtime from './pages/local/BuyAirtime'
import LocalPayBills from './pages/local/PayBills'
import LocalMomoTransfer from './pages/local/MomoTransfer'
import LocalHistory from './pages/local/History'
import LocalSettings from './pages/local/Settings'
import LocalVerifyAccount from './pages/local/VerifyAccount'
import LocalProfile from './pages/local/Profile'
import LocalSecurity from './pages/local/Security'
import LocalNotifications from './pages/local/Notifications'

const ProtectedRoute = ({ component: Component, requireType }: { component: React.FC; requireType?: 'diaspora' | 'local' }) => {
  const { isAuthenticated, userType } = useAuth();
  const [, navigate] = useLocation();

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  if (requireType && userType !== requireType) {
    navigate('/');
    return null;
  }

  return <Component />;
};

// Simple placeholder page component
const PlaceholderPage = ({ title }: { title: string }) => {
  const [, navigate] = useLocation();
  
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-100">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => window.history.back()}
            className="text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
          >
            ← Back
          </button>
        </div>
      </header>
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">{title}</h1>
          <p className="text-gray-600 mb-6">This page is coming soon.</p>
          <button
            onClick={() => navigate('/')}
            className="bg-[#7C3AED] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#6D28D9] transition-colors cursor-pointer"
          >
            Go home
          </button>
        </div>
      </div>
    </div>
  );
};

// 404 Not Found page
const NotFound = () => {
  const [, navigate] = useLocation();
  
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="text-center">
        <div className="text-6xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Page not found</h1>
        <p className="text-gray-600 mb-6">The page you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate('/')}
          className="bg-[#7C3AED] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#6D28D9] transition-colors cursor-pointer"
        >
          Go home
        </button>
      </div>
    </div>
  );
};

function AppContent() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Switch>
        {/* Public routes */}
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/register/diaspora" component={RegisterDiaspora} />
        <Route path="/register/local" component={RegisterLocal} />
        <Route path="/help" component={Help} />
        <Route path="/privacy" component={() => <PlaceholderPage title="Privacy Policy" />} />
        <Route path="/terms" component={() => <PlaceholderPage title="Terms of Service" />} />
        <Route path="/contact" component={() => <PlaceholderPage title="Contact Us" />} />
        
        {/* Diaspora routes */}
        <Route path="/diaspora/dashboard" component={() => <ProtectedRoute component={DiasporaDashboard} requireType="diaspora" />} />
        <Route path="/diaspora/send-money" component={() => <ProtectedRoute component={DiasporaSendMoney} requireType="diaspora" />} />
        <Route path="/diaspora/transfers" component={() => <ProtectedRoute component={DiasporaTransfers} requireType="diaspora" />} />
        <Route path="/diaspora/transfer-details/:id" component={() => <ProtectedRoute component={DiasporaTransferDetails} requireType="diaspora" />} />
        <Route path="/diaspora/receivers" component={() => <ProtectedRoute component={DiasporaReceivers} requireType="diaspora" />} />
        <Route path="/diaspora/profile" component={() => <ProtectedRoute component={DiasporaProfile} requireType="diaspora" />} />
        <Route path="/diaspora/profile/personal" component={() => <ProtectedRoute component={DiasporaPersonalInfo} requireType="diaspora" />} />
        <Route path="/diaspora/profile/security" component={() => <ProtectedRoute component={DiasporaSecurity} requireType="diaspora" />} />
        <Route path="/diaspora/profile/notifications" component={() => <ProtectedRoute component={DiasporaNotifications} requireType="diaspora" />} />
        <Route path="/diaspora/help" component={() => <ProtectedRoute component={DiasporaHelp} requireType="diaspora" />} />
        
        {/* Local routes */}
        <Route path="/local/dashboard" component={() => <ProtectedRoute component={LocalDashboard} requireType="local" />} />
        <Route path="/local/send" component={() => <ProtectedRoute component={LocalSendMoney} requireType="local" />} />
        <Route path="/local/airtime" component={() => <ProtectedRoute component={LocalBuyAirtime} requireType="local" />} />
        <Route path="/local/bills" component={() => <ProtectedRoute component={LocalPayBills} requireType="local" />} />
        <Route path="/local/momo" component={() => <ProtectedRoute component={LocalMomoTransfer} requireType="local" />} />
        <Route path="/local/history" component={() => <ProtectedRoute component={LocalHistory} requireType="local" />} />
        <Route path="/local/settings" component={() => <ProtectedRoute component={LocalSettings} requireType="local" />} />
        <Route path="/local/verify" component={() => <ProtectedRoute component={LocalVerifyAccount} requireType="local" />} />
        <Route path="/local/profile" component={() => <ProtectedRoute component={LocalProfile} requireType="local" />} />
        <Route path="/local/security" component={() => <ProtectedRoute component={LocalSecurity} requireType="local" />} />
        <Route path="/local/notifications" component={() => <ProtectedRoute component={LocalNotifications} requireType="local" />} />
        
        {/* 404 catch-all */}
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}
