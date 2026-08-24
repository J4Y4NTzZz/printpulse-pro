import React, { useState } from 'react';
import { Printer } from '../../types';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../common/Badge';
import { QuickControlModal } from './QuickControlModal';
import { 
  Thermometer, 
  Clock, 
  Video, 
  Play, 
  Pause, 
  Square, 
  ExternalLink, 
  Layers, 
  Box, 
  Heart,
  ChevronRight,
  Flame,
  AlertTriangle
} from 'lucide-react';

interface PrinterCardProps {
  printer: Printer;
  compact?: boolean;
}

export const PrinterCard: React.FC<PrinterCardProps> = ({ printer, compact = false }) => {
  const { navigateTo, setSelectedPrinterId, resumePrinter } = useApp();
  const [isControlModalOpen, setIsControlModalOpen] = useState(false);
  const [defaultAction, setDefaultAction] = useState<'pause' | 'resume' | 'stop' | 'preheat'>('pause');

  const isPrinting = printer.status === 'printing';
  const isPaused = printer.status === 'paused';
  const isAttention = printer.status === 'attention';
  const isIdle = printer.status === 'idle';

  const handleOpenDetail = () => {
    setSelectedPrinterId(printer.id);
    navigateTo(`/printers/${printer.id}`);
  };

  const handleActionClick = (e: React.MouseEvent, action: 'pause' | 'resume' | 'stop' | 'preheat') => {
    e.stopPropagation();
    if (action === 'resume') {
      resumePrinter(printer.id);
    } else {
      setDefaultAction(action);
      setIsControlModalOpen(true);
    }
  };

  return (
    <>
      <div
        id={`printer-card-${printer.id}`}
        onClick={handleOpenDetail}
        className={`bg-slate-900/95 border rounded-xl p-4 transition-all duration-150 relative overflow-hidden group cursor-pointer ${
          isAttention
            ? 'border-amber-500/40 bg-amber-950/10 shadow-lg shadow-amber-950/20'
            : isPrinting
            ? 'border-slate-800 hover:border-slate-700 hover:bg-slate-900 shadow-md shadow-black/40'
            : 'border-slate-800/80 hover:border-slate-700/80 hover:bg-slate-900/80'
        }`}
      >
        {/* Top Machine Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-100 truncate group-hover:text-emerald-400 transition-colors">
                {printer.name}
              </h3>
              <span className="text-[10px] font-mono font-medium px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700 text-slate-400">
                {printer.code}
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5 font-mono">
              {printer.model} • {printer.location.split('-')[0]}
            </p>
          </div>

          <StatusBadge status={printer.status} pulse={isPrinting} size="sm" />
        </div>

        {/* Attention Banner if needed */}
        {printer.statusMessage && (isAttention || isPaused) && (
          <div className="mb-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
            <span className="leading-snug text-[11px]">{printer.statusMessage}</span>
          </div>
        )}

        {/* Active Job Information */}
        {printer.currentJobName ? (
          <div className="space-y-2 mb-3 bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200 truncate pr-2">
                {printer.currentJobName}
              </span>
              <span className="font-mono text-emerald-400 font-bold shrink-0">
                {printer.progressPercent}%
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isAttention
                    ? 'bg-amber-400'
                    : isPaused
                    ? 'bg-slate-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${printer.progressPercent}%` }}
              />
            </div>

            {/* Sub stats */}
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-0.5">
              <span className="flex items-center gap-1">
                <Layers className="w-3 h-3 text-slate-500" />
                <span>Layer {printer.layerCurrent}/{printer.layerTotal}</span>
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-500" />
                <span>ETA {Math.floor(printer.etaMinutesRemaining / 60)}h {printer.etaMinutesRemaining % 60}m</span>
              </span>
            </div>
          </div>
        ) : (
          <div className="mb-3 p-3 rounded-lg bg-slate-950/40 border border-slate-800/50 text-center text-xs text-slate-400 font-mono">
            {printer.status === 'offline' ? 'Node offline • Inactive' : 'Ready for job queue dispatch'}
          </div>
        )}

        {/* Telemetry & Loaded Spool Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-3">
          {/* Temperatures */}
          <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800/60 flex items-center justify-between">
            <span className="text-slate-500 text-[10px] uppercase">Nozzle</span>
            <span className={`font-semibold ${printer.temperatures.nozzle > 50 ? 'text-amber-400' : 'text-slate-300'}`}>
              {printer.temperatures.nozzle}°C
            </span>
          </div>

          <div className="p-2 rounded-lg bg-slate-950/40 border border-slate-800/60 flex items-center justify-between">
            <span className="text-slate-500 text-[10px] uppercase">Bed</span>
            <span className={`font-semibold ${printer.temperatures.bed > 40 ? 'text-amber-300' : 'text-slate-300'}`}>
              {printer.temperatures.bed}°C
            </span>
          </div>
        </div>

        {/* Material & Health Bar */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/60">
          {/* Material */}
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full border border-slate-700 shrink-0"
              style={{ backgroundColor: printer.materialLoaded.colorHex }}
            />
            <span className="text-[11px] font-mono text-slate-300 truncate max-w-[130px]">
              {printer.materialLoaded.type}
            </span>
          </div>

          {/* Health Score */}
          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400">
            <Heart className={`w-3 h-3 ${printer.healthScore > 90 ? 'text-emerald-400' : 'text-amber-400'}`} />
            <span>{printer.healthScore}%</span>
          </div>
        </div>

        {/* Quick Action Footer */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            {isPrinting && (
              <button
                onClick={e => handleActionClick(e, 'pause')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
                title="Pause Job"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            )}

            {isPaused && (
              <button
                onClick={e => handleActionClick(e, 'resume')}
                className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-colors"
                title="Resume Job"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            )}

            {isIdle && (
              <button
                onClick={e => handleActionClick(e, 'preheat')}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 border border-slate-700 transition-colors"
                title="Preheat"
              >
                <Flame className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={e => {
                e.stopPropagation();
                setSelectedPrinterId(printer.id);
                navigateTo('/monitor');
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border border-slate-700 transition-colors"
              title="View Live Camera Feed"
            >
              <Video className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={handleOpenDetail}
            className="flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <span>Open Console</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <QuickControlModal
        printer={printer}
        isOpen={isControlModalOpen}
        onClose={() => setIsControlModalOpen(false)}
        defaultAction={defaultAction}
      />
    </>
  );
};
