import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { PrinterCard } from '../components/printers/PrinterCard';
import { PrinterRow } from '../components/printers/PrinterRow';
import { Button } from '../components/common/Button';
import { Tabs } from '../components/common/Tabs';
import { 
  Printer, 
  Search, 
  LayoutGrid, 
  List, 
  Plus, 
  Flame, 
  Pause, 
  Play, 
  SlidersHorizontal,
  CheckSquare,
  Square,
  Snowflake,
  Loader2,
  Cpu,
  Radio
} from 'lucide-react';

export const PrintersPage: React.FC = () => {
  const {
    printers,
    printersLoading,
    currentWorkspace,
    setIsAddPrinterModalOpen,
    pausePrinter,
    preheatPrinter,
    showToast
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedPrinterIds, setSelectedPrinterIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'name' | 'progress' | 'health' | 'eta'>('progress');

  const statusCounts = useMemo(() => {
    return {
      all: printers.length,
      printing: printers.filter(p => p.status === 'printing').length,
      idle: printers.filter(p => p.status === 'idle').length,
      attention: printers.filter(p => p.status === 'attention' || p.status === 'paused').length,
      offline: printers.filter(p => p.status === 'offline').length
    };
  }, [printers]);

  const tabs = [
    { id: 'all', label: 'All Fleet', count: statusCounts.all },
    { id: 'printing', label: 'Printing', count: statusCounts.printing },
    { id: 'idle', label: 'Idle / Ready', count: statusCounts.idle },
    { id: 'attention', label: 'Attention', count: statusCounts.attention },
    { id: 'offline', label: 'Offline', count: statusCounts.offline },
  ];

  const filteredPrinters = useMemo(() => {
    return printers.filter(p => {
      // Status filter
      if (selectedStatus === 'printing' && p.status !== 'printing') return false;
      if (selectedStatus === 'idle' && p.status !== 'idle') return false;
      if (selectedStatus === 'attention' && p.status !== 'attention' && p.status !== 'paused') return false;
      if (selectedStatus === 'offline' && p.status !== 'offline') return false;

      // Brand filter
      if (selectedBrand !== 'all' && p.manufacturer !== selectedBrand) return false;

      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesModel = p.model.toLowerCase().includes(q);
        const matchesJob = (p.currentJobName || '').toLowerCase().includes(q);
        const matchesLocation = p.location.toLowerCase().includes(q);
        const matchesIp = p.ipAddress.toLowerCase().includes(q);
        if (!matchesName && !matchesModel && !matchesJob && !matchesLocation && !matchesIp) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'progress') return b.progressPercent - a.progressPercent;
      if (sortBy === 'health') return b.healthScore - a.healthScore;
      if (sortBy === 'eta') return a.etaMinutesRemaining - b.etaMinutesRemaining;
      return a.name.localeCompare(b.name);
    });
  }, [printers, selectedStatus, selectedBrand, searchQuery, sortBy]);

  const handleSelectAll = () => {
    if (selectedPrinterIds.length === filteredPrinters.length) {
      setSelectedPrinterIds([]);
    } else {
      setSelectedPrinterIds(filteredPrinters.map(p => p.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedPrinterIds.includes(id)) {
      setSelectedPrinterIds(prev => prev.filter(item => item !== id));
    } else {
      setSelectedPrinterIds(prev => [...prev, id]);
    }
  };

  const handleBatchPreheat = () => {
    selectedPrinterIds.forEach(id => preheatPrinter(id, 220, 60));
    showToast({
      title: 'Batch Preheat Sent',
      message: `Dispatched 220°C / 60°C target to ${selectedPrinterIds.length} machines.`,
      type: 'info'
    });
    setSelectedPrinterIds([]);
  };

  const handleBatchPause = () => {
    selectedPrinterIds.forEach(id => pausePrinter(id, 'Batch operator pause command'));
    showToast({
      title: 'Batch Pause Dispatched',
      message: `Paused ${selectedPrinterIds.length} printers.`,
      type: 'warning'
    });
    setSelectedPrinterIds([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Printer Fleet Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time telemetry, remote g-code orchestration, and thermal control.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => setIsAddPrinterModalOpen(true)}
          >
            Connect New Printer
          </Button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <Tabs
          tabs={tabs}
          activeTab={selectedStatus}
          onChange={setSelectedStatus}
          size="sm"
        />

        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by name, model, IP..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Brand select */}
          <select
            value={selectedBrand}
            onChange={e => setSelectedBrand(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Brands</option>
            <option value="Bambu Lab">Bambu Lab</option>
            <option value="Prusa Research">Prusa</option>
            <option value="Voron Design">Voron</option>
            <option value="Creality">Creality</option>
          </select>

          {/* View Toggle */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'grid' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded transition-colors ${
                viewMode === 'table' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Batch Selection Action Bar (when selected) */}
      {selectedPrinterIds.length > 0 && (
        <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/30 flex items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs text-slate-200">
            <span className="font-bold text-emerald-400 font-mono">
              {selectedPrinterIds.length}
            </span>
            <span>printers selected</span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="xs" icon={Flame} onClick={handleBatchPreheat}>
              Preheat (220°/60°)
            </Button>
            <Button variant="secondary" size="xs" icon={Pause} onClick={handleBatchPause}>
              Pause Selected
            </Button>
            <Button variant="ghost" size="xs" onClick={() => setSelectedPrinterIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Content Rendering */}
      {printersLoading ? (
        <div className="py-20 text-center bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
          <div className="text-sm font-mono text-slate-300">Loading fleet telemetry...</div>
          <p className="text-xs text-slate-500 font-mono">Syncing printer states from {currentWorkspace?.name}</p>
        </div>
      ) : printers.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 max-w-lg mx-auto my-6">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto mb-4 shadow-lg shadow-emerald-950/40">
            <Printer className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-100 font-sans">No Printers in Workspace</h3>
          <p className="text-xs text-slate-400 mt-2 mb-6 leading-relaxed">
            There are currently no 3D printers enrolled in <span className="text-slate-200 font-medium">{currentWorkspace?.name}</span>. Add your first printer to begin real-time telemetry, thermal management, and production dispatch.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant="primary"
              size="md"
              icon={Plus}
              onClick={() => setIsAddPrinterModalOpen(true)}
            >
              Add First Printer
            </Button>
          </div>
        </div>
      ) : filteredPrinters.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8">
          <Printer className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No Matching Printers Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
            No machines match the selected status filters or search query &ldquo;{searchQuery}&rdquo;.
          </p>
          <Button variant="secondary" size="sm" onClick={() => { setSearchQuery(''); setSelectedStatus('all'); }}>
            Reset Filters
          </Button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPrinters.map(printer => (
            <PrinterCard key={printer.id} printer={printer} />
          ))}
        </div>
      ) : (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4 font-semibold">Machine / Model</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Active Job & Progress</th>
                  <th className="py-3 px-4 font-semibold">Material</th>
                  <th className="py-3 px-4 font-semibold">Thermal State</th>
                  <th className="py-3 px-4 font-semibold">ETA</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrinters.map(printer => (
                  <PrinterRow key={printer.id} printer={printer} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
