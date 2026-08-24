import React, { ReactNode } from 'react';
import { useApp } from '../../context/AppContext';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { ToastContainer } from '../common/Toast';
import { CommandPalette } from '../common/CommandPalette';
import { SimulationControls } from '../common/SimulationControls';
import { AddPrinterModal } from '../printers/AddPrinterModal';
import { HelpModal } from '../../pages/HelpModal';

interface AppLayoutProps {
  children: ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { sidebarCollapsed } = useApp();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main Container */}
      <div className={`flex-1 flex flex-col transition-all duration-200 ${
        sidebarCollapsed ? 'md:pl-16' : 'md:pl-64'
      }`}>
        <Navbar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1720px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Global Overlays and Portals */}
      <ToastContainer />
      <CommandPalette />
      <SimulationControls />
      <AddPrinterModal />
      <HelpModal />
    </div>
  );
};
