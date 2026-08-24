import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/common/Button';
import { Tabs } from '../components/common/Tabs';
import { StatusBadge } from '../components/common/Badge';
import { NewJobModal } from '../components/jobs/NewJobModal';
import { JobDetailModal } from '../components/jobs/JobDetailModal';
import { Job } from '../types';
import { 
  Layers, 
  Plus, 
  Search, 
  Clock, 
  Box, 
  Printer, 
  RotateCcw, 
  Trash2, 
  Eye,
  Play,
  Pause,
  AlertCircle,
  FileCode,
  Sparkles,
  RefreshCw,
  SlidersHorizontal
} from 'lucide-react';

export const JobsPage: React.FC = () => {
  const {
    jobs,
    jobsLoading,
    printers,
    currentWorkspace,
    cancelJob,
    createJob,
    pausePrinter,
    resumePrinter,
    navigateTo,
    setSelectedPrinterId
  } = useApp();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewJobModalOpen, setIsNewJobModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const reprintJob = (job: Job) => {
    createJob({
      ...job,
      status: 'queued',
      progressPercent: 0,
      startedAt: undefined,
      completedAt: undefined
    });
  };

  const handleStartBenchy = () => {
    const idlePrinter = printers.find(p => p.status === 'idle') || printers[0];
    createJob({
      partName: '3DBenchy Calibration Speedboat',
      projectName: 'Machine Validation',
      customerName: currentWorkspace?.name || 'In-House QA',
      status: idlePrinter ? 'printing' : 'queued',
      printerId: idlePrinter?.id,
      printerName: idlePrinter?.name,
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
  };

  const statusCounts = useMemo(() => ({
    all: jobs.length,
    printing: jobs.filter(j => j.status === 'printing').length,
    queued: jobs.filter(j => j.status === 'queued').length,
    completed: jobs.filter(j => j.status === 'completed').length,
    failed: jobs.filter(j => j.status === 'failed' || j.status === 'cancelled').length,
  }), [jobs]);

  const tabs = [
    { id: 'all', label: 'All Jobs', count: statusCounts.all },
    { id: 'printing', label: 'In Progress', count: statusCounts.printing },
    { id: 'queued', label: 'Queued', count: statusCounts.queued },
    { id: 'completed', label: 'Completed', count: statusCounts.completed },
    { id: 'failed', label: 'Failed / Cancelled', count: statusCounts.failed },
  ];

  const filteredJobs = useMemo(() => {
    return jobs.filter(j => {
      if (activeTab === 'printing' && j.status !== 'printing') return false;
      if (activeTab === 'queued' && j.status !== 'queued') return false;
      if (activeTab === 'completed' && j.status !== 'completed') return false;
      if (activeTab === 'failed' && j.status !== 'failed' && j.status !== 'cancelled') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = j.partName.toLowerCase().includes(q);
        const matchesCode = j.code.toLowerCase().includes(q);
        const matchesCustomer = j.customerName.toLowerCase().includes(q);
        const matchesMaterial = j.materialType.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesCustomer && !matchesMaterial) {
          return false;
        }
      }
      return true;
    });
  }, [jobs, activeTab, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight flex items-center gap-2.5">
            <span>Print Jobs & Manufacturing Queue</span>
            {jobsLoading && (
              <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />
            )}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Realtime manufacturing queue, slicer telemetry estimates, and machine allocation history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {printers.length > 0 && jobs.length === 0 && (
            <Button
              variant="outline"
              size="sm"
              icon={Sparkles}
              onClick={handleStartBenchy}
            >
              Benchmark Job
            </Button>
          )}

          <Button
            variant="primary"
            icon={Plus}
            onClick={() => setIsNewJobModalOpen(true)}
          >
            Upload & Dispatch Job
          </Button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          size="sm"
        />

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search job name, code, customer..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 font-semibold">Job / Part Name</th>
                <th className="py-3 px-4 font-semibold">Customer / Project</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">Status & Progress</th>
                <th className="py-3 px-4 font-semibold">Material / Mass</th>
                <th className="py-3 px-4 font-semibold">Duration / ETA</th>
                <th className="py-3 px-4 font-semibold">Assigned Machine</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobsLoading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-xs text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
                      <span>Loading workspace print jobs from Supabase...</span>
                    </div>
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-emerald-400 shadow-lg">
                        <Layers className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-semibold text-slate-200">
                        No Print Jobs Recorded
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        This workspace currently has no active or historical manufacturing jobs. Upload a sliced G-code file or launch a benchmark print to get started.
                      </p>
                      <div className="pt-2 flex items-center justify-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          icon={Plus}
                          onClick={() => setIsNewJobModalOpen(true)}
                        >
                          Dispatch First Job
                        </Button>
                        {printers.length > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Sparkles}
                            onClick={handleStartBenchy}
                          >
                            Start Calibration Benchy
                          </Button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                    <div className="space-y-2">
                      <AlertCircle className="w-5 h-5 text-slate-500 mx-auto" />
                      <p>No print jobs match the selected filter criteria.</p>
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => {
                          setActiveTab('all');
                          setSearchQuery('');
                        }}
                      >
                        Clear Filters
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredJobs.map(job => {
                  const isPrinting = job.status === 'printing';
                  const isPaused = job.status === 'paused';
                  return (
                    <tr
                      key={job.id}
                      onClick={() => setSelectedJob(job)}
                      className="border-b border-slate-800/80 hover:bg-slate-800/40 cursor-pointer transition-colors text-xs group"
                    >
                      {/* Name & Code */}
                      <td className="py-3.5 px-4">
                        <div>
                          <div className="font-semibold text-slate-100 flex items-center gap-1.5 group-hover:text-emerald-300 transition-colors">
                            <span>{job.partName}</span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5 flex items-center gap-1.5">
                            <span className="text-emerald-400">{job.code}</span>
                            <span>•</span>
                            <span className="text-slate-500">{job.projectName}</span>
                          </div>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-3.5 px-4 font-medium text-slate-300">
                        {job.customerName}
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4">
                        <StatusBadge status={job.priority} size="xs" />
                      </td>

                      {/* Status & Progress */}
                      <td className="py-3.5 px-4 min-w-[170px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <StatusBadge status={job.status} pulse={isPrinting} size="xs" />
                            {(isPrinting || isPaused) && (
                              <span className="font-mono text-[11px] font-bold text-emerald-400">
                                {job.progressPercent}%
                              </span>
                            )}
                          </div>
                          {(isPrinting || isPaused) && (
                            <div className="w-full bg-slate-800 rounded-full h-1 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isPaused ? 'bg-amber-400' : 'bg-emerald-500'}`}
                                style={{ width: `${job.progressPercent}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Material */}
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full border border-slate-600 inline-block"
                            style={{ backgroundColor: job.materialColorHex || '#1e293b' }}
                          />
                          <span>{job.materialType}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{job.weightGrams}g • ${job.costAud?.toFixed(2) || '18.50'}</div>
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        <div>{Math.floor(job.durationEstimatedMinutes / 60)}h {job.durationEstimatedMinutes % 60}m</div>
                        {job.startedAt && (
                          <div className="text-[10px] text-slate-500">
                            Started {new Date(job.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </td>

                      {/* Assigned Machine */}
                      <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                        {job.printerName ? (
                          <button
                            onClick={() => {
                              if (job.printerId) {
                                setSelectedPrinterId(job.printerId);
                                navigateTo(`/printers/${job.printerId}`);
                              }
                            }}
                            className="font-mono text-xs text-emerald-400 hover:underline flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3" />
                            <span>{job.printerName}</span>
                          </button>
                        ) : (
                          <span className="text-slate-500 font-mono text-[11px]">Unassigned (Queue)</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedJob(job)}
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                            title="View Full Job Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {(job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') && (
                            <button
                              onClick={() => reprintJob(job)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                              title="Reprint Job"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {job.status !== 'completed' && job.status !== 'failed' && job.status !== 'cancelled' && (
                            <button
                              onClick={() => cancelJob(job.id)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors"
                              title="Cancel / Abort Job"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Job Modal */}
      <NewJobModal
        isOpen={isNewJobModalOpen}
        onClose={() => setIsNewJobModalOpen(false)}
      />

      {/* Job Detail Modal */}
      <JobDetailModal
        job={selectedJob}
        isOpen={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        onReprint={reprintJob}
        onCancel={cancelJob}
        onPause={pausePrinter}
        onResume={resumePrinter}
        onNavigateToPrinter={(printerId) => {
          setSelectedPrinterId(printerId);
          navigateTo(`/printers/${printerId}`);
        }}
      />
    </div>
  );
};
