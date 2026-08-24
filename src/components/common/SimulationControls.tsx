import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Activity, 
  Play, 
  Pause, 
  Zap, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Sparkles,
  RefreshCw,
  Flame,
  AlertTriangle
} from 'lucide-react';
import { Button } from './Button';

export const SimulationControls: React.FC = () => {
  const {
    isSimulationLive,
    setIsSimulationLive,
    simulationSpeedMultiplier,
    setSimulationSpeedMultiplier,
    triggerSimulatedAlert,
    triggerSimulatedJobComplete,
    showToast
  } = useApp();

  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="fixed bottom-4 left-4 z-40">
      <div className="bg-slate-900/95 border border-slate-700/80 rounded-xl shadow-2xl backdrop-blur-md overflow-hidden transition-all duration-200">
        {/* Collapsed bar */}
        <div 
          onClick={() => setIsExpanded(prev => !prev)}
          className="px-3 py-2 flex items-center gap-2.5 cursor-pointer hover:bg-slate-800/80 select-none"
        >
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              {isSimulationLive && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${isSimulationLive ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300 font-semibold flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-400" />
              <span>Engine {isSimulationLive ? 'LIVE' : 'PAUSED'}</span>
            </span>
          </div>

          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            {simulationSpeedMultiplier}x
          </span>

          <button className="text-slate-400 hover:text-slate-200">
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Expanded simulation control drawer */}
        {isExpanded && (
          <div className="p-3 border-t border-slate-800 bg-slate-950/60 space-y-2.5 w-72">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Telemetry Stream:</span>
              <button
                onClick={() => {
                  setIsSimulationLive(!isSimulationLive);
                  showToast({
                    title: isSimulationLive ? 'Simulation Paused' : 'Simulation Resumed',
                    message: isSimulationLive ? 'Telemetry ticks paused.' : 'Live jitter & progress resumed.',
                    type: 'info',
                    durationMs: 2000
                  });
                }}
                className={`px-2 py-1 rounded text-xs font-mono font-medium flex items-center gap-1 border transition-colors ${
                  isSimulationLive
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isSimulationLive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isSimulationLive ? 'Active' : 'Paused'}</span>
              </button>
            </div>

            {/* Speed multipliers */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Ticker Speed:</span>
              <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg border border-slate-700">
                {[1, 2, 5].map(speed => (
                  <button
                    key={speed}
                    onClick={() => setSimulationSpeedMultiplier(speed)}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded font-medium transition-colors ${
                      simulationSpeedMultiplier === speed
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* Trigger event buttons */}
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
                Simulate Real-World Triggers
              </span>

              <button
                onClick={() => {
                  triggerSimulatedAlert();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>AI Vision Anomaly</span>
                </span>
                <span className="text-[10px] font-mono text-rose-400">Trigger</span>
              </button>

              <button
                onClick={() => {
                  triggerSimulatedJobComplete();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Complete Active Job</span>
                </span>
                <span className="text-[10px] font-mono text-emerald-400">Trigger</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
