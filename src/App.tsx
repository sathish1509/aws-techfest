import React, { useState } from 'react';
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
  const { isAuthenticated, openAuthModal } = useAuth();

  const handleLaunchDashboard = () => {
    if (!isAuthenticated) {
      openAuthModal('signin');
    } else {
      setView('dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFC] text-[#0B1220] selection:bg-[#2DD4BF]/20 selection:text-[#0F766E]">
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
          <Footer />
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
