import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { IntegrationBadges } from './components/IntegrationBadges';
import { HowItWorks } from './components/HowItWorks';
import { FeatureDeepDive } from './components/FeatureDeepDive';
import { ComparisonTable } from './components/ComparisonTable';
import { CtaSection } from './components/CtaSection';
import { Footer } from './components/Footer';
import { Dashboard } from './components/Dashboard';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { DemoModal } from './components/DemoModal';

function MainApp() {
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const { isAuthenticated, isLoading, openAuthModal } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && view === 'dashboard') {
      setView('landing');
    }
  }, [isLoading, isAuthenticated, view]);

  const handleLaunchDashboard = () => {
    if (!isAuthenticated) {
      openAuthModal('signin');
    } else {
      setView('dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-[#F1F5F9] selection:bg-[#10B981]/25 selection:text-[#34D399]">
      {/* Modals */}
      <AuthModal />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <DemoModal isOpen={isDemoModalOpen} onClose={() => setIsDemoModalOpen(false)} />

      {view === 'landing' ? (
        <>
          <Navbar 
            currentView={view} 
            setCurrentView={setView} 
            onOpenDemoModal={() => setIsDemoModalOpen(true)}
            onOpenSettingsModal={() => setIsSettingsOpen(true)}
          />
          <main>
            <Hero onOpenDashboard={handleLaunchDashboard} />
            <IntegrationBadges />
            <HowItWorks />
            <FeatureDeepDive />
            <ComparisonTable />
            <CtaSection onOpenDashboard={handleLaunchDashboard} />
          </main>
          <Footer onOpenDemoModal={() => setIsDemoModalOpen(true)} />
        </>
      ) : (
        <Dashboard 
          onBackToSite={() => setView('landing')} 
          onOpenSettingsModal={() => setIsSettingsOpen(true)}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
