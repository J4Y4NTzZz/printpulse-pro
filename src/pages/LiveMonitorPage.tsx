import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LiveCameraFeed } from '../components/camera/LiveCameraFeed';
import { Button } from '../components/common/Button';
import { 
  Video, 
  LayoutGrid, 
  Maximize2, 
  Moon, 
  Lightbulb, 
  Camera, 
  AlertOctagon, 
  Grid2X2, 
  Grid3X3,
  Sparkles,
  ShieldAlert,
  Radio
} from 'lucide-react';

export const LiveMonitorPage: React.FC = () => {
  const {
    printers,
    navigateTo,
    setSelectedPrinterId,
    triggerSimulatedAlert,
    emergencyStopAll,
    showToast
  } = useApp();

  const [layoutMode, setLayoutMode] = useState<'2x2' | '3x3' | '1x1'>('2x2');
  const [filterActiveOnly, setFilterActiveOnly] = useState(false);
  const [selectedFocusPrinterId, setSelectedFocusPrinterId] = useState<string | null>(null);

  const displayedPrinters = filterActiveOnly 
    ? printers.filter(p => p.status === 'printing' || p.status === 'attention')
    : printers;

  const focusPrinter = printers.find(p => p.id === selectedFocusPrinterId) || displayedPrinters[0];

  const handleCaptureAllSnapshots = () => {
    showToast({
      title: 'Batch Fleet Snapshot Captured',
      message: `Saved ${displayedPrinters.length} high-resolution camera frames to production archive.`,
      type: 'success'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Multi-Camera Surveillance Wall</span>
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-emerald-400">
              WebRTC Low Latency Stream
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Live Visual Factory Monitor
          </h1>
          <p className="text-xs text-slate-400">
            Real-time optical monitoring with AI computer-vision spaghetti detection and thermal overlays.
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center flex-wrap gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={Camera}
            onClick={handleCaptureAllSnapshots}
          >
            Capture Fleet Frames
          </Button>

          <Button
            variant="danger"
            size="sm"
            icon={AlertOctagon}
            onClick={() => emergencyStopAll()}
          >
            Emergency Stop
          </Button>
        </div>
      </div>

      {/* Grid Controls Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400">Layout:</span>
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <button
              onClick={() => setLayoutMode('1x1')}
              className={`p-1.5 rounded transition-colors text-xs font-mono flex items-center gap-1 ${
                layoutMode === '1x1' ? 'bg-slate-800 text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Single Focus"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">1x1 Focus</span>
            </button>

            <button
              onClick={() => setLayoutMode('2x2')}
              className={`p-1.5 rounded transition-colors text-xs font-mono flex items-center gap-1 ${
                layoutMode === '2x2' ? 'bg-slate-800 text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="2x2 Grid"
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">2x2 Grid</span>
            </button>

            <button
              onClick={() => setLayoutMode('3x3')}
              className={`p-1.5 rounded transition-colors text-xs font-mono flex items-center gap-1 ${
                layoutMode === '3x3' ? 'bg-slate-800 text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="3x3 Wall"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">3x3 Wall</span>
            </button>
          </div>

          <label className="flex items-center gap-2 ml-3 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filterActiveOnly}
              onChange={e => setFilterActiveOnly(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0"
            />
            <span>Active Machines Only ({printers.filter(p => p.status === 'printing').length})</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
            <span>AI Anomaly Guard: ENGAGED</span>
          </span>
        </div>
      </div>

      {/* Camera Grid View */}
      {layoutMode === '1x1' ? (
        <div className="space-y-4">
          {/* Focus Printer Picker */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
            {displayedPrinters.map(p => (
              <button
                key={p.id}
                onClick={() => setSelectedFocusPrinterId(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap border ${
                  focusPrinter.id === p.id
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.code} — {p.name}
              </button>
            ))}
          </div>

          <div className="max-w-4xl mx-auto">
            <LiveCameraFeed
              printer={focusPrinter}
              isExpanded={true}
              onToggleExpand={() => {
                setSelectedPrinterId(focusPrinter.id);
                navigateTo(`/printers/${focusPrinter.id}`);
              }}
            />
          </div>
        </div>
      ) : (
        <div className={`grid gap-4 ${
          layoutMode === '2x2'
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}>
          {displayedPrinters.map(printer => (
            <div key={printer.id} className="space-y-2">
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-semibold text-slate-200 truncate">
                  {printer.code} • {printer.name}
                </span>
                <span className="font-mono text-[10px] text-emerald-400 font-bold">
                  {printer.progressPercent}%
                </span>
              </div>

              <LiveCameraFeed
                printer={printer}
                onToggleExpand={() => {
                  setSelectedPrinterId(printer.id);
                  navigateTo(`/printers/${printer.id}`);
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
