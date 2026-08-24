import React from 'react';
import { Job } from '../../types';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/Badge';
import {
  Layers,
  Clock,
  Box,
  Printer,
  DollarSign,
  Calendar,
  User,
  Sliders,
  FileCode,
  RotateCcw,
  Trash2,
  Play,
  Pause,
  AlertTriangle,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

interface JobDetailModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onReprint?: (job: Job) => void;
  onCancel?: (jobId: string) => void;
  onPause?: (printerId: string) => void;
  onResume?: (printerId: string) => void;
  onNavigateToPrinter?: (printerId: string) => void;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({
  job,
  isOpen,
  onClose,
  onReprint,
  onCancel,
  onPause,
  onResume,
  onNavigateToPrinter
}) => {
  if (!job) return null;

  const isPrinting = job.status === 'printing';
  const isPaused = job.status === 'paused';
  const isQueued = job.status === 'queued';
  const isComplete = job.status === 'completed';
  const isFailed = job.status === 'failed' || job.status === 'cancelled';

  // Format dates
  const formatTimestamp = (iso?: string) => {
    if (!iso) return '—';
    try {
      const date = new Date(iso);
      return date.toLocaleString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  };

  const estimatedHours = Math.floor(job.durationEstimatedMinutes / 60);
  const estimatedMins = job.durationEstimatedMinutes % 60;

  const actualHours = job.durationActualMinutes !== undefined ? Math.floor(job.durationActualMinutes / 60) : null;
  const actualMins = job.durationActualMinutes !== undefined ? job.durationActualMinutes % 60 : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={job.partName}
      subtitle={`Job Reference: ${job.code} • ${job.projectName}`}
      maxWidth="lg"
    >
      <div className="space-y-6">
        {/* Top Status and Progress Banner */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400 font-semibold uppercase">
                Manufacturing Status:
              </span>
              <StatusBadge status={job.status} pulse={isPrinting} size="sm" />
              <StatusBadge status={job.priority} size="xs" />
            </div>

            <div className="text-right">
              <span className="text-xs font-mono text-slate-400">Completion: </span>
              <span className="font-mono text-sm font-bold text-emerald-400">
                {job.progressPercent}%
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isComplete
                  ? 'bg-emerald-500'
                  : isFailed
                  ? 'bg-rose-500'
                  : isPaused
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${job.progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>
              Layer {job.layerCurrent} of {job.layerCountTotal}
            </span>
            <span>
              {isPrinting ? 'Estimated Time Remaining' : 'Nominal Duration'}: {estimatedHours}h {estimatedMins}m
            </span>
          </div>
        </div>

        {/* Specifications Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Machine & Production Specs */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
              <Printer className="w-4 h-4 text-emerald-400" />
              <span>Machine Allocation</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Assigned Machine:</span>
                {job.printerName ? (
                  <button
                    onClick={() => {
                      if (job.printerId && onNavigateToPrinter) {
                        onNavigateToPrinter(job.printerId);
                      }
                    }}
                    className="font-mono text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <span>{job.printerName}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                ) : (
                  <span className="text-slate-500 font-mono">Unassigned (In Queue)</span>
                )}
              </div>

              <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Customer / Account:</span>
                <span className="text-slate-200 font-medium">{job.customerName}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Operator In Charge:</span>
                <span className="text-slate-200 font-mono">{job.operatorName}</span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-slate-400">G-code File:</span>
                <span className="text-slate-300 font-mono truncate max-w-[180px]">
                  {job.fileName || `${job.partName.toLowerCase().replace(/\s+/g, '_')}.gcode`}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Material & Slicer Profile */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
              <Box className="w-4 h-4 text-cyan-400" />
              <span>Material & Slicing</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Material Type:</span>
                <span className="font-mono font-semibold text-slate-200">{job.materialType}</span>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Color / Shading:</span>
                <div className="flex items-center gap-1.5 font-mono">
                  <span
                    className="w-3 h-3 rounded-full border border-slate-600 inline-block"
                    style={{ backgroundColor: job.materialColorHex || '#1e293b' }}
                  />
                  <span className="text-slate-200">{job.materialColor}</span>
                </div>
              </div>

              <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Estimated Mass:</span>
                <span className="font-mono text-slate-200">{job.weightGrams} grams</span>
              </div>

              <div className="flex items-center justify-between py-1">
                <span className="text-slate-400">Slicer Preset / Infill:</span>
                <span className="font-mono text-slate-300">
                  {job.slicerProfile} ({job.infillPercent}% infill)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Timeline & Economics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Started At</span>
            </div>
            <div className="font-mono text-xs text-slate-200 font-semibold">
              {formatTimestamp(job.startedAt)}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Completed / Closed</span>
            </div>
            <div className="font-mono text-xs text-slate-200 font-semibold">
              {formatTimestamp(job.completedAt)}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 mb-1">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span>Calculated Production Cost</span>
            </div>
            <div className="font-mono text-sm text-emerald-400 font-bold">
              ${job.costAud?.toFixed(2) || '24.50'} AUD
            </div>
          </div>
        </div>

        {/* Notes or Failure Reason */}
        {job.failureReason && (
          <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-3.5 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <div className="font-semibold text-rose-300">Failure / Abort Reason:</div>
              <div className="text-slate-300 font-mono text-[11px]">{job.failureReason}</div>
            </div>
          </div>
        )}

        {job.notes && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
            <span className="font-mono text-slate-400 text-[11px]">Production Operator Notes:</span>
            <p className="text-slate-300">{job.notes}</p>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <div className="flex items-center gap-2">
            {(isComplete || isFailed) && onReprint && (
              <Button
                variant="secondary"
                size="sm"
                icon={RotateCcw}
                onClick={() => {
                  onReprint(job);
                  onClose();
                }}
              >
                Reprint Job
              </Button>
            )}

            {isPrinting && job.printerId && onPause && (
              <Button
                variant="secondary"
                size="sm"
                icon={Pause}
                onClick={() => {
                  onPause(job.printerId!);
                }}
              >
                Pause Printer
              </Button>
            )}

            {isPaused && job.printerId && onResume && (
              <Button
                variant="primary"
                size="sm"
                icon={Play}
                onClick={() => {
                  onResume(job.printerId!);
                }}
              >
                Resume Print
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isComplete && !isFailed && onCancel && (
              <Button
                variant="danger"
                size="sm"
                icon={Trash2}
                onClick={() => {
                  onCancel(job.id);
                  onClose();
                }}
              >
                Cancel Job
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
