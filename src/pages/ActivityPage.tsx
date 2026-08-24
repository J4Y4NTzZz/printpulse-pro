import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { StatusBadge } from '../components/common/Badge';
import { Search, Filter, RefreshCw } from 'lucide-react';

export const ActivityPage: React.FC = () => {
  const { activityLogs, loadWorkspaceEvents, currentWorkspace } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'printers' | 'jobs' | 'errors' | 'warnings'>('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (currentWorkspace?.id && loadWorkspaceEvents) {
      setIsRefreshing(true);
      await loadWorkspaceEvents(currentWorkspace.id);
      setIsRefreshing(false);
    }
  };

  const filteredLogs = useMemo(() => {
    return activityLogs.filter(log => {
      // Category filter
      if (categoryFilter === 'printers') {
        const isPrinterEvent = 
          log.type === 'command_sent' || 
          log.type === 'printer_alert' || 
          log.type === 'maintenance' ||
          (log.message && (log.message.toLowerCase().includes('connect') || log.message.toLowerCase().includes('printer') || log.message.toLowerCase().includes('offline')));
        if (!isPrinterEvent) return false;
      } else if (categoryFilter === 'jobs') {
        const isJobEvent = 
          log.type === 'print_start' || 
          log.type === 'print_complete' || 
          log.type === 'print_paused' || 
          log.type === 'print_failed' ||
          (log.message && (log.message.toLowerCase().includes('job') || log.message.toLowerCase().includes('print')));
        if (!isJobEvent) return false;
      } else if (categoryFilter === 'errors') {
        const isError = log.severity === 'error' || log.severity === 'critical' || log.severity === 'danger' || log.type === 'print_failed';
        if (!isError) return false;
      } else if (categoryFilter === 'warnings') {
        const isWarning = log.severity === 'warning' || log.type === 'print_paused';
        if (!isWarning) return false;
      }

      // Severity filter
      if (severityFilter !== 'all') {
        if (severityFilter === 'error' && (log.severity === 'error' || log.severity === 'danger' || log.severity === 'critical')) {
          // match
        } else if (log.severity !== severityFilter) {
          return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (log.message && log.message.toLowerCase().includes(q)) || 
          (log.details && log.details.toLowerCase().includes(q)) || 
          (log.printerName && log.printerName.toLowerCase().includes(q)) ||
          (log.userName && log.userName.toLowerCase().includes(q)) ||
          (log.timestamp && log.timestamp.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [activityLogs, categoryFilter, severityFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm shadow-lg">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Security & Operational Audit Trail
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Realtime event timeline of fleet state transitions, print dispatches, and operational alerts.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Filter */}
          <div className="flex items-center gap-1 bg-slate-950/80 border border-slate-800 rounded-xl p-1">
            {(['all', 'printers', 'jobs', 'errors', 'warnings'] as const).map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all ${
                  categoryFilter === cat
                    ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat === 'all' ? 'All Events' : cat === 'jobs' ? 'Print Jobs' : cat}
              </button>
            ))}
          </div>

          {/* Severity Dropdown */}
          <select
            value={severityFilter}
            onChange={e => setSeverityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none transition-colors"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
            <option value="critical">Critical</option>
          </select>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search audit trail..."
              className="bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors w-40 sm:w-48"
            />
          </div>

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1.5 text-slate-400 hover:text-slate-200 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl transition-colors disabled:opacity-50"
            title="Refresh Timeline"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-semibold">Timestamp</th>
                <th className="py-3 px-4 font-semibold">Severity</th>
                <th className="py-3 px-4 font-semibold">Action / Event</th>
                <th className="py-3 px-4 font-semibold">Details / Description</th>
                <th className="py-3 px-4 font-semibold">Target Machine</th>
                <th className="py-3 px-4 font-semibold text-right">Operator</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-500 font-sans">
                    No operational events recorded for the current filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="border-b border-slate-800/80 hover:bg-slate-800/40 transition-colors text-xs font-mono">
                    <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={log.severity} size="xs" />
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-200 whitespace-nowrap">
                      {log.message}
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-sans max-w-md truncate">
                      {log.details || '—'}
                    </td>
                    <td className="py-3 px-4 text-emerald-400 whitespace-nowrap">
                      {log.printerName || '—'}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400 whitespace-nowrap">
                      {log.userName}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
