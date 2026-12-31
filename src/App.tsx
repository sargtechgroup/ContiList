import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { RequestQuotePage } from './pages/RequestQuotePage';
import { ProsDirectoryPage } from './pages/ProsDirectoryPage';
import { ProProfilePage } from './pages/ProProfilePage';
import { AuthPage } from './pages/AuthPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { ProDashboardPage } from './pages/ProDashboardPage';
import { MessagesPage } from './pages/MessagesPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/request" element={<RequestQuotePage />} />
              <Route path="/pros" element={<ProsDirectoryPage />} />
              <Route path="/pros/:id" element={<ProProfilePage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/signup" element={<AuthPage mode="signup" />} />
              <Route path="/dashboard" element={<CustomerDashboardPage />} />
              <Route path="/pro" element={<ProDashboardPage />} />
              <Route path="/messages" element={<MessagesPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
