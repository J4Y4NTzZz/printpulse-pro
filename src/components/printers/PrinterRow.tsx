import React, { useState } from 'react';
import { Printer } from '../../types';
import { useApp } from '../../context/AppContext';
import { StatusBadge } from '../common/Badge';
import { QuickControlModal } from './QuickControlModal';
import { 
  Video, 
  Play, 
  Pause, 
  Flame, 
  ChevronRight, 
  MoreHorizontal 
} from 'lucide-react';

interface PrinterRowProps {
  printer: Printer;
}

export const PrinterRow: React.FC<PrinterRowProps> = ({ printer }) => {
  const { navigateTo, setSelectedPrinterId, resumePrinter } = useApp();
  const [isControlModalOpen, setIsControlModalOpen] = useState(false);
  const [defaultAction, setDefaultAction] = useState<'pause' | 'resume' | 'stop' | 'preheat'>('pause');

  const isPrinting = printer.status === 'printing';
  const isPaused = printer.status === 'paused';
  const isIdle = printer.status === 'idle';

  const handleOpen = () => {
    setSelectedPrinterId(printer.id);
    navigateTo(`/printers/${printer.id}`);
  };

  const handleAction = (e: React.MouseEvent, action: 'pause' | 'resume' | 'stop' | 'preheat') => {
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
      <tr
        onClick={handleOpen}
        className="border-b border-slate-800/80 hover:bg-slate-800/40 cursor-pointer transition-colors text-xs select-none"
      >
        {/* Machine Name & Model */}
        <td className="py-3.5 px-4">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">
              <span className={`w-1.5 h-1.5 rounded-full ${isPrinting ? 'bg-emerald-400' : isIdle ? 'bg-slate-400' : 'bg-amber-400'}`} />
            </div>
            <div>
              <div className="font-semibold text-slate-100">{printer.name}</div>
              <div className="text-[11px] font-mono text-slate-400">{printer.model} • {printer.ipAddress}</div>
            </div>
          </div>
        </td>

        {/* Status */}
        <td className="py-3.5 px-4">
          <StatusBadge status={printer.status} pulse={isPrinting} size="xs" />
        </td>

        {/* Active Job & Progress */}
        <td className="py-3.5 px-4 min-w-[200px]">
          {printer.currentJobName ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200 truncate max-w-[150px]">
                  {printer.currentJobName}
                </span>
                <span className="font-mono text-emerald-400 font-bold">
                  {printer.progressPercent}%
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full"
                  style={{ width: `${printer.progressPercent}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="text-slate-500 font-mono text-[11px]">Ready / Available</span>
          )}
        </td>

        {/* Material */}
        <td className="py-3.5 px-4">
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full border border-slate-700 shrink-0"
              style={{ backgroundColor: printer.materialLoaded.colorHex }}
            />
            <span className="font-mono text-slate-300 text-[11px]">{printer.materialLoaded.type}</span>
          </div>
        </td>

        {/* Temperatures */}
        <td className="py-3.5 px-4 font-mono">
          <div className="flex items-center gap-3 text-[11px]">
            <span>N: <b className="text-amber-400">{printer.temperatures.nozzle}°C</b></span>
            <span>B: <b className="text-amber-300">{printer.temperatures.bed}°C</b></span>
          </div>
        </td>

        {/* ETA */}
        <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
          {printer.etaMinutesRemaining > 0 
            ? `${Math.floor(printer.etaMinutesRemaining / 60)}h ${printer.etaMinutesRemaining % 60}m`
            : '—'}
        </td>

        {/* Actions */}
        <td className="py-3.5 px-4 text-right">
          <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
            {isPrinting && (
              <button
                onClick={e => handleAction(e, 'pause')}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 transition-colors"
                title="Pause"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            )}

            {isPaused && (
              <button
                onClick={e => handleAction(e, 'resume')}
                className="p-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 transition-colors"
                title="Resume"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            )}

            {isIdle && (
              <button
                onClick={e => handleAction(e, 'preheat')}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 transition-colors"
                title="Preheat"
              >
                <Flame className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => {
                setSelectedPrinterId(printer.id);
                navigateTo('/monitor');
              }}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
              title="Camera"
            >
              <Video className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleOpen}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-emerald-400 transition-colors"
              title="Open console"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </td>
      </tr>

      <QuickControlModal
        printer={printer}
        isOpen={isControlModalOpen}
        onClose={() => setIsControlModalOpen(false)}
        defaultAction={defaultAction}
      />
    </>
  );
};
