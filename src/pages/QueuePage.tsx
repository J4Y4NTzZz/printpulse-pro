import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { StatusBadge } from '../components/common/Badge';
import { 
  SlidersHorizontal, 
  ArrowUp, 
  ArrowDown, 
  Play, 
  Trash2, 
  Clock, 
  Box, 
  Printer, 
  Sparkles, 
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const QueuePage: React.FC = () => {
  const {
    queuedJobs,
    printers,
    reorderQueue,
    assignPrinterToJob,
    cancelJob,
    showToast,
    navigateTo
  } = useApp();

  const [selectedPrinterForJob, setSelectedPrinterForJob] = useState<{ [jobId: string]: string }>({});

  const availablePrinters = printers.filter(p => p.status === 'idle');

  const totalQueueMinutes = queuedJobs.reduce((acc, j) => acc + j.durationEstimatedMinutes, 0);
  const totalQueueGrams = queuedJobs.reduce((acc, j) => acc + j.weightGrams, 0);

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    reorderQueue(index, index - 1);
  };

  const handleMoveDown = (index: number) => {
    if (index === queuedJobs.length - 1) return;
    reorderQueue(index, index + 1);
  };

  const handleAutoDispatch = () => {
    if (availablePrinters.length === 0) {
      showToast({
        title: 'No Machines Available',
        message: 'All printers currently running or requiring attention.',
        type: 'warning'
      });
      return;
    }
    if (queuedJobs.length === 0) {
      showToast({
        title: 'Queue Empty',
        message: 'No print jobs waiting in queue.',
        type: 'info'
      });
      return;
    }

    // Assign top job to first available printer
    const topJob = queuedJobs[0];
    const targetPrinter = availablePrinters[0];
    assignPrinterToJob(topJob.id, targetPrinter.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
              Smart Dispatch Engine
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">
              {availablePrinters.length} Machines Ready
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Production Dispatch Queue
          </h1>
          <p className="text-xs text-slate-400">
            Reorder production priority, allocate compatible filaments, and auto-dispatch to available nodes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            icon={Sparkles}
            onClick={handleAutoDispatch}
            disabled={availablePrinters.length === 0 || queuedJobs.length === 0}
          >
            Auto-Dispatch Next Batch
          </Button>
        </div>
      </div>

      {/* Queue Metrics row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <span className="text-slate-400 text-xs font-mono uppercase tracking-wider block">
            Queued Workload
          </span>
          <div className="text-2xl font-bold font-mono text-slate-100 mt-1">
            {queuedJobs.length} <span className="text-xs text-slate-500 font-normal">Pending Jobs</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {Math.floor(totalQueueMinutes / 60)}h {totalQueueMinutes % 60}m total machine time
          </p>
        </Card>

        <Card className="p-4">
          <span className="text-slate-400 text-xs font-mono uppercase tracking-wider block">
            Required Filament Mass
          </span>
          <div className="text-2xl font-bold font-mono text-slate-100 mt-1">
            {(totalQueueGrams / 1000).toFixed(2)} <span className="text-xs text-slate-500 font-normal">kg</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Across 5 polymer blends
          </p>
        </Card>

        <Card className="p-4">
          <span className="text-slate-400 text-xs font-mono uppercase tracking-wider block">
            Idle Machines Available
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            {availablePrinters.length} <span className="text-xs text-slate-500 font-normal">/ {printers.length} Nodes</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Ready for instant thermal preheat
          </p>
        </Card>
      </div>

      {/* Queue List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-mono uppercase tracking-wider">
          <span>Priority Sequence</span>
          <span>Manual Assignment & Dispatch</span>
        </div>

        {queuedJobs.length === 0 ? (
          <div className="py-16 text-center bg-slate-900/60 border border-slate-800 rounded-2xl p-8">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <h3 className="text-base font-bold text-slate-200">Queue is Clear!</h3>
            <p className="text-xs text-slate-400 mt-1">
              All scheduled jobs have been dispatched to the machine fleet.
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => navigateTo('/jobs')}
            >
              Add Jobs from Library
            </Button>
          </div>
        ) : (
          queuedJobs.map((job, idx) => {
            const currentSelectedPrinter = selectedPrinterForJob[job.id] || availablePrinters[0]?.id || '';

            return (
              <div
                key={job.id}
                className="bg-slate-900 border border-slate-800/90 hover:border-slate-700 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
              >
                {/* Reorder Buttons & Sequence Num */}
                <div className="flex items-center gap-3">
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => handleMoveUp(idx)}
                      disabled={idx === 0}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 transition-colors"
                      title="Move Up in Priority"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveDown(idx)}
                      disabled={idx === queuedJobs.length - 1}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 transition-colors"
                      title="Move Down in Priority"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center font-mono font-bold text-xs text-slate-300">
                    #{idx + 1}
                  </div>

                  {/* Part Details */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-slate-100 truncate">
                        {job.partName}
                      </h4>
                      <StatusBadge status={job.priority} size="xs" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-mono mt-0.5">
                      <span>{job.customerName}</span>
                      <span>•</span>
                      <span className="text-emerald-400">{job.materialType}</span>
                      <span>•</span>
                      <span>{job.weightGrams}g</span>
                      <span>•</span>
                      <span>Est {Math.floor(job.durationEstimatedMinutes / 60)}h {job.durationEstimatedMinutes % 60}m</span>
                    </div>
                  </div>
                </div>

                {/* Dispatch Selector & Actions */}
                <div className="flex items-center gap-2.5">
                  <select
                    value={currentSelectedPrinter}
                    onChange={e => setSelectedPrinterForJob({ ...selectedPrinterForJob, [job.id]: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                  >
                    {availablePrinters.length === 0 ? (
                      <option value="">No Idle Machines</option>
                    ) : (
                      availablePrinters.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.model})
                        </option>
                      ))
                    )}
                  </select>

                  <Button
                    variant="primary"
                    size="sm"
                    icon={Play}
                    disabled={!currentSelectedPrinter}
                    onClick={() => assignPrinterToJob(job.id, currentSelectedPrinter)}
                  >
                    Dispatch Now
                  </Button>

                  <button
                    onClick={() => cancelJob(job.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                    title="Remove from queue"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
