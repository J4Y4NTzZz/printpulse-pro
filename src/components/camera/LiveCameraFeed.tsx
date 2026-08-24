import React, { useState, useEffect } from 'react';
import { Printer } from '../../types';
import { useApp } from '../../context/AppContext';
import { 
  Video, 
  Moon, 
  Sun, 
  Lightbulb, 
  Camera, 
  Maximize2, 
  RefreshCw, 
  Play, 
  Pause, 
  ShieldAlert, 
  Scan, 
  Eye, 
  Crosshair,
  Wifi,
  Sparkles
} from 'lucide-react';
import { Button } from '../common/Button';

interface LiveCameraFeedProps {
  printer: Printer;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  showControls?: boolean;
  className?: string;
}

export const LiveCameraFeed: React.FC<LiveCameraFeedProps> = ({
  printer,
  isExpanded = false,
  onToggleExpand,
  showControls = true,
  className = ''
}) => {
  const { togglePrinterLed, togglePrinterNightVision, showToast } = useApp();
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [toolheadPos, setToolheadPos] = useState({ x: 50, y: 50 });
  const [showAiOverlay, setShowAiOverlay] = useState(true);

  // Live clock in HUD
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Animate simulated toolhead movement across the print bed
  useEffect(() => {
    if (!isPlaying || printer.status !== 'printing') return;

    const moveInterval = setInterval(() => {
      setToolheadPos({
        x: 35 + Math.sin(Date.now() / 400) * 25 + Math.cos(Date.now() / 600) * 15,
        y: 40 + Math.cos(Date.now() / 500) * 20 + Math.sin(Date.now() / 300) * 10
      });
    }, 100);

    return () => clearInterval(moveInterval);
  }, [isPlaying, printer.status]);

  const isPrinting = printer.status === 'printing';
  const isNight = printer.cameraFeed.isNightVision;
  const isLedOn = printer.cameraFeed.isLedOn;
  const isSpaghetti = printer.cameraFeed.isSpaghettiDetected || printer.status === 'attention';

  const takeSnapshot = () => {
    showToast({
      title: 'Snapshot Captured',
      message: `Saved high-res 1080p frame from ${printer.cameraFeed.label}.`,
      type: 'success',
      durationMs: 2500
    });
  };

  return (
    <div
      className={`relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col group select-none ${className} ${
        isNight ? 'brightness-90 contrast-125' : ''
      }`}
    >
      {/* Viewport Canvas container */}
      <div className="relative w-full aspect-video bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center overflow-hidden">
        {/* Background Chamber Simulation */}
        <div 
          className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
          style={{
            background: isNight
              ? 'radial-gradient(circle at 50% 40%, rgba(13, 148, 136, 0.15) 0%, rgba(2, 6, 23, 0.95) 75%)'
              : isLedOn
              ? 'radial-gradient(circle at 50% 40%, rgba(241, 245, 249, 0.12) 0%, rgba(15, 23, 42, 0.85) 70%)'
              : 'radial-gradient(circle at 50% 40%, rgba(15, 23, 42, 0.4) 0%, rgba(2, 6, 23, 0.95) 80%)'
          }}
        />

        {/* 3D Print Machine Internal Perspective Illustration (SVG) */}
        <svg
          viewBox="0 0 400 240"
          className="w-full h-full object-contain pointer-events-none"
        >
          {/* Chamber Gantry Frame */}
          <rect x="20" y="15" width="360" height="210" rx="6" fill="none" stroke="#1e293b" strokeWidth="2" />
          <line x1="20" y1="50" x2="380" y2="50" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="20" y1="190" x2="380" y2="190" stroke="#334155" strokeWidth="1.5" />

          {/* Heated Build Plate with Grid */}
          <polygon
            points="70,185 330,185 360,210 40,210"
            fill="#0f172a"
            stroke={isPrinting ? '#10b981' : '#475569'}
            strokeWidth="1.5"
            opacity="0.9"
          />
          {/* Build plate grid lines */}
          <line x1="120" y1="185" x2="100" y2="210" stroke="#1e293b" strokeWidth="1" />
          <line x1="200" y1="185" x2="200" y2="210" stroke="#1e293b" strokeWidth="1" />
          <line x1="280" y1="185" x2="300" y2="210" stroke="#1e293b" strokeWidth="1" />

          {/* 3D Printed Object Geometry (Grows with progressPercent) */}
          {isPrinting || printer.status === 'paused' ? (
            <g>
              {/* Part base shadow */}
              <ellipse cx="200" cy="188" rx="60" ry="12" fill="#020617" opacity="0.6" />

              {/* Part layers body */}
              <path
                d={`M 150,186 L 250,186 L 240,${186 - (printer.progressPercent * 0.85)} L 160,${186 - (printer.progressPercent * 0.85)} Z`}
                fill={printer.materialLoaded?.colorHex || '#10b981'}
                stroke="#38bdf8"
                strokeWidth="1"
                opacity="0.9"
              />

              {/* Current Top Layer Infill Lines */}
              <ellipse
                cx="200"
                cy={186 - (printer.progressPercent * 0.85)}
                rx={40 - (printer.progressPercent * 0.1)}
                ry="8"
                fill={printer.materialLoaded?.colorHex || '#10b981'}
                stroke={isPrinting ? '#34d399' : '#94a3b8'}
                strokeWidth="1.5"
              />
            </g>
          ) : printer.status === 'idle' ? (
            <g>
              <text x="200" y="160" textAnchor="middle" fill="#64748b" fontSize="11" fontFamily="monospace">
                [ BUILD PLATE CLEARED · READY ]
              </text>
            </g>
          ) : (
            <g>
              <text x="200" y="160" textAnchor="middle" fill="#f43f5e" fontSize="11" fontFamily="monospace">
                [ MACHINE OFFLINE / STANDBY ]
              </text>
            </g>
          )}

          {/* Moving Toolhead & Nozzle */}
          {isPrinting && (
            <g transform={`translate(${toolheadPos.x * 2.8}, ${120 - (printer.progressPercent * 0.65)})`}>
              {/* Toolhead Extruder Body */}
              <rect x="-16" y="-30" width="32" height="24" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
              {/* Hotend heatsink */}
              <rect x="-6" y="-6" width="12" height="8" fill="#334155" />
              {/* Glowing Brass Nozzle Tip */}
              <polygon points="0,6 -4,-1 4,-1" fill="#f59e0b" filter="drop-shadow(0 0 4px #fbbf24)" />
              {/* Laser crosshair / Nozzle spotlight */}
              {isLedOn && (
                <line x1="0" y1="6" x2="0" y2="18" stroke="#10b981" strokeWidth="1" strokeDasharray="2 2" opacity="0.6" />
              )}
            </g>
          )}

          {/* AI Anomaly Vision Bounding Box */}
          {showAiOverlay && isSpaghetti && (
            <g>
              <rect x="140" y="90" width="120" height="90" fill="rgba(244, 63, 94, 0.15)" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="4 2" />
              <text x="145" y="84" fill="#f43f5e" fontSize="9" fontFamily="monospace" fontWeight="bold">
                ⚠️ ANOMALY DETECTED: LAYER SHIFT (94%)
              </text>
            </g>
          )}
        </svg>

        {/* Top HUD Overlay */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700/80 text-[10px] font-mono font-bold text-slate-200">
              <span className="relative flex h-2 w-2">
                {isPrinting && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75" />}
                <span className={`relative inline-flex rounded-full h-2 w-2 ${isPrinting ? 'bg-rose-500' : 'bg-slate-400'}`} />
              </span>
              <span>{isPrinting ? 'LIVE 1080P' : 'STANDBY'}</span>
            </span>

            <span className="px-2 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[10px] font-mono text-emerald-400">
              {printer.cameraFeed.fps} FPS
            </span>

            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[10px] font-mono text-slate-300">
              {printer.code}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[10px] font-mono text-slate-400">
              {currentTime}
            </span>
            <span className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[10px] font-mono text-emerald-400">
              <Wifi className="w-3 h-3 text-emerald-400" />
              <span>99.4%</span>
            </span>
          </div>
        </div>

        {/* Bottom HUD: Telemetry overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between pointer-events-none">
          <div className="bg-slate-950/90 border border-slate-800/90 rounded-lg p-2 text-[11px] font-mono space-y-0.5">
            <div className="text-slate-200 font-bold text-xs truncate max-w-[200px]">
              {printer.currentJobName || printer.name}
            </div>
            {isPrinting && (
              <div className="flex items-center gap-3 text-slate-400">
                <span className="text-emerald-400 font-semibold">{printer.progressPercent}%</span>
                <span>Layer {printer.layerCurrent}/{printer.layerTotal}</span>
                <span>ETA: {Math.floor(printer.etaMinutesRemaining / 60)}h {printer.etaMinutesRemaining % 60}m</span>
              </div>
            )}
          </div>

          <div className="bg-slate-950/90 border border-slate-800/90 rounded-lg p-2 text-[11px] font-mono flex items-center gap-3 text-slate-300">
            <div>
              <span className="text-slate-500 text-[10px] block">NOZZLE</span>
              <span className="text-amber-400 font-semibold">{printer.temperatures.nozzle}°C</span>
            </div>
            <div className="border-l border-slate-800 pl-3">
              <span className="text-slate-500 text-[10px] block">BED</span>
              <span className="text-amber-300 font-semibold">{printer.temperatures.bed}°C</span>
            </div>
            <div className="border-l border-slate-800 pl-3 hidden sm:block">
              <span className="text-slate-500 text-[10px] block">CHAMBER</span>
              <span className="text-cyan-400 font-semibold">{printer.temperatures.chamber}°C</span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar beneath video */}
      {showControls && (
        <div className="p-3 bg-slate-950 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              title={isPlaying ? 'Pause Stream' : 'Resume Stream'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              onClick={takeSnapshot}
              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
              title="Capture Snapshot"
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              onClick={() => togglePrinterLed(printer.id)}
              className={`p-1.5 rounded-lg transition-colors ${
                isLedOn ? 'text-amber-400 bg-amber-500/15' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              }`}
              title="Toggle Chamber LED"
            >
              <Lightbulb className="w-4 h-4" />
            </button>

            <button
              onClick={() => togglePrinterNightVision(printer.id)}
              className={`p-1.5 rounded-lg transition-colors ${
                isNight ? 'text-cyan-400 bg-cyan-500/15' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              }`}
              title="Toggle IR Night Vision"
            >
              <Moon className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowAiOverlay(!showAiOverlay)}
              className={`p-1.5 rounded-lg transition-colors ${
                showAiOverlay ? 'text-emerald-400 bg-emerald-500/15' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              }`}
              title="AI Vision Anomaly Detection"
            >
              <Scan className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-500 hidden sm:inline-block">
              WebRTC · 42ms
            </span>
            {onToggleExpand && (
              <button
                onClick={onToggleExpand}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                title="Fullscreen / Expand"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
