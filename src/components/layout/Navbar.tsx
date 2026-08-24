import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Radio,
  ChevronDown,
  Layers,
  Wrench,
  Box,
  Plus,
  HelpCircle,
  Menu,
  ShieldCheck,
  Check
} from 'lucide-react';
import { Button } from '../common/Button';

export const Navbar: React.FC = () => {
  const {
    workspace,
    workspacesList,
    switchWorkspace,
    printers,
    activeJobs,
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    navigateTo,
    setIsCommandPaletteOpen,
    setIsAddPrinterModalOpen,
    setIsHelpModalOpen,
    sidebarCollapsed,
    toggleSidebar
  } = useApp();

  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);

  const workspaceRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (workspaceRef.current && !workspaceRef.current.contains(e.target as Node)) {
        setIsWorkspaceMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const onlinePrinters = printers.filter(p => p.status !== 'offline').length;
  const printingPrinters = printers.filter(p => p.status === 'printing').length;
  const attentionPrinters = printers.filter(p => p.status === 'attention' || p.status === 'paused').length;

  return (
    <header className="sticky top-0 z-20 h-16 bg-slate-950/90 border-b border-slate-800/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 select-none">
      {/* Left side: Hamburger + Workspace Switcher */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg md:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Workspace Dropdown */}
        <div className="relative" ref={workspaceRef}>
          <button
            onClick={() => setIsWorkspaceMenuOpen(prev => !prev)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-left"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-200 font-sans leading-none">
                {workspace.name}
              </span>
              <span className="text-[10px] font-mono text-slate-400 mt-0.5 leading-none">
                {workspace.industry}
              </span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isWorkspaceMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isWorkspaceMenuOpen && (
            <div className="absolute top-full left-0 mt-1.5 w-64 bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl z-50 p-1.5 animate-fadeIn">
              <div className="px-2 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-800">
                Workspaces ({workspacesList.length})
              </div>
              <div className="space-y-1 mt-1">
                {workspacesList.map(ws => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      switchWorkspace(ws.id);
                      setIsWorkspaceMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                      ws.name === workspace.name
                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-medium">{ws.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{ws.printersCount} Printers • {ws.industry}</div>
                    </div>
                    {ws.name === workspace.name && (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Global Connection Badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-emerald-400 font-semibold uppercase tracking-wider">
            ALL SYSTEMS OPERATIONAL
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-400">
            {printingPrinters} Printing • {onlinePrinters}/{printers.length} Online
          </span>
          {attentionPrinters > 0 && (
            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
              {attentionPrinters} ATTN
            </span>
          )}
        </div>
      </div>

      {/* Middle: Global Search Bar trigger (⌘K) */}
      <div className="flex-1 max-w-md hidden sm:block mx-4">
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all text-slate-400 group"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <Search className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
            <span className="text-slate-400 group-hover:text-slate-200">
              Search fleet, jobs, materials, or run commands...
            </span>
          </div>
          <kbd className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Quick actions, Notifications, Help */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg sm:hidden"
          title="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Add Printer Shortcut */}
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          onClick={() => setIsAddPrinterModalOpen(true)}
          className="hidden sm:inline-flex"
        >
          Add Printer
        </Button>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifMenuOpen(prev => !prev)}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg relative transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-slate-950 animate-pulse" />
            )}
          </button>

          {isNotifMenuOpen && (
            <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl z-50 overflow-hidden animate-fadeIn">
              <div className="p-3 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-100">Notifications</span>
                  {unreadNotificationCount > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                      {unreadNotificationCount} unread
                    </span>
                  )}
                </div>
                {unreadNotificationCount > 0 && (
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto p-2 custom-scrollbar space-y-1.5">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    No active notifications.
                  </div>
                ) : (
                  notifications.map(n => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationAsRead(n.id);
                        if (n.linkRoute) {
                          navigateTo(n.linkRoute);
                          setIsNotifMenuOpen(false);
                        }
                      }}
                      className={`p-2.5 rounded-lg text-xs cursor-pointer transition-colors border ${
                        !n.read
                          ? 'bg-slate-800/80 border-slate-700/80 text-slate-200'
                          : 'bg-slate-900/40 border-transparent text-slate-400 hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-slate-200">{n.title}</span>
                        <span className="text-[10px] font-mono text-slate-500">{n.relativeTime}</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Operations Help */}
        <button
          onClick={() => setIsHelpModalOpen(true)}
          className="p-2 text-slate-400 hover:text-cyan-300 hover:bg-slate-900 rounded-lg transition-colors"
          title="Operations Guide"
        >
          <HelpCircle className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
