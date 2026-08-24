import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Printer,
  Layers,
  Video,
  SlidersHorizontal,
  BarChart3,
  DollarSign,
  Box,
  Wrench,
  Users,
  Activity,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  Zap,
  Radio,
  LogOut
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    currentRoute,
    navigateTo,
    sidebarCollapsed,
    toggleSidebar,
    workspace,
    printers,
    activeJobs,
    queuedJobs,
    unreadNotificationCount,
    setIsAddPrinterModalOpen,
    setIsHelpModalOpen,
    currentUser,
    signOut
  } = useApp();

  const attentionPrintersCount = printers.filter(p => p.status === 'attention' || p.status === 'paused').length;

  interface NavItem {
    id: string;
    route: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
    badgeColor?: string;
  }

  interface NavGroup {
    title: string;
    items: NavItem[];
  }

  const navGroups: NavGroup[] = [
    {
      title: 'OVERVIEW',
      items: [
        { id: 'dashboard', route: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }
      ]
    },
    {
      title: 'OPERATIONS',
      items: [
        { 
          id: 'printers', 
          route: '/printers', 
          label: 'Printers', 
          icon: Printer, 
          badge: attentionPrintersCount > 0 ? attentionPrintersCount : printers.length,
          badgeColor: attentionPrintersCount > 0 ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-slate-800 text-slate-400'
        },
        { 
          id: 'jobs', 
          route: '/jobs', 
          label: 'Print Jobs', 
          icon: Layers, 
          badge: activeJobs.length,
          badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
        },
        { 
          id: 'monitor', 
          route: '/monitor', 
          label: 'Live Monitor', 
          icon: Video, 
          badge: 'LIVE',
          badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30 animate-pulse'
        },
        { 
          id: 'queue', 
          route: '/queue', 
          label: 'Production Queue', 
          icon: SlidersHorizontal, 
          badge: queuedJobs.length,
          badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30'
        }
      ]
    },
    {
      title: 'ANALYTICS',
      items: [
        { id: 'analytics', route: '/analytics', label: 'Production', icon: BarChart3 },
        { id: 'costs', route: '/costs', label: 'Costs & Margins', icon: DollarSign }
      ]
    },
    {
      title: 'MANAGEMENT',
      items: [
        { id: 'materials', route: '/materials', label: 'Materials', icon: Box },
        { id: 'maintenance', route: '/maintenance', label: 'Maintenance', icon: Wrench },
        { id: 'team', route: '/team', label: 'Team', icon: Users },
        { id: 'activity', route: '/activity', label: 'Audit Trail', icon: Activity }
      ]
    },
    {
      title: 'SYSTEM',
      items: [
        { id: 'settings', route: '/settings', label: 'Settings', icon: Settings }
      ]
    }
  ];

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 z-30 bg-slate-950/95 border-r border-slate-800/90 backdrop-blur-md flex flex-col transition-all duration-200 select-none ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 bg-slate-950">
        {!sidebarCollapsed ? (
          <div 
            onClick={() => navigateTo('/dashboard')} 
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 group-hover:border-emerald-400/50 transition-all">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base tracking-tight text-slate-100 font-sans">
                  PrintPulse
                </span>
                <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-emerald-500 text-slate-950">
                  PRO
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-500 tracking-wider">
                FLEET OS v2.4
              </span>
            </div>
          </div>
        ) : (
          <div 
            onClick={() => navigateTo('/dashboard')}
            className="mx-auto w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 cursor-pointer"
          >
            <Radio className="w-4 h-4" />
          </div>
        )}

        <button
          onClick={toggleSidebar}
          className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors ${
            sidebarCollapsed ? 'hidden' : 'block'
          }`}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Workspace pill */}
      {!sidebarCollapsed ? (
        <div className="px-3 py-2.5 border-b border-slate-800/60 bg-slate-900/40">
          <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800/80">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-200 truncate">
                {workspace.name}
              </div>
              <div className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                <span>{printers.length} {printers.length === 1 ? 'Node' : 'Nodes'} Connected</span>
              </div>
            </div>
            <button
              onClick={() => setIsAddPrinterModalOpen(true)}
              className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors"
              title="Add Printer"
            >
              <PlusCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-2 border-b border-slate-800/60 flex justify-center">
          <button
            onClick={() => setIsAddPrinterModalOpen(true)}
            className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors"
            title="Add Printer"
          >
            <PlusCircle className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation list */}
      <div className="flex-1 overflow-y-auto px-2 py-3 custom-scrollbar space-y-4">
        {navGroups.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-1">
            {!sidebarCollapsed && (
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
                {group.title}
              </div>
            )}

            {group.items.map(item => {
              const isActive = currentRoute === item.route || (item.route !== '/dashboard' && currentRoute.startsWith(item.route));
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.route)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 relative ${
                    isActive
                      ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700/80 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80'
                  } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  
                  {!sidebarCollapsed && (
                    <span className="truncate flex-1 text-left">{item.label}</span>
                  )}

                  {!sidebarCollapsed && item.badge !== undefined && (
                    <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded border ${item.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                      {item.badge}
                    </span>
                  )}

                  {sidebarCollapsed && item.badge !== undefined && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Profile & Utilities */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/80 space-y-2">
        {!sidebarCollapsed && (
          <button
            onClick={() => setIsHelpModalOpen(true)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors border border-slate-800/60"
          >
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-cyan-400" />
              <span>Operations Guide</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500">⌘K</span>
          </button>
        )}

        {/* User Card */}
        <div className={`flex items-center gap-2 p-2 rounded-lg bg-slate-900/60 border border-slate-800/80 ${sidebarCollapsed ? 'justify-center p-1.5' : ''}`}>
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${currentUser.avatarColor}`}>
            {currentUser.name.split(' ').map(n => n[0]).join('')}
          </div>

          {!sidebarCollapsed && (
            <>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-200 truncate">
                  {currentUser.name}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  {currentUser.email}
                </div>
              </div>

              <button
                onClick={() => signOut()}
                className="p-1 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                title="Sign out of Fleet OS"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {sidebarCollapsed && (
          <button
            onClick={() => signOut()}
            className="w-full py-1 text-center text-slate-500 hover:text-rose-400"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5 mx-auto" />
          </button>
        )}

        {sidebarCollapsed && (
          <button
            onClick={toggleSidebar}
            className="w-full py-1 text-center text-slate-400 hover:text-slate-200"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4 mx-auto" />
          </button>
        )}
      </div>
    </aside>
  );
};
