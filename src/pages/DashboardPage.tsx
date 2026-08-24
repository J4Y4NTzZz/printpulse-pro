import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { productionVelocityData, materialUsageData } from '../data/mockData';
import { KPICard, Card } from '../components/common/Card';
import { PrinterCard } from '../components/printers/PrinterCard';
import { StatusBadge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { telemetryService } from '../services/telemetryService';
import { costService } from '../services/costService';
import { 
  Printer, 
  Layers, 
  Activity, 
  Zap, 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  Clock, 
  Box, 
  TrendingUp, 
  Plus, 
  SlidersHorizontal,
  Flame,
  ArrowRight,
  ShieldCheck,
  DollarSign,
  Video
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const {
    printers,
    jobs,
    activeJobs,
    queuedJobs,
    completedJobs,
    electricityCostPerKwh,
    navigateTo,
    setSelectedPrinterId,
    setIsAddPrinterModalOpen,
    emergencyStopAll
  } = useApp();

  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('7d');

  // Real-time Fleet Statistics & Health from telemetryService
  const fleetStats = useMemo(() => telemetryService.calculateFleetStats(printers), [printers]);
  const fleetHealth = useMemo(() => telemetryService.calculateFleetHealth(printers), [printers]);

  // Aggregate real material mass & cost intelligence from jobs and workspace configuration
  const costMetrics = useMemo(() => {
    return costService.aggregateFleetCostMetrics(jobs, electricityCostPerKwh);
  }, [jobs, electricityCostPerKwh]);

  const {
    totalPrinters,
    onlineCount,
    printingCount,
    idleCount,
    pausedCount,
    offlineCount,
    errorCount,
    utilizationRate,
    averageHealth
  } = fleetStats;

  const totalMaterialKgFormatted = costMetrics.totalMaterialKg.toFixed(2);
  const totalMaterialCostFormatted = costMetrics.totalMaterialCost.toFixed(2);
  const totalProductionCostFormatted = costMetrics.totalProductionCost.toFixed(2);

  return (
    <div className="space-y-6">
      {/* Fleet Banner / Quick Stat Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800/90 rounded-2xl p-5 backdrop-blur-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
              Live Fleet Operations Center
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
              fleetHealth.status === 'healthy'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : fleetHealth.status === 'attention'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}>
              {fleetHealth.headline}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Production Overview
          </h1>
          <p className="text-xs text-slate-400 max-w-xl">
            {fleetHealth.details}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={Plus}
            onClick={() => setIsAddPrinterModalOpen(true)}
          >
            Add Machine
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon={Layers}
            onClick={() => navigateTo('/jobs')}
          >
            Dispatch Job
          </Button>

          <Button
            variant="danger"
            size="sm"
            icon={AlertOctagon}
            onClick={() => emergencyStopAll()}
            title="Halts all physical movement across the entire farm"
          >
            Emergency Stop
          </Button>
        </div>
      </div>

      {/* Fleet Status Health Bar Pills - 6 Metrics: Total/Online/Printing/Paused/Offline/Error */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div 
          onClick={() => navigateTo('/printers')}
          className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between"
        >
          <div>
            <div className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
              Total Nodes
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-0.5">
              {totalPrinters} <span className="text-[10px] text-slate-500 font-normal">Fleet</span>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
        </div>

        <div 
          onClick={() => navigateTo('/printers')}
          className="bg-slate-900/80 hover:bg-slate-900 border border-emerald-500/20 hover:border-emerald-500/40 rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between"
        >
          <div>
            <div className="text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider">
              Printing
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-0.5">
              {printingCount} <span className="text-[10px] text-slate-500 font-normal">Active</span>
            </div>
          </div>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
        </div>

        <div 
          onClick={() => navigateTo('/printers')}
          className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between"
        >
          <div>
            <div className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
              Idle / Standby
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-0.5">
              {idleCount} <span className="text-[10px] text-slate-500 font-normal">Ready</span>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-500/80" />
        </div>

        <div 
          onClick={() => navigateTo('/printers')}
          className={`bg-slate-900/80 hover:bg-slate-900 border rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between ${
            pausedCount > 0 ? 'border-amber-500/40 bg-amber-950/10' : 'border-slate-800'
          }`}
        >
          <div>
            <div className="text-[10px] font-mono text-amber-400 font-bold uppercase tracking-wider">
              Paused
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-0.5">
              {pausedCount} <span className="text-[10px] text-slate-500 font-normal">Hold</span>
            </div>
          </div>
          <span className={`w-2.5 h-2.5 rounded-full ${pausedCount > 0 ? 'bg-amber-400 animate-pulse' : 'bg-slate-700'}`} />
        </div>

        <div 
          onClick={() => navigateTo('/printers')}
          className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between"
        >
          <div>
            <div className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
              Offline
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-0.5">
              {offlineCount} <span className="text-[10px] text-slate-500 font-normal">Standby</span>
            </div>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
        </div>

        <div 
          onClick={() => navigateTo('/printers')}
          className={`bg-slate-900/80 hover:bg-slate-900 border rounded-xl p-3 cursor-pointer transition-all flex items-center justify-between ${
            errorCount > 0 ? 'border-rose-500/40 bg-rose-950/10' : 'border-slate-800'
          }`}
        >
          <div>
            <div className="text-[10px] font-mono text-rose-400 font-bold uppercase tracking-wider">
              Error / Faults
            </div>
            <div className="text-xl font-bold font-mono text-slate-100 mt-0.5">
              {errorCount} <span className="text-[10px] text-slate-500 font-normal">{errorCount > 0 ? 'Action Req' : 'Clear'}</span>
            </div>
          </div>
          <span className={`w-2.5 h-2.5 rounded-full ${errorCount > 0 ? 'bg-rose-500 animate-pulse' : 'bg-slate-700'}`} />
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          id="kpi-utilization"
          title="Fleet Utilization"
          value={`${utilizationRate}%`}
          subtitle="Target capacity: 85%"
          icon={Activity}
          accentColor="emerald"
          trend={{ value: '+4.2%', isPositive: true, label: 'vs last week' }}
          onClick={() => navigateTo('/analytics')}
        />

        <KPICard
          id="kpi-active-jobs"
          title="In-Progress Jobs"
          value={activeJobs.length}
          subtitle={`${queuedJobs.length} queued for automatic dispatch`}
          icon={Layers}
          accentColor="cyan"
          trend={{ value: `${completedJobs.length} completed`, isNeutral: true, label: 'in workspace' }}
          onClick={() => navigateTo('/jobs')}
        />

        <KPICard
          id="kpi-filament"
          title="Material Used"
          value={`${totalMaterialKgFormatted} kg`}
          subtitle={`Estimated material cost: $${totalMaterialCostFormatted}`}
          icon={Box}
          accentColor="amber"
          trend={{ value: `${costMetrics.totalMaterialGrams}g`, isNeutral: true, label: 'recorded mass' }}
          onClick={() => navigateTo('/materials')}
        />

        <KPICard
          id="kpi-production-cost"
          title="Total Production Cost"
          value={`$${totalProductionCostFormatted}`}
          subtitle={electricityCostPerKwh > 0 ? `Includes $${costMetrics.totalEnergyCost.toFixed(2)} energy` : 'Direct material cost (USD)'}
          icon={DollarSign}
          accentColor="purple"
          trend={{ value: `${jobs.length} jobs`, isNeutral: true, label: 'total calculated' }}
          onClick={() => navigateTo('/analytics')}
        />
      </div>

      {/* Main Center Grid: Live Active Machines & Production Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Live Active Printers */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-100">
                Active Print Fleet
              </h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-emerald-400 font-semibold">
                {printers.length} Nodes
              </span>
            </div>

            <button
              onClick={() => navigateTo('/printers')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 transition-colors"
            >
              <span>View All Fleet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Grid of printers */}
          {printers.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-8 text-center space-y-3">
              <Printer className="w-8 h-8 text-slate-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-200">No Machines In This Fleet Yet</div>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Add 3D printers to this workspace to view real-time temperatures, camera feeds, and automated dispatch.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => setIsAddPrinterModalOpen(true)}
              >
                Add First Printer
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {printers.slice(0, 6).map(printer => (
                <PrinterCard key={printer.id} printer={printer} />
              ))}
            </div>
          )}
        </div>

        {/* Right Col: Live Production Velocity & Quick Dispatch Queue */}
        <div className="space-y-6">
          {/* Production Output Graph */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Production Velocity (Hours)
              </div>
              <span className="text-[10px] font-mono text-emerald-400 font-bold">
                Avg 78 hrs/day
              </span>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={productionVelocityData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="velocityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    name="Print Hours"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#velocityGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
              <span>Weekly Total: <b className="text-slate-200">546.8 Hours</b></span>
              <button 
                onClick={() => navigateTo('/analytics')}
                className="text-emerald-400 hover:text-emerald-300 font-medium text-[11px]"
              >
                Deep Analytics →
              </button>
            </div>
          </Card>

          {/* Queue Snapshot */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono uppercase tracking-wider text-slate-200 font-bold">
                  Next In Dispatch Queue
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300">
                {queuedJobs.length} Jobs
              </span>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
              {queuedJobs.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 bg-slate-950/40 rounded-lg border border-slate-800/40">
                  <p>Queue is empty</p>
                  <span className="text-[11px] text-slate-600">No jobs waiting for dispatch</span>
                </div>
              ) : (
                queuedJobs.slice(0, 4).map((job, idx) => (
                  <div
                    key={job.id}
                    onClick={() => navigateTo('/queue')}
                    className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900 cursor-pointer transition-all text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-200 truncate pr-2">
                        #{idx + 1} {job.partName}
                      </span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded uppercase font-bold ${
                        job.priority === 'urgent'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : job.priority === 'high'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {job.priority}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span>{job.materialType} • {job.weightGrams}g</span>
                      <span>Est: {Math.floor(job.durationEstimatedMinutes / 60)}h {job.durationEstimatedMinutes % 60}m</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs"
              onClick={() => navigateTo('/queue')}
            >
              Open Production Queue Manager
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
