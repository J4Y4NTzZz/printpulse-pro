import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Search, 
  Printer, 
  Layers, 
  Video, 
  BarChart3, 
  Box, 
  Wrench, 
  Users, 
  Settings, 
  Zap, 
  AlertOctagon, 
  SlidersHorizontal,
  Flame,
  Snowflake,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  LogOut
} from 'lucide-react';

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  icon: any;
  isDanger?: boolean;
  action: () => void | Promise<void>;
}

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    navigateTo,
    printers,
    jobs,
    materials,
    setSelectedPrinterId,
    emergencyStopAll,
    showToast,
    triggerSimulatedAlert,
    triggerSimulatedJobComplete,
    signOut,
    isAuthenticated
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isCommandPaletteOpen]);

  const actions = useMemo(() => {
    const list: CommandItem[] = [
      // Navigation commands
      { id: 'nav-dash', title: 'Go to Dashboard', category: 'Navigation', icon: BarChart3, action: () => navigateTo('/dashboard') },
      { id: 'nav-printers', title: 'View Printer Fleet', category: 'Navigation', icon: Printer, action: () => navigateTo('/printers') },
      { id: 'nav-live', title: 'Open Live Camera Monitor', category: 'Navigation', icon: Video, action: () => navigateTo('/monitor') },
      { id: 'nav-jobs', title: 'Manage Print Jobs', category: 'Navigation', icon: Layers, action: () => navigateTo('/jobs') },
      { id: 'nav-queue', title: 'Production Queue', category: 'Navigation', icon: SlidersHorizontal, action: () => navigateTo('/queue') },
      { id: 'nav-analytics', title: 'Production Analytics', category: 'Navigation', icon: BarChart3, action: () => navigateTo('/analytics') },
      { id: 'nav-costs', title: 'Cost & Margin Analytics', category: 'Navigation', icon: Zap, action: () => navigateTo('/costs') },
      { id: 'nav-materials', title: 'Materials Inventory', category: 'Navigation', icon: Box, action: () => navigateTo('/materials') },
      { id: 'nav-maint', title: 'Maintenance Console', category: 'Navigation', icon: Wrench, action: () => navigateTo('/maintenance') },
      { id: 'nav-team', title: 'Team & Permissions', category: 'Navigation', icon: Users, action: () => navigateTo('/team') },
      { id: 'nav-settings', title: 'Workspace Settings', category: 'Navigation', icon: Settings, action: () => navigateTo('/settings') },

      // Fleet global operations
      { 
        id: 'cmd-estop', 
        title: 'Emergency Stop Fleet (M112 Halt)', 
        category: 'Fleet Commands', 
        icon: AlertOctagon, 
        isDanger: true,
        action: () => emergencyStopAll() 
      },
      { 
        id: 'cmd-preheat', 
        title: 'Preheat All Idle Beds to 60°C', 
        category: 'Fleet Commands', 
        icon: Flame, 
        action: () => {
          showToast({ title: 'Preheating Fleet', message: 'Sent 60°C bed target to idle printers.', type: 'info' });
        } 
      },
      { 
        id: 'cmd-cooldown', 
        title: 'Cool Down All Machine Heaters', 
        category: 'Fleet Commands', 
        icon: Snowflake, 
        action: () => {
          showToast({ title: 'Cooldown Broadcast', message: 'Turned off heaters across all machines.', type: 'info' });
        } 
      },
      {
        id: 'sim-alert',
        title: 'Simulate AI Vision Anomaly',
        category: 'Simulation',
        icon: Zap,
        action: () => triggerSimulatedAlert()
      },
      {
        id: 'sim-complete',
        title: 'Simulate Job Completed Event',
        category: 'Simulation',
        icon: Play,
        action: () => triggerSimulatedJobComplete()
      },
      ...(isAuthenticated ? [{
        id: 'cmd-signout',
        title: 'Sign Out of Fleet OS (Supabase Session)',
        category: 'Account',
        icon: LogOut,
        isDanger: true,
        action: () => signOut()
      }] : [])
    ];

    // Add printers to search list
    printers.forEach(p => {
      list.push({
        id: `printer-${p.id}`,
        title: `${p.name} (${p.model})`,
        subtitle: `Status: ${p.status.toUpperCase()} • IP: ${p.ipAddress} • Job: ${p.currentJobName || 'Idle'}`,
        category: 'Printers',
        icon: Printer,
        action: () => {
          setSelectedPrinterId(p.id);
          navigateTo(`/printers/${p.id}`);
        }
      });
    });

    // Add jobs
    jobs.forEach(j => {
      list.push({
        id: `job-${j.id}`,
        title: `${j.partName} (${j.code})`,
        subtitle: `Customer: ${j.customerName} • Material: ${j.materialType} • Status: ${j.status}`,
        category: 'Jobs',
        icon: Layers,
        action: () => navigateTo('/jobs')
      });
    });

    // Add materials
    materials.forEach(m => {
      list.push({
        id: `mat-${m.id}`,
        title: `${m.name} (${m.stockKg} kg remaining)`,
        subtitle: `Type: ${m.type} • SKU: ${m.sku} • Location: ${m.storageLocation}`,
        category: 'Materials',
        icon: Box,
        action: () => navigateTo('/materials')
      });
    });

    if (!query.trim()) {
      return list.slice(0, 14);
    }

    const q = query.toLowerCase();
    return list.filter(item => 
      item.title.toLowerCase().includes(q) || 
      (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
      item.category.toLowerCase().includes(q)
    );
  }, [query, printers, jobs, materials, navigateTo, setSelectedPrinterId, emergencyStopAll, showToast, triggerSimulatedAlert, triggerSimulatedJobComplete]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [actions]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % actions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + actions.length) % actions.length);
    } else if (e.key === 'Enter' && actions[selectedIndex]) {
      e.preventDefault();
      actions[selectedIndex].action();
      setIsCommandPaletteOpen(false);
    }
  };

  if (!isCommandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div 
        className="fixed inset-0" 
        onClick={() => setIsCommandPaletteOpen(false)} 
      />

      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/90 rounded-2xl shadow-2xl shadow-black overflow-hidden z-10 flex flex-col">
        {/* Input box */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 bg-slate-950/50">
          <Search className="w-5 h-5 text-emerald-400 mr-3 shrink-0" />
          <input
            autoFocus
            type="text"
            placeholder="Search printers, jobs, materials, telemetry, or run fleet commands..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm focus:outline-none font-sans"
          />
          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400">
            ESC to close
          </span>
        </div>

        {/* Results list */}
        <div className="max-h-96 overflow-y-auto p-2 custom-scrollbar space-y-1">
          {actions.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              No results found for &ldquo;{query}&rdquo;
            </div>
          ) : (
            actions.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    item.action();
                    setIsCommandPaletteOpen(false);
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer transition-all duration-100 ${
                    isSelected
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-lg border ${
                      item.isDanger
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                        : isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                        : 'bg-slate-800/80 border-slate-700/60 text-slate-400'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium truncate ${item.isDanger ? 'text-rose-300' : ''}`}>
                          {item.title}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-slate-400 uppercase">
                          {item.category}
                        </span>
                      </div>
                      {item.subtitle && (
                        <p className="text-xs text-slate-400 truncate mt-0.5 font-mono">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <ArrowRight className={`w-4 h-4 text-slate-500 transition-transform ${isSelected ? 'translate-x-0.5 text-emerald-400' : 'opacity-0'}`} />
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/70 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>⌘K Toggle</span>
          </div>
          <span className="text-emerald-400/80">PrintPulse Pro Console</span>
        </div>
      </div>
    </div>
  );
};
