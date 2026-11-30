import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { VoiceConfirmationModal } from './components/VoiceConfirmationModal';

// Pages
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { InventoryPage } from './pages/InventoryPage';
import { CustomersPage } from './pages/CustomersPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { InsightsPage } from './pages/InsightsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { pendingConfirmation, setPendingConfirmation, refreshData } = useApp();

  const isStandalone = location.pathname === '/landing' || location.pathname === '/onboarding';

  if (isStandalone) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header />
      <DesktopSidebar />

      {/* Main Content Area */}
      <main className="flex-1 w-full lg:pl-64 xl:pl-72 pt-20 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto">
        {children}
      </main>

      <BottomNav />

      {/* Global Voice Confirmation Modal if triggered anywhere */}
      {pendingConfirmation && (
        <VoiceConfirmationModal
          data={pendingConfirmation}
          onClose={() => setPendingConfirmation(null)}
          onSuccess={() => {
            refreshData();
          }}
        />
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/voice" element={<VoiceAssistantPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </AppLayout>
      </AppProvider>
    </BrowserRouter>
  );
};

export default App;
