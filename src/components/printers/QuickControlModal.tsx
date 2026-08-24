import React, { useState } from 'react';
import { Printer } from '../../types';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { 
  Pause, 
  Play, 
  Square, 
  RotateCcw, 
  Home, 
  Flame, 
  Snowflake, 
  AlertOctagon,
  CheckCircle2,
  Sliders,
  Thermometer
} from 'lucide-react';

interface QuickControlModalProps {
  printer: Printer | null;
  isOpen: boolean;
  onClose: () => void;
  defaultAction?: 'pause' | 'resume' | 'stop' | 'preheat' | 'home' | 'restart';
}

export const QuickControlModal: React.FC<QuickControlModalProps> = ({
  printer,
  isOpen,
  onClose,
  defaultAction = 'pause'
}) => {
  const {
    pausePrinter,
    resumePrinter,
    stopPrinter,
    restartPrinter,
    homePrinter,
    preheatPrinter,
    coolDownPrinter
  } = useApp();

  const [actionType, setActionType] = useState(defaultAction);
  const [reason, setReason] = useState('');
  const [customNozzle, setCustomNozzle] = useState(220);
  const [customBed, setCustomBed] = useState(60);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!printer) return null;

  const presets = [
    { label: 'PLA (220°C / 60°C)', nozzle: 220, bed: 60 },
    { label: 'PETG (245°C / 80°C)', nozzle: 245, bed: 80 },
    { label: 'ABS / ASA (260°C / 100°C)', nozzle: 260, bed: 100 },
    { label: 'PA-CF (285°C / 105°C)', nozzle: 285, bed: 105 },
    { label: 'TPU 95A (230°C / 45°C)', nozzle: 230, bed: 45 },
  ];

  const handleExecute = async () => {
    setIsProcessing(true);
    try {
      if (actionType === 'pause') {
        await pausePrinter(printer.id, reason);
      } else if (actionType === 'resume') {
        await resumePrinter(printer.id);
      } else if (actionType === 'stop') {
        await stopPrinter(printer.id, reason);
      } else if (actionType === 'restart') {
        await restartPrinter(printer.id);
      } else if (actionType === 'home') {
        await homePrinter(printer.id);
      } else if (actionType === 'preheat') {
        await preheatPrinter(printer.id, customNozzle, customBed);
      }
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Machine Command Console — ${printer.name}`}
      subtitle={`IP: ${printer.ipAddress} • Controller: ${printer.model}`}
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Command tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
          <button
            onClick={() => setActionType('pause')}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              actionType === 'pause' ? 'bg-slate-800 text-amber-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause</span>
          </button>
          <button
            onClick={() => setActionType('resume')}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              actionType === 'resume' ? 'bg-slate-800 text-emerald-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Resume</span>
          </button>
          <button
            onClick={() => setActionType('stop')}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              actionType === 'stop' ? 'bg-slate-800 text-rose-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>Stop Job</span>
          </button>
          <button
            onClick={() => setActionType('preheat')}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              actionType === 'preheat' ? 'bg-slate-800 text-cyan-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Preheat</span>
          </button>
          <button
            onClick={() => setActionType('home')}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              actionType === 'home' ? 'bg-slate-800 text-indigo-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home (G28)</span>
          </button>
          <button
            onClick={() => setActionType('restart')}
            className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              actionType === 'restart' ? 'bg-slate-800 text-purple-300 font-semibold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reboot Host</span>
          </button>
        </div>

        {/* Action Details & Form */}
        {actionType === 'pause' && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2.5">
            <div className="flex items-center gap-2 text-amber-300 font-semibold">
              <Pause className="w-4 h-4" />
              <span>Confirm Pause Machine</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              This will raise the Z-axis by 5mm, retract 2mm of filament, and park the toolhead in the purge bucket while maintaining hotend and bed temperatures.
            </p>
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Reason / Operator Note:</label>
              <input
                type="text"
                placeholder="e.g., Threaded brass insert inspection, color change..."
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-400 font-sans"
              />
            </div>
          </div>
        )}

        {actionType === 'resume' && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <Play className="w-4 h-4" />
              <span>Resume Active Job</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Toolhead will re-heat to target temperature, prime nozzle, and resume coordinate toolpath seamlessly at layer {printer.layerCurrent}.
            </p>
          </div>
        )}

        {actionType === 'stop' && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs space-y-2.5">
            <div className="flex items-center gap-2 text-rose-300 font-bold">
              <AlertOctagon className="w-4 h-4" />
              <span>CRITICAL: Abort Current Job</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Cancelling will immediately turn off hotend heaters, retract toolhead to home, and mark the active job as cancelled.
            </p>
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Cancellation Cause:</label>
              <input
                type="text"
                placeholder="e.g. First layer adhesion failure, defect detected..."
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-rose-400 font-sans"
              />
            </div>
          </div>
        )}

        {actionType === 'preheat' && (
          <div className="space-y-3">
            <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Select Preset Thermal Profile
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presets.map(p => (
                <button
                  key={p.label}
                  onClick={() => {
                    setCustomNozzle(p.nozzle);
                    setCustomBed(p.bed);
                  }}
                  className={`p-2.5 rounded-lg border text-left text-xs transition-colors ${
                    customNozzle === p.nozzle && customBed === p.bed
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-semibold'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="font-medium">{p.label}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                    Nozzle: {p.nozzle}°C • Bed: {p.bed}°C
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Target Nozzle (°C):</label>
                <input
                  type="number"
                  value={customNozzle}
                  onChange={e => setCustomNozzle(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Target Bed (°C):</label>
                <input
                  type="number"
                  value={customBed}
                  onChange={e => setCustomBed(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 font-mono text-xs focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {actionType === 'home' && (
          <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs space-y-2">
            <div className="flex items-center gap-2 text-indigo-300 font-semibold">
              <Home className="w-4 h-4" />
              <span>Home All Kinematic Axes</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Sends G28 to calibrate physical endstops on X, Y, and optical/loadcell probe on Z.
            </p>
          </div>
        )}

        {actionType === 'restart' && (
          <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30 text-xs space-y-2">
            <div className="flex items-center gap-2 text-purple-300 font-semibold">
              <RotateCcw className="w-4 h-4" />
              <span>Soft Reboot Host Controller</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Restarts the embedded Klipper/Marlin host daemon without interrupting chamber ventilation.
            </p>
          </div>
        )}

        {/* Footer buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
          <Button variant="ghost" onClick={onClose} disabled={isProcessing}>
            Cancel
          </Button>
          <Button
            variant={actionType === 'stop' ? 'danger' : actionType === 'pause' ? 'secondary' : 'primary'}
            onClick={handleExecute}
            isLoading={isProcessing}
          >
            Execute {actionType.toUpperCase()}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
