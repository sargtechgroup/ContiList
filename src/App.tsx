import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './pages/HomePage';
import { RequestQuotePage } from './pages/RequestQuotePage';
import { ProProfilePage } from './pages/ProProfilePage';
import { AuthPage } from './pages/AuthPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { ProDashboardPage } from './pages/ProDashboardPage';
import { MessagesPage } from './pages/MessagesPage';
import { LegalPage } from './pages/LegalPage';
import { AdminVettingPage } from './pages/AdminVettingPage';
import { DealsPage } from './pages/DealsPage';
import { CityServiceLandingPage } from './pages/CityServiceLandingPage';
import { CostCalculatorPage } from './pages/CostCalculatorPage';
import { PartnersPage } from './pages/PartnersPage';
import { PropertyPortalPage } from './pages/PropertyPortalPage';
import { FleetPortalPage } from './pages/FleetPortalPage';
import { CityPartnerDashboardPage } from './pages/CityPartnerDashboardPage';
import { CareMembershipPage } from './pages/CareMembershipPage';
import { InstantBookPage } from './pages/InstantBookPage';
import { CommercialContractsPage } from './pages/CommercialContractsPage';
import { Phase5EnterprisePage } from './pages/Phase5EnterprisePage';
import { Phase6HubPage } from './pages/Phase6HubPage';
import { CustomerRemediationPage } from './pages/CustomerRemediationPage';

function AppShell() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50 ${isAdminRoute ? '' : 'pb-20 md:pb-0'}`}>
      {!isAdminRoute && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/request" element={<RequestQuotePage />} />
          <Route path="/pros" element={<Navigate to="/request" replace />} />
          <Route path="/pros/:id" element={<ProProfilePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/dashboard" element={<CustomerDashboardPage />} />
          <Route path="/pro" element={<ProDashboardPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/terms" element={<LegalPage doc="terms" />} />
          <Route path="/credit-terms" element={<LegalPage doc="credit-terms" />} />
          <Route path="/privacy" element={<LegalPage doc="privacy" />} />
          <Route path="/cookies" element={<LegalPage doc="cookies" />} />
          <Route path="/pro-policy" element={<LegalPage doc="pro-policy" />} />
          <Route path="/safety" element={<LegalPage doc="safety" />} />
          <Route path="/deals" element={<DealsPage />} />
          <Route path="/calculator" element={<CostCalculatorPage />} />
          <Route path="/partners" element={<PartnersPage />} />
          <Route path="/property-portal" element={<PropertyPortalPage />} />
          <Route path="/fleet-portal" element={<FleetPortalPage />} />
          <Route path="/city-partner" element={<CityPartnerDashboardPage />} />
          <Route path="/care" element={<CareMembershipPage />} />
          <Route path="/instant-book" element={<InstantBookPage />} />
          <Route path="/commercial" element={<CommercialContractsPage />} />
          <Route path="/enterprise" element={<Phase5EnterprisePage />} />
          <Route path="/global-suite" element={<Phase6HubPage initialTab="contractor_payroll" />} />
          <Route path="/homefax" element={<Phase6HubPage initialTab="homefax_reports" />} />
          <Route path="/remediation" element={<CustomerRemediationPage />} />
          <Route path="/services/:serviceSlug" element={<CityServiceLandingPage />} />
          <Route path="/services/:serviceSlug/:citySlug" element={<CityServiceLandingPage />} />
          <Route path="/admin" element={<AdminVettingPage />} />
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <MobileBottomNav />}
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
