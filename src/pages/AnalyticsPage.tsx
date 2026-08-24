import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { productionVelocityData, materialUsageData, fleetFailureStats } from '../data/mockData';
import { Card, KPICard } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { 
  BarChart3, 
  TrendingUp, 
  PieChart, 
  Activity, 
  Download, 
  Calendar, 
  Zap, 
  ShieldCheck, 
  AlertTriangle 
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart as RePieChart,
  Pie,
  Cell
} from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const {
    showToast
  } = useApp();

  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');

  const COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#8b5cf6', '#f43f5e'];

  const handleExportCsv = () => {
    showToast({
      title: 'Production Report Exported',
      message: 'Generated CSV export of all machine telemetry & job durations.',
      type: 'success'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Production & Fleet Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manufacturing throughput, uptime metrics, failure root-causes, and material consumption.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs font-mono">
            {(['7d', '30d', '90d'] as const).map(tf => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                  timeframe === tf ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf.toUpperCase()}
              </button>
            ))}
          </div>

          <Button variant="secondary" size="sm" icon={Download} onClick={handleExportCsv}>
            Export CSV Report
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Overall Success Rate"
          value="96.4%"
          subtitle="124 completed, 5 failures"
          icon={ShieldCheck}
          accentColor="emerald"
          trend={{ value: '+1.2%', isPositive: true }}
        />
        <KPICard
          title="Average Print Duration"
          value="5h 22m"
          subtitle="Per scheduled production batch"
          icon={Activity}
          accentColor="cyan"
          trend={{ value: '-14m', isPositive: true }}
        />
        <KPICard
          title="Total Farm Print Hours"
          value="1,842.5 hrs"
          subtitle="Last 30 rolling operational days"
          icon={TrendingUp}
          accentColor="amber"
          trend={{ value: '+18.4%', isPositive: true }}
        />
        <KPICard
          title="Power Consumed (Est)"
          value="412 kWh"
          subtitle="$57.68 electricity overhead"
          icon={Zap}
          accentColor="purple"
          trend={{ value: '0.22 kWh/hr', isNeutral: true }}
        />
      </div>

      {/* Charts Row 1: Fleet Utilization Over Time */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Fleet Operational Velocity & Machine Uptime (Hours)
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Aggregate toolhead active extrusion time across all connected nodes
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-400 font-bold">
            Target: 80 hrs/day
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={productionVelocityData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <defs>
                <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                labelStyle={{ color: '#94a3b8' }}
              />
              <Area
                type="monotone"
                dataKey="hours"
                name="Fleet Print Hours"
                stroke="#10b981"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorHours)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Charts Row 2: Material Consumption & Failure Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Material Consumption Bar Chart */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Material Consumption by Polymer Blend (kg)
            </h3>
            <span className="text-xs font-mono text-cyan-400 font-bold">
              Total: 96.2 kg
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={materialUsageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="material" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Bar dataKey="kg" name="Consumed (kg)" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Failure Breakdown Pie Chart */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Failure Root-Cause Analysis (5 Incidents)
            </h3>
            <span className="text-xs font-mono text-rose-400 font-bold">
              3.6% Defect Rate
            </span>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={fleetFailureStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="cause"
                >
                  {fleetFailureStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Legend />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
