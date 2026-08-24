import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { PrintersPage } from './pages/PrintersPage';
import { PrinterDetailPage } from './pages/PrinterDetailPage';
import { LiveMonitorPage } from './pages/LiveMonitorPage';
import { JobsPage } from './pages/JobsPage';
import { QueuePage } from './pages/QueuePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CostsPage } from './pages/CostsPage';
import { MaterialsPage } from './pages/MaterialsPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { TeamPage } from './pages/TeamPage';
import { ActivityPage } from './pages/ActivityPage';
import { SettingsPage } from './pages/SettingsPage';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { WorkspaceSetupScreen } from './components/workspace/WorkspaceSetupScreen';
import { Radio, Loader2 } from 'lucide-react';

const AppContent: React.FC = () => {
  const { currentRoute, isAuthenticated, authLoading, workspaceLoading, workspaces } = useApp();

  // Loading state during initial session check
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans select-none">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-xl shadow-emerald-950/50">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tight text-slate-100 font-sans">
              PrintPulse
            </span>
            <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
              PRO
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="tracking-widest uppercase text-[10px]">INITIALIZING FLEET OS...</span>
          </div>
        </div>
      </div>
    );
  }

  // Public Landing page route
  if (currentRoute === '/landing') {
    return <LandingPage />;
  }

  // Unauthenticated users attempting to access protected routes or auth page
  if (!isAuthenticated) {
    return <AuthPage />;
  }

  // Loading state while fetching user's workspaces
  if (workspaceLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans select-none">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-xl shadow-emerald-950/50">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg tracking-tight text-slate-100 font-sans">
              PrintPulse
            </span>
            <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
              PRO
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="tracking-widest uppercase text-[10px]">SYNCING WORKSPACE FLEET...</span>
          </div>
        </div>
      </div>
    );
  }

  // First-time workspace creation if zero workspaces exist for user
  if (workspaces.length === 0) {
    return <WorkspaceSetupScreen />;
  }

  // Authenticated user on /auth route automatically views dashboard
  if (currentRoute === '/auth') {
    return (
      <AppLayout>
        <DashboardPage />
      </AppLayout>
    );
  }

  // Authenticated Routing renderer
  const renderCurrentPage = () => {
    if (currentRoute === '/dashboard' || currentRoute === '/') {
      return <DashboardPage />;
    }
    if (currentRoute === '/printers') {
      return <PrintersPage />;
    }
    if (currentRoute.startsWith('/printers/')) {
      return <PrinterDetailPage />;
    }
    if (currentRoute === '/monitor') {
      return <LiveMonitorPage />;
    }
    if (currentRoute === '/jobs') {
      return <JobsPage />;
    }
    if (currentRoute === '/queue') {
      return <QueuePage />;
    }
    if (currentRoute === '/analytics') {
      return <AnalyticsPage />;
    }
    if (currentRoute === '/costs') {
      return <CostsPage />;
    }
    if (currentRoute === '/materials') {
      return <MaterialsPage />;
    }
    if (currentRoute === '/maintenance') {
      return <MaintenancePage />;
    }
    if (currentRoute === '/team') {
      return <TeamPage />;
    }
    if (currentRoute === '/activity') {
      return <ActivityPage />;
    }
    if (currentRoute === '/settings') {
      return <SettingsPage />;
    }
    return <DashboardPage />;
  };

  return (
    <AppLayout>
      {renderCurrentPage()}
    </AppLayout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
