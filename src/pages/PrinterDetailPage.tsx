import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { LiveCameraFeed } from '../components/camera/LiveCameraFeed';
import { StatusBadge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { QuickControlModal } from '../components/printers/QuickControlModal';
import {
  printerConnectionManager,
  PrinterConnectionStatus,
  PrinterStatus,
  PrinterTelemetry,
  PrinterJob,
  DEFAULT_BENCHY_JOB
} from '../printer-connectors';
import { telemetryService } from '../services/telemetryService';
import { DbPrinterTelemetry } from '../types';
import { 
  Printer as PrinterIcon, 
  ArrowLeft, 
  Play, 
  Pause, 
  Square, 
  Flame, 
  Snowflake, 
  Home, 
  RotateCcw, 
  Terminal, 
  Activity, 
  Layers, 
  Box, 
  Wrench, 
  Thermometer, 
  Wind, 
  Zap, 
  Gauge, 
  Clock, 
  Cpu, 
  Radio, 
  Send,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Settings2,
  RefreshCw,
  PowerOff,
  Power,
  Sliders,
  History,
  Database,
  Wifi,
  WifiOff
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area
} from 'recharts';

interface TerminalEntry {
  id: string;
  timestamp: string;
  type: 'send' | 'recv' | 'warning' | 'error';
  message: string;
}

interface ThermalDataPoint {
  time: string;
  timestampMs: number;
  nozzle: number;
  targetNozzle: number;
  bed: number;
  targetBed: number;
  chamber: number;
  progress: number;
  currentLayer: number;
  speed: number;
  fan: number;
}

export const PrinterDetailPage: React.FC = () => {
  const {
    printers,
    selectedPrinterId,
    currentRoute,
    currentWorkspace,
    createJob,
    navigateTo,
    showToast
  } = useApp();

  const routePrinterId = currentRoute.startsWith('/printers/') ? currentRoute.replace('/printers/', '') : null;
  const printer = printers.find(p => p.id === selectedPrinterId || p.id === routePrinterId) || printers[0];

  // Tab & Console state
  const [activeTab, setActiveTab] = useState<'console' | 'telemetry' | 'specifications' | 'maintenance'>('console');
  const [gcodePrompt, setGcodePrompt] = useState('');
  const [speedMultiplier, setSpeedMultiplier] = useState(100);
  const [flowMultiplier, setFlowMultiplier] = useState(100);
  const [fanSpeed, setFanSpeed] = useState(80);

  // Safety Confirmation Modals
  const [isEmergencyStopModalOpen, setIsEmergencyStopModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isQuickControlModalOpen, setIsQuickControlModalOpen] = useState(false);
  const [quickControlAction, setQuickControlAction] = useState<'pause' | 'resume' | 'stop' | 'preheat' | 'home'>('pause');

  // Terminal Logs
  const [terminalLogs, setTerminalLogs] = useState<TerminalEntry[]>([
    { id: 't-1', timestamp: '00:00:01', type: 'recv', message: '// PrintPulse Connector stream initialized.' },
    { id: 't-2', timestamp: '00:00:02', type: 'recv', message: '// Host state: Online & Synchronized.' }
  ]);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Connector Live State
  const [connectionStatus, setConnectionStatus] = useState<PrinterConnectionStatus>('connected');
  const [operationalStatus, setOperationalStatus] = useState<PrinterStatus>('idle');
  const [telemetry, setTelemetry] = useState<PrinterTelemetry>({
    timestamp: new Date().toISOString(),
    nozzleTemperature: 24.0,
    nozzleTargetTemperature: null,
    bedTemperature: 23.0,
    bedTargetTemperature: null,
    chamberTemperature: 22.0,
    printProgress: 0,
    currentLayer: 0,
    totalLayers: 0,
    printSpeed: 100,
    fanSpeed: 0,
    estimatedTimeRemaining: 0,
    estimatedTotalTime: 0,
    filamentUsed: 0,
    powerState: 'on'
  });
  const [currentJob, setCurrentJob] = useState<PrinterJob | null>(null);
  const [lastTelemetryTimestamp, setLastTelemetryTimestamp] = useState<number>(Date.now());
  const [secondsSinceLastUpdate, setSecondsSinceLastUpdate] = useState<number>(0);
  const [simulationSpeed, setSimSpeedState] = useState<number>(10);

  // Telemetry View Modes & Filtering
  const [dataViewMode, setDataViewMode] = useState<'live' | 'historical'>('live');
  const [chartMetric, setChartMetric] = useState<'temperatures' | 'progress' | 'dynamics'>('temperatures');
  const [historyTimeWindow, setHistoryTimeWindow] = useState<'15m' | '1h' | '24h' | 'all'>('1h');
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  // Rolling Telemetry History for chart
  const [thermalHistory, setThermalHistory] = useState<ThermalDataPoint[]>([]);

  // Calculate dynamic Connection Health: connected (<3s), degraded (3-10s), disconnected (>10s / offline)
  const connectionHealth = useMemo<'connected' | 'degraded' | 'disconnected'>(() => {
    if (connectionStatus !== 'connected') return 'disconnected';
    if (secondsSinceLastUpdate <= 3) return 'connected';
    if (secondsSinceLastUpdate <= 10) return 'degraded';
    return 'disconnected';
  }, [connectionStatus, secondsSinceLastUpdate]);

  // Three UI Data States: LIVE, HISTORICAL, UNAVAILABLE
  const currentDataState = useMemo<'LIVE' | 'HISTORICAL' | 'UNAVAILABLE'>(() => {
    if (dataViewMode === 'historical') return 'HISTORICAL';
    if (connectionHealth === 'disconnected') {
      return thermalHistory.length > 0 ? 'HISTORICAL' : 'UNAVAILABLE';
    }
    return 'LIVE';
  }, [dataViewMode, connectionHealth, thermalHistory.length]);

  // 1. Initial Load: Fetch historical persisted telemetry from Supabase / Memory
  useEffect(() => {
    if (!printer?.id) return;
    let isCancelled = false;
    setIsLoadingHistory(true);

    telemetryService.getTelemetryHistory(printer.id, { limit: 120 }).then(historyRows => {
      if (isCancelled) return;
      if (historyRows && historyRows.length > 0) {
        const formatted: ThermalDataPoint[] = historyRows.map(row => {
          const rawTime = row.recorded_at || (row as any).created_at || new Date().toISOString();
          return {
            time: new Date(rawTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            timestampMs: new Date(rawTime).getTime(),
            nozzle: row.nozzle_temperature ?? 24,
            targetNozzle: row.nozzle_target_temperature ?? 0,
            bed: row.bed_temperature ?? 23,
            targetBed: row.bed_target_temperature ?? 0,
            chamber: row.chamber_temperature ?? 22,
            progress: row.print_progress ?? 0,
            currentLayer: row.current_layer ?? 0,
            speed: row.print_speed ?? 100,
            fan: row.fan_speed ?? 0
          };
        });
        setThermalHistory(formatted);
      } else {
        const initialTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setThermalHistory([
          {
            time: initialTime,
            timestampMs: Date.now(),
            nozzle: 24,
            targetNozzle: 0,
            bed: 23,
            targetBed: 0,
            chamber: 22,
            progress: 0,
            currentLayer: 0,
            speed: 100,
            fan: 0
          }
        ]);
      }
      setIsLoadingHistory(false);
    }).catch(err => {
      console.warn('Failed to load telemetry history:', err);
      setIsLoadingHistory(false);
    });

    return () => {
      isCancelled = true;
    };
  }, [printer?.id]);

  // 2. Subscribe to Hardware Connector Telemetry Stream
  useEffect(() => {
    if (!printer?.id) return;

    // Initialize simulation speed state from connection manager
    setSimSpeedState(printerConnectionManager.getSimulationSpeed(printer.id));

    const unsubscribeConnector = printerConnectionManager.subscribeToTelemetry(printer, update => {
      setConnectionStatus(update.connectionStatus);
      setOperationalStatus(update.status);
      setTelemetry(update.telemetry);
      setCurrentJob(update.currentJob);
      setLastTelemetryTimestamp(Date.now());
      setSecondsSinceLastUpdate(0);

      // Append to telemetry history chart
      const timeStr = new Date(update.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setThermalHistory(prev => {
        const nextPoint: ThermalDataPoint = {
          time: timeStr,
          timestampMs: new Date(update.timestamp).getTime(),
          nozzle: update.telemetry.nozzleTemperature ?? 24,
          targetNozzle: update.telemetry.nozzleTargetTemperature ?? 0,
          bed: update.telemetry.bedTemperature ?? 23,
          targetBed: update.telemetry.bedTargetTemperature ?? 0,
          chamber: update.telemetry.chamberTemperature ?? 22,
          progress: update.telemetry.printProgress ?? 0,
          currentLayer: update.telemetry.currentLayer ?? 0,
          speed: update.telemetry.printSpeed ?? 100,
          fan: update.telemetry.fanSpeed ?? 0
        };
        return [...prev, nextPoint].slice(-150);
      });
    });

    // 3. Supabase Realtime Telemetry Channel fallback
    const unsubscribeRealtime = telemetryService.subscribeToPrinterTelemetry(printer.id, dbTelemetry => {
      const rawTime = dbTelemetry.recorded_at || (dbTelemetry as any).created_at || new Date().toISOString();
      const timeStr = new Date(rawTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setThermalHistory(prev => {
        const pointTime = new Date(rawTime).getTime();
        if (prev.some(p => Math.abs(p.timestampMs - pointTime) < 500)) return prev;
        const nextPoint: ThermalDataPoint = {
          time: timeStr,
          timestampMs: pointTime,
          nozzle: dbTelemetry.nozzle_temperature ?? 24,
          targetNozzle: dbTelemetry.nozzle_target_temperature ?? 0,
          bed: dbTelemetry.bed_temperature ?? 23,
          targetBed: dbTelemetry.bed_target_temperature ?? 0,
          chamber: dbTelemetry.chamber_temperature ?? 22,
          progress: dbTelemetry.print_progress ?? 0,
          currentLayer: dbTelemetry.current_layer ?? 0,
          speed: dbTelemetry.print_speed ?? 100,
          fan: dbTelemetry.fan_speed ?? 0
        };
        return [...prev, nextPoint].slice(-150);
      });
    });

    return () => {
      unsubscribeConnector();
      unsubscribeRealtime();
    };
  }, [printer?.id]);

  // 4. Filtered Thermal History based on chosen time window
  const filteredTelemetryHistory = useMemo(() => {
    if (historyTimeWindow === 'all') return thermalHistory;
    const now = Date.now();
    const windowMs =
      historyTimeWindow === '15m'
        ? 15 * 60 * 1000
        : historyTimeWindow === '1h'
        ? 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;

    const filtered = thermalHistory.filter(p => now - p.timestampMs <= windowMs);
    return filtered.length > 0 ? filtered : thermalHistory.slice(-20);
  }, [thermalHistory, historyTimeWindow]);

  // 2. Elapsed seconds counter for "Last update: X seconds ago"
  useEffect(() => {
    const timer = setInterval(() => {
      if (connectionStatus === 'connected') {
        const elapsed = Math.floor((Date.now() - lastTelemetryTimestamp) / 1000);
        setSecondsSinceLastUpdate(elapsed);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lastTelemetryTimestamp, connectionStatus]);

  // 3. Auto-scroll terminal
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [terminalLogs]);

  if (!printer) {
    return (
      <div className="py-16 text-center">
        <p className="text-slate-400">Printer not found.</p>
        <Button variant="secondary" className="mt-4" onClick={() => navigateTo('/printers')}>
          Back to Fleet
        </Button>
      </div>
    );
  }

  // Helper command dispatcher
  const handleSendCommand = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!gcodePrompt.trim()) return;

    const cmd = gcodePrompt.trim();
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const sendId = `t-${Date.now()}-s`;

    setTerminalLogs(prev => [...prev, { id: sendId, timestamp: time, type: 'send', message: cmd }]);
    setGcodePrompt('');

    const res = await printerConnectionManager.sendCommand(printer.id, {
      type: 'customGcode',
      parameters: { gcode: cmd }
    });

    const recvId = `t-${Date.now()}-r`;
    setTerminalLogs(prev => [
      ...prev,
      {
        id: recvId,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type: res.success ? 'recv' : 'error',
        message: res.message || (res.success ? 'ok' : 'Command error')
      }
    ]);
  };

  const handleQuickGcode = async (cmd: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTerminalLogs(prev => [...prev, { id: `t-${Date.now()}-s`, timestamp: time, type: 'send', message: cmd }]);

    const res = await printerConnectionManager.sendCommand(printer.id, {
      type: 'customGcode',
      parameters: { gcode: cmd }
    });

    setTerminalLogs(prev => [
      ...prev,
      {
        id: `t-${Date.now()}-r`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type: res.success ? 'recv' : 'error',
        message: res.message || 'ok'
      }
    ]);
  };

  // Direct actions
  const handlePause = async () => {
    const res = await printerConnectionManager.sendCommand(printer.id, { type: 'pause' });
    showToast({
      title: res.success ? 'Print Paused' : 'Pause Failed',
      message: res.message || '',
      type: res.success ? 'warning' : 'danger'
    });
  };

  const handleResume = async () => {
    const res = await printerConnectionManager.sendCommand(printer.id, { type: 'resume' });
    showToast({
      title: res.success ? 'Print Resumed' : 'Resume Failed',
      message: res.message || '',
      type: res.success ? 'success' : 'danger'
    });
  };

  const handleHome = async () => {
    showToast({
      title: 'Homing Toolhead (G28)',
      message: `Executing optical & endstop homing sequence on ${printer.name}...`,
      type: 'info'
    });
    const res = await printerConnectionManager.sendCommand(printer.id, { type: 'home' });
    if (res.success) {
      showToast({
        title: 'Homing Complete',
        message: `${printer.name} coordinate system synchronized at (0,0,0).`,
        type: 'success'
      });
    }
  };

  const handleConfirmCancel = async () => {
    setIsCancelModalOpen(false);
    const res = await printerConnectionManager.sendCommand(printer.id, { type: 'cancel' });
    showToast({
      title: res.success ? 'Job Cancelled' : 'Cancel Failed',
      message: res.message || `${printer.name} heaters shut down and job aborted.`,
      type: res.success ? 'danger' : 'warning'
    });
  };

  const handleConfirmEmergencyStop = async () => {
    setIsEmergencyStopModalOpen(false);
    const res = await printerConnectionManager.sendCommand(printer.id, { type: 'emergencyStop' });
    showToast({
      title: 'EMERGENCY STOP EXECUTED',
      message: res.message || `All motors and heaters disabled on ${printer.name}.`,
      type: 'danger',
      durationMs: 8000
    });
  };

  // Simulator Dev Controls
  const handleDevStartBenchy = async () => {
    let benchyJob = DEFAULT_BENCHY_JOB;
    try {
      const createdId = await createJob({
        partName: '3DBenchy Calibration Speedboat',
        projectName: 'Machine Validation',
        customerName: currentWorkspace?.name || 'In-House QA',
        status: 'printing',
        printerId: printer.id,
        printerName: printer.name,
        priority: 'high',
        materialType: 'PLA',
        materialColor: 'Matte Onyx Black',
        materialColorHex: '#1e293b',
        weightGrams: 18.5,
        layerCountTotal: 240,
        durationEstimatedMinutes: 45,
        costAud: 14.50,
        slicerProfile: '0.20mm High Quality',
        infillPercent: 20,
        notes: 'Standard 3D printing tolerance and overhang benchmark model.'
      });
      if (createdId) {
        benchyJob = {
          ...DEFAULT_BENCHY_JOB,
          id: createdId
        };
      }
    } catch (e) {
      console.warn('Benchy creation note:', e);
    }

    const res = await printerConnectionManager.sendCommand(printer.id, {
      type: 'startPrint',
      parameters: { job: benchyJob }
    });
    showToast({
      title: res.success ? 'Simulated Print Started' : 'Start Failed',
      message: res.message || 'Calibration Benchy job initialized.',
      type: res.success ? 'success' : 'danger'
    });
  };

  const handleDevDisconnect = async () => {
    await printerConnectionManager.disconnectPrinter(printer.id);
    showToast({
      title: 'Simulator Disconnected',
      message: `Simulated connection to ${printer.name} closed.`,
      type: 'info'
    });
  };

  const handleDevReconnect = async () => {
    await printerConnectionManager.connectPrinter(printer);
    showToast({
      title: 'Simulator Reconnected',
      message: `Live telemetry stream restored for ${printer.name}.`,
      type: 'success'
    });
  };

  const handleDevSimulateError = async () => {
    await printerConnectionManager.sendCommand(printer, { type: 'emergencyStop' });
    showToast({
      title: 'Simulated Thermal Runaway Triggered',
      message: 'M112 triggered. Machine halted in Error state.',
      type: 'danger'
    });
  };

  const handleDevReset = async () => {
    const res = await printerConnectionManager.sendCommand(printer, { type: 'reset' });
    showToast({
      title: 'Simulator Reset',
      message: res.message || 'Printer state returned to idle.',
      type: 'info'
    });
  };

  const handleDevChangeSpeed = (speed: number) => {
    printerConnectionManager.setSimulationSpeed(printer.id, speed);
    setSimSpeedState(speed);
    showToast({
      title: 'Simulation Speed Changed',
      message: `Simulated printer runs at ${speed}x real-time speed.`,
      type: 'info'
    });
  };

  const isPrinting = operationalStatus === 'printing';
  const isHeating = operationalStatus === 'heating';
  const isPaused = operationalStatus === 'paused';
  const isError = operationalStatus === 'error';
  const isCancelling = operationalStatus === 'cancelling';

  // Format estimated remaining time
  const formatEta = (seconds: number | null) => {
    if (seconds === null || seconds <= 0) return '0m 00s';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  };

  return (
    <div className="space-y-6">
      {/* DEVELOPER SIMULATION WORKBENCH (Only in DEV / Sandbox) */}
      {import.meta.env.DEV && (
        <div className="bg-gradient-to-r from-amber-500/10 via-slate-900 to-indigo-500/10 border border-amber-500/30 rounded-2xl p-4 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-[10px] font-bold tracking-wider uppercase">
                Dev Simulation Control
              </span>
              <span className="text-xs text-slate-300 font-semibold">
                Simulated Printer Hardware Node ({printer.name})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400">Simulation Speed:</span>
              {[1, 5, 10, 20, 50].map(speed => (
                <button
                  key={speed}
                  onClick={() => handleDevChangeSpeed(speed)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-all ${
                    simulationSpeed === speed
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 pt-3">
            <Button
              variant="primary"
              size="xs"
              icon={Play}
              onClick={handleDevStartBenchy}
              disabled={isPrinting || isHeating}
            >
              Start Benchy Print
            </Button>

            {isPrinting ? (
              <Button variant="secondary" size="xs" icon={Pause} onClick={handlePause}>
                Pause
              </Button>
            ) : isPaused ? (
              <Button variant="secondary" size="xs" icon={Play} onClick={handleResume}>
                Resume
              </Button>
            ) : null}

            <Button
              variant="secondary"
              size="xs"
              icon={Square}
              onClick={() => setIsCancelModalOpen(true)}
              disabled={!isPrinting && !isPaused && !isHeating}
            >
              Cancel Print
            </Button>

            {connectionStatus === 'connected' ? (
              <Button variant="secondary" size="xs" icon={PowerOff} onClick={handleDevDisconnect}>
                Disconnect
              </Button>
            ) : (
              <Button variant="secondary" size="xs" icon={Power} onClick={handleDevReconnect}>
                Reconnect
              </Button>
            )}

            <Button variant="danger" size="xs" icon={AlertOctagon} onClick={handleDevSimulateError}>
              Simulate Error / M112
            </Button>

            <Button variant="secondary" size="xs" icon={RefreshCw} onClick={handleDevReset}>
              Reset Printer
            </Button>
          </div>
        </div>
      )}

      {/* Top Breadcrumb & Machine Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => navigateTo('/printers')}
              className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors mr-1"
              title="Return to Fleet"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              {printer.location || 'Bay 1 - Fleet Hub'}
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-semibold">
              {printer.code || `NODE-${printer.id.slice(0, 4).toUpperCase()}`}
            </span>

            {/* Connection Health Badge */}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold border ${
                connectionHealth === 'connected'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : connectionHealth === 'degraded'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
              }`}
            >
              <span className="relative flex h-1.5 w-1.5">
                {connectionHealth === 'connected' && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                {connectionHealth === 'degraded' && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                    connectionHealth === 'connected'
                      ? 'bg-emerald-400'
                      : connectionHealth === 'degraded'
                      ? 'bg-amber-400'
                      : 'bg-rose-500'
                  }`}
                />
              </span>
              <span>
                {connectionHealth === 'connected'
                  ? 'CONNECTED'
                  : connectionHealth === 'degraded'
                  ? `DEGRADED (${secondsSinceLastUpdate}s)`
                  : 'DISCONNECTED'}
              </span>
            </span>

            {/* Data Stream State (Live vs Historical Replay vs Unavailable) */}
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-semibold border ${
                currentDataState === 'LIVE'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  : currentDataState === 'HISTORICAL'
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              {currentDataState === 'LIVE' && <Radio className="w-3 h-3 animate-pulse" />}
              {currentDataState === 'HISTORICAL' && <History className="w-3 h-3" />}
              {currentDataState === 'UNAVAILABLE' && <WifiOff className="w-3 h-3" />}
              <span>{currentDataState === 'LIVE' ? 'LIVE STREAM' : currentDataState === 'HISTORICAL' ? 'HISTORICAL REPLAY' : 'UNAVAILABLE'}</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
              {printer.name}
            </h1>
            <StatusBadge status={operationalStatus} pulse={isPrinting || isHeating} size="sm" />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 font-mono flex-wrap">
            <span>Model: {printer.model}</span>
            <span>•</span>
            <span>IP: {printer.ipAddress}</span>
            <span>•</span>
            <span>Firmware: {printer.firmwareVersion}</span>
            <span>•</span>
            <span className="text-slate-400">
              {connectionHealth === 'connected'
                ? secondsSinceLastUpdate <= 1
                  ? 'Last update: Just now'
                  : `Last update: ${secondsSinceLastUpdate}s ago`
                : connectionHealth === 'degraded'
                ? `Last update: ${secondsSinceLastUpdate}s ago (Slow)`
                : 'Connection offline'}
            </span>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center flex-wrap gap-2">
          {isPrinting ? (
            <Button
              variant="secondary"
              size="sm"
              icon={Pause}
              onClick={handlePause}
            >
              Pause Job
            </Button>
          ) : isPaused ? (
            <Button
              variant="primary"
              size="sm"
              icon={Play}
              onClick={handleResume}
            >
              Resume Job
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon={Flame}
              onClick={() => {
                setQuickControlAction('preheat');
                setIsQuickControlModalOpen(true);
              }}
            >
              Preheat
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            icon={Home}
            onClick={handleHome}
            disabled={connectionStatus !== 'connected'}
          >
            Home (G28)
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={Square}
            onClick={() => setIsCancelModalOpen(true)}
            disabled={!isPrinting && !isPaused && !isHeating}
          >
            Cancel Job
          </Button>

          <Button
            variant="danger"
            size="sm"
            icon={AlertOctagon}
            onClick={() => setIsEmergencyStopModalOpen(true)}
          >
            Emergency Stop
          </Button>
        </div>
      </div>

      {/* Main Grid: Left Camera & Telemetry Cards, Right Tabs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Camera & Machine Status (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <LiveCameraFeed printer={printer} />

          {/* Active Print Execution Card */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Active Print Execution
              </span>
              <span className="text-sm font-mono font-bold text-emerald-400">
                {telemetry.printProgress !== null ? `${telemetry.printProgress}%` : '0%'}
              </span>
            </div>

            {currentJob || isPrinting || isHeating || isPaused ? (
              <div className="space-y-3">
                <div className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>{currentJob?.name || printer.currentJobName || 'Active Job'}</span>
                  <span className="text-xs font-mono text-slate-400 font-normal">
                    {currentJob?.material || 'PLA'}
                  </span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isError
                        ? 'bg-rose-500'
                        : isPaused
                        ? 'bg-amber-500'
                        : isHeating
                        ? 'bg-amber-400 animate-pulse'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.max(2, telemetry.printProgress || 0)}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono text-slate-300">
                  <div className="p-2 rounded bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">LAYER</span>
                    <span className="font-semibold text-slate-200">
                      {telemetry.currentLayer ?? 0} / {telemetry.totalLayers ?? 120}
                    </span>
                  </div>
                  <div className="p-2 rounded bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">TIME LEFT</span>
                    <span className="font-semibold text-slate-200">
                      {formatEta(telemetry.estimatedTimeRemaining)}
                    </span>
                  </div>
                  <div className="p-2 rounded bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 block text-[10px]">FILAMENT</span>
                    <span className="font-semibold text-slate-200">
                      {telemetry.filamentUsed ?? 0}g
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-slate-400 font-mono space-y-2">
                <div>No active print job running on this machine.</div>
                {import.meta.env.DEV && (
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={Play}
                    onClick={handleDevStartBenchy}
                  >
                    Start Calibration Benchy
                  </Button>
                )}
              </div>
            )}
          </Card>

          {/* Live Sensor Gauges Card */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Live Sensor Telemetry
              </span>
              <span className="text-[10px] font-mono text-slate-500">1000ms Poll</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
              {/* Nozzle */}
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-400 mb-1">
                  <span className="text-[10px] uppercase">Nozzle</span>
                  <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <div className="text-base font-bold text-amber-400">
                  {telemetry.nozzleTemperature ?? 24}°C
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Target: {telemetry.nozzleTargetTemperature ? `${telemetry.nozzleTargetTemperature}°C` : 'Off'}
                </div>
              </div>

              {/* Bed */}
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-400 mb-1">
                  <span className="text-[10px] uppercase">Bed</span>
                  <Flame className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div className="text-base font-bold text-cyan-400">
                  {telemetry.bedTemperature ?? 23}°C
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Target: {telemetry.bedTargetTemperature ? `${telemetry.bedTargetTemperature}°C` : 'Off'}
                </div>
              </div>

              {/* Chamber */}
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-slate-400 mb-1">
                  <span className="text-[10px] uppercase">Chamber</span>
                  <Wind className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-base font-bold text-emerald-400">
                  {telemetry.chamberTemperature ?? 22}°C
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">Passive</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
              <div className="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 text-[10px]">Print Speed</span>
                <span className="font-semibold text-slate-200">{telemetry.printSpeed ?? 100}%</span>
              </div>
              <div className="p-2 rounded bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400 text-[10px]">Cooling Fan</span>
                <span className="font-semibold text-slate-200">{telemetry.fanSpeed ?? 0}%</span>
              </div>
            </div>
          </Card>

          {/* Loaded Material Spool Card */}
          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Loaded Spool (AMS Slot 1)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                RFID Verified
              </span>
            </div>

            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
              <div
                className="w-8 h-8 rounded-lg border border-slate-700 shadow-inner flex items-center justify-center shrink-0"
                style={{ backgroundColor: printer.materialLoaded?.colorHex || '#10b981' }}
              >
                <Box className="w-4 h-4 text-white/80" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-200 truncate">
                  {printer.materialLoaded?.name || 'PolyLite PLA Pro'}
                </div>
                <div className="text-[11px] font-mono text-slate-400">
                  {printer.materialLoaded?.type || 'PLA'} • {printer.materialLoaded?.spoolWeightRemainingGrams || 780}g remaining
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Console & Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Navigation sub-tabs */}
          <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
            <button
              onClick={() => setActiveTab('console')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'console'
                  ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>G-Code Console</span>
            </button>

            <button
              onClick={() => setActiveTab('telemetry')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'telemetry'
                  ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Thermal History</span>
            </button>

            <button
              onClick={() => setActiveTab('specifications')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'specifications'
                  ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Specs & Hardware</span>
            </button>

            <button
              onClick={() => setActiveTab('maintenance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === 'maintenance'
                  ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Maintenance Logs</span>
            </button>
          </div>

          {/* Tab 1: G-Code Console & Sliders */}
          {activeTab === 'console' && (
            <div className="space-y-4">
              {/* Dynamic Override Sliders */}
              <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-900 border border-slate-800 rounded-xl">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1 font-mono">
                    <span className="text-slate-400">Speed (M220)</span>
                    <span className="text-emerald-400 font-bold">{speedMultiplier}%</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="200"
                    value={speedMultiplier}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setSpeedMultiplier(val);
                      printerConnectionManager.sendCommand(printer.id, {
                        type: 'setSpeed',
                        parameters: { speed: val }
                      });
                    }}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1 font-mono">
                    <span className="text-slate-400">Flow (M221)</span>
                    <span className="text-cyan-400 font-bold">{flowMultiplier}%</span>
                  </div>
                  <input
                    type="range"
                    min="80"
                    max="120"
                    value={flowMultiplier}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setFlowMultiplier(val);
                      printerConnectionManager.sendCommand(printer.id, {
                        type: 'customGcode',
                        parameters: { gcode: `M221 S${val}` }
                      });
                    }}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1 font-mono">
                    <span className="text-slate-400">Fan (M106)</span>
                    <span className="text-amber-400 font-bold">{fanSpeed}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={fanSpeed}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setFanSpeed(val);
                      printerConnectionManager.sendCommand(printer.id, {
                        type: 'setFan',
                        parameters: { fan: val }
                      });
                    }}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>
              </div>

              {/* Quick Macro Buttons */}
              <div className="flex items-center flex-wrap gap-1.5 text-xs font-mono">
                <span className="text-slate-500 text-[10px] uppercase mr-1">Macros:</span>
                <button
                  onClick={() => handleQuickGcode('M105')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
                >
                  M105 (Query Temp)
                </button>
                <button
                  onClick={() => handleQuickGcode('M114')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
                >
                  M114 (Get Position)
                </button>
                <button
                  onClick={() => handleQuickGcode('G28')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
                >
                  G28 (Home All)
                </button>
                <button
                  onClick={() => handleQuickGcode('G29')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
                >
                  G29 (Bed Mesh)
                </button>
                <button
                  onClick={() => handleQuickGcode('M84')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors"
                >
                  M84 (Disable Steppers)
                </button>
              </div>

              {/* Interactive Terminal Window */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col h-80">
                <div className="px-3 py-2 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-mono text-slate-300 font-semibold">
                      PrintPulse Live Connector Terminal Stream
                    </span>
                  </div>
                  <button
                    onClick={() => setTerminalLogs([])}
                    className="text-slate-400 hover:text-slate-200 p-1 hover:bg-slate-800 rounded transition-colors text-[10px] font-mono flex items-center gap-1"
                    title="Clear Terminal"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                </div>

                {/* Log output */}
                <div className="flex-1 p-3 overflow-y-auto font-mono text-xs space-y-1 custom-scrollbar text-slate-300">
                  {terminalLogs.map(log => (
                    <div key={log.id} className="leading-relaxed">
                      <span className="text-slate-600 text-[10px] select-none mr-2">
                        {log.timestamp}
                      </span>
                      <span
                        className={
                          log.type === 'send'
                            ? 'text-cyan-400 font-bold'
                            : log.type === 'error'
                            ? 'text-rose-400 font-bold'
                            : log.type === 'warning'
                            ? 'text-amber-400'
                            : 'text-emerald-400/90'
                        }
                      >
                        {log.message}
                      </span>
                    </div>
                  ))}
                  <div ref={terminalEndRef} />
                </div>

                {/* Input Prompt */}
                <form onSubmit={handleSendCommand} className="p-2 border-t border-slate-800 bg-slate-900/80 flex items-center gap-2">
                  <span className="text-emerald-400 font-mono text-xs pl-2">&gt;</span>
                  <input
                    type="text"
                    value={gcodePrompt}
                    onChange={e => setGcodePrompt(e.target.value)}
                    placeholder="Enter manual G-code command (e.g. M104 S220, G1 Z10 F300, M106 S255)..."
                    className="flex-1 bg-transparent text-slate-100 text-xs font-mono focus:outline-none placeholder-slate-600"
                  />
                  <Button type="submit" variant="secondary" size="xs" icon={Send}>
                    Send
                  </Button>
                </form>
              </div>
            </div>
          )}

          {/* Tab 2: Telemetry & Historical Analytics Chart */}
          {activeTab === 'telemetry' && (
            <Card className="p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-100">
                      Fleet Telemetry & Sensor History
                    </h3>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      dataViewMode === 'live'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                    }`}>
                      {dataViewMode === 'live' ? 'LIVE STREAM' : 'HISTORICAL LOGS'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Real-time thermistor sampling, extrusion progress, and operational dynamics
                  </p>
                </div>

                {/* Mode Switcher: Live Stream vs Historical */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    <button
                      onClick={() => setDataViewMode('live')}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 ${
                        dataViewMode === 'live'
                          ? 'bg-emerald-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Radio className="w-3 h-3" />
                      <span>Live</span>
                    </button>
                    <button
                      onClick={() => setDataViewMode('historical')}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 ${
                        dataViewMode === 'historical'
                          ? 'bg-cyan-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Database className="w-3 h-3" />
                      <span>Replay</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sub Controls: Metric Type & Time Window */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                {/* Metric Selector */}
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
                  <button
                    onClick={() => setChartMetric('temperatures')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      chartMetric === 'temperatures'
                        ? 'bg-slate-800 text-amber-400 font-bold border border-slate-700'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Thermal Curves
                  </button>
                  <button
                    onClick={() => setChartMetric('progress')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      chartMetric === 'progress'
                        ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Job Progress
                  </button>
                  <button
                    onClick={() => setChartMetric('dynamics')}
                    className={`px-2.5 py-1 rounded transition-colors ${
                      chartMetric === 'dynamics'
                        ? 'bg-slate-800 text-cyan-400 font-bold border border-slate-700'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Speed & Fan
                  </button>
                </div>

                {/* Time Range Selector */}
                <div className="flex items-center gap-1 text-xs font-mono">
                  <span className="text-slate-500 text-[10px] uppercase mr-1">Range:</span>
                  {(['15m', '1h', '24h', 'all'] as const).map(w => (
                    <button
                      key={w}
                      onClick={() => setHistoryTimeWindow(w)}
                      className={`px-2 py-0.5 rounded transition-colors ${
                        historyTimeWindow === w
                          ? 'bg-slate-800 text-slate-100 font-bold border border-slate-700'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {w.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chart Visualizer */}
              <div className="h-72 w-full pt-2">
                {isLoadingHistory ? (
                  <div className="h-full flex items-center justify-center text-xs font-mono text-slate-500">
                    <RefreshCw className="w-4 h-4 animate-spin mr-2 text-emerald-400" />
                    Loading historical telemetry logs...
                  </div>
                ) : filteredTelemetryHistory.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs font-mono text-slate-500">
                    No telemetry records available for this printer.
                  </div>
                ) : chartMetric === 'temperatures' ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredTelemetryHistory} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                      <YAxis stroke="#64748b" fontSize={10} domain={[0, 280]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '11px'
                        }}
                        labelStyle={{ color: '#94a3b8' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="nozzle"
                        name="Nozzle Actual (°C)"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="targetNozzle"
                        name="Nozzle Target (°C)"
                        stroke="#fbbf24"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="bed"
                        name="Bed Actual (°C)"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="targetBed"
                        name="Bed Target (°C)"
                        stroke="#38bdf8"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="chamber"
                        name="Chamber (°C)"
                        stroke="#10b981"
                        strokeWidth={1.5}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : chartMetric === 'progress' ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={filteredTelemetryHistory} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                      <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '11px'
                        }}
                        labelStyle={{ color: '#94a3b8' }}
                      />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="progress"
                        name="Print Progress (%)"
                        stroke="#10b981"
                        fill="#10b98120"
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredTelemetryHistory} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                      <YAxis stroke="#64748b" fontSize={10} domain={[0, 200]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '11px'
                        }}
                        labelStyle={{ color: '#94a3b8' }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="speed"
                        name="Print Speed (%)"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="fan"
                        name="Cooling Fan (%)"
                        stroke="#06b6d4"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          )}

          {/* Tab 3: Hardware Specifications */}
          {activeTab === 'specifications' && (
            <Card className="p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-100">
                Machine Specifications & Hardware Manifest
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Manufacturer</span>
                  <span className="text-slate-200 font-semibold">{printer.manufacturer}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Build Envelope</span>
                  <span className="text-slate-200 font-semibold">{printer.buildVolume || '256 x 256 x 256 mm'}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Installed Nozzle</span>
                  <span className="text-slate-200 font-semibold">{printer.nozzleSize || '0.4mm Hardened Steel'}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">Total Print Time</span>
                  <span className="text-emerald-400 font-semibold">{printer.totalPrintHours || 420} Hours</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">IP Address</span>
                  <span className="text-slate-200 font-semibold">{printer.ipAddress}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase block">MAC Address</span>
                  <span className="text-slate-200 font-semibold">{printer.macAddress || '5C:02:72:48:FA:19'}</span>
                </div>
              </div>
            </Card>
          )}

          {/* Tab 4: Maintenance Logs */}
          {activeTab === 'maintenance' && (
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-100">
                  Preventive Maintenance Checklist
                </h3>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  Next due in {printer.hoursUntilMaintenance || 80}h
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Clean carbon rod x-axis & linear rails</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Verified 3d ago</span>
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Lubricate Z-axis lead screws with Magnalube-G</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Verified 10d ago</span>
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>HEPA / Activated Carbon filter replacement</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">82% Life Remaining</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Safety Confirmation Modal: Cancel Job */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Cancel Active Print Job"
        subtitle={`Confirm cancellation for ${printer.name}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-200 text-xs">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-300">Are you sure you want to cancel the print job?</p>
              <p className="text-amber-400/90 leading-relaxed">
                Cancelling will stop toolhead motion, shut down hotend and heated bed power, and mark the job as aborted.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsCancelModalOpen(false)}>
              Keep Printing
            </Button>
            <Button variant="danger" size="sm" icon={Square} onClick={handleConfirmCancel}>
              Confirm Abort
            </Button>
          </div>
        </div>
      </Modal>

      {/* Safety Confirmation Modal: Emergency Stop */}
      <Modal
        isOpen={isEmergencyStopModalOpen}
        onClose={() => setIsEmergencyStopModalOpen(false)}
        title="EMERGENCY STOP (M112)"
        subtitle={`Immediate Hardware Shutdown — ${printer.name}`}
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-rose-500/15 border border-rose-500/40 rounded-xl text-rose-200 text-xs">
            <AlertOctagon className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="font-bold text-rose-300 text-sm">Emergency stop this printer?</p>
              <p className="text-rose-300/90 leading-relaxed">
                All active stepper motors will instantly de-energize and heater MOSFETs will be shut down to prevent thermal runaway or physical collisions.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEmergencyStopModalOpen(false)}>
              Dismiss
            </Button>
            <Button variant="danger" size="sm" icon={AlertOctagon} onClick={handleConfirmEmergencyStop}>
              Trigger Emergency Stop
            </Button>
          </div>
        </div>
      </Modal>

      {/* Quick Control Modal (Preheat, etc.) */}
      <QuickControlModal
        printer={printer}
        isOpen={isQuickControlModalOpen}
        onClose={() => setIsQuickControlModalOpen(false)}
        defaultAction={quickControlAction}
      />
    </div>
  );
};
