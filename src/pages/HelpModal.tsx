import React from 'react';
import { useApp } from '../context/AppContext';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { 
  Keyboard, 
  Play, 
  Activity, 
  Video, 
  SlidersHorizontal, 
  Zap, 
  ShieldCheck,
  BookOpen
} from 'lucide-react';

export const HelpModal: React.FC = () => {
  const { isHelpModalOpen, setIsHelpModalOpen, triggerSimulatedAlert, triggerSimulatedJobComplete } = useApp();

  return (
    <Modal
      isOpen={isHelpModalOpen}
      onClose={() => setIsHelpModalOpen(false)}
      title="PrintPulse Pro — Operations Guide"
      subtitle="Fleet management cheat-sheet & live prototype simulation guide"
      maxWidth="xl"
    >
      <div className="space-y-4 text-xs text-slate-300">
        {/* Quick tour */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <BookOpen className="w-4 h-4" />
            <span>Interactive Prototype Highlights</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            PrintPulse Pro simulates an active multi-node print farm in real-time. Every 3 seconds, machine telemetry (nozzle temps, bed temps, layers, progress percentages, ETA) jitters and advances realistically.
          </p>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="space-y-2">
          <div className="font-mono text-slate-400 uppercase tracking-wider text-[11px] font-semibold flex items-center gap-1.5">
            <Keyboard className="w-3.5 h-3.5 text-cyan-400" />
            <span>Keyboard Shortcuts</span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
              <span>Global Command Palette</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-emerald-400">⌘K / Ctrl+K</kbd>
            </div>
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
              <span>Close Any Modal / Drawer</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">ESC</kbd>
            </div>
          </div>
        </div>

        {/* Interactive Simulation Triggers */}
        <div className="space-y-2">
          <div className="font-mono text-slate-400 uppercase tracking-wider text-[11px] font-semibold flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Interactive Simulator Triggers</span>
          </div>
          <p className="text-slate-400 text-xs">
            Test how the platform handles live factory incidents without waiting hours:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                triggerSimulatedAlert();
                setIsHelpModalOpen(false);
              }}
            >
              Trigger AI Spaghetti Anomaly
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                triggerSimulatedJobComplete();
                setIsHelpModalOpen(false);
              }}
            >
              Trigger Job Completion Event
            </Button>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-800">
          <Button variant="secondary" onClick={() => setIsHelpModalOpen(false)}>
            Close Guide
          </Button>
        </div>
      </div>
    </Modal>
  );
};
