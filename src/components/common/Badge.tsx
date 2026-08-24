import React from 'react';
import { PrinterStatus, JobStatus, JobPriority, SeverityType } from '../../types';

interface StatusBadgeProps {
  status: PrinterStatus | JobStatus | JobPriority | SeverityType | string;
  size?: 'xs' | 'sm' | 'md';
  pulse?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'sm',
  pulse = false,
  className = ''
}) => {
  const getStyles = () => {
    switch (status.toLowerCase()) {
      case 'printing':
      case 'active':
      case 'optimal':
      case 'success':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          dot: 'bg-emerald-400',
          label: 'Printing'
        };
      case 'heating':
        return {
          bg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
          dot: 'bg-amber-400',
          label: 'Heating'
        };
      case 'cancelling':
        return {
          bg: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
          dot: 'bg-rose-400',
          label: 'Cancelling'
        };
      case 'idle':
        return {
          bg: 'bg-slate-500/10 border-slate-500/30 text-slate-300',
          dot: 'bg-slate-400',
          label: 'Idle / Ready'
        };
      case 'paused':
        return {
          bg: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
          dot: 'bg-amber-400',
          label: 'Paused'
        };
      case 'attention':
      case 'warning':
      case 'due':
      case 'low_stock':
        return {
          bg: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
          dot: 'bg-amber-400',
          label: 'Attention'
        };
      case 'offline':
      case 'failed':
      case 'danger':
      case 'cancelled':
      case 'overdue':
      case 'critical':
      case 'error':
        return {
          bg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
          dot: 'bg-rose-400',
          label: status === 'offline' ? 'Offline' : status === 'failed' ? 'Failed' : status === 'error' ? 'Error' : 'Critical'
        };
      case 'queued':
      case 'upcoming':
      case 'info':
        return {
          bg: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300',
          dot: 'bg-cyan-400',
          label: 'Queued'
        };
      case 'completed':
      case 'complete':
        return {
          bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          dot: 'bg-emerald-400',
          label: 'Completed'
        };
      case 'maintenance':
        return {
          bg: 'bg-purple-500/10 border-purple-500/30 text-purple-300',
          dot: 'bg-purple-400',
          label: 'Maintenance'
        };
      case 'urgent':
        return {
          bg: 'bg-rose-500/20 border-rose-500/40 text-rose-300',
          dot: 'bg-rose-400',
          label: 'URGENT'
        };
      case 'high':
        return {
          bg: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
          dot: 'bg-amber-400',
          label: 'HIGH'
        };
      case 'normal':
        return {
          bg: 'bg-slate-600/15 border-slate-600/30 text-slate-300',
          dot: 'bg-slate-400',
          label: 'NORMAL'
        };
      case 'low':
        return {
          bg: 'bg-slate-700/20 border-slate-700/40 text-slate-400',
          dot: 'bg-slate-500',
          label: 'LOW'
        };
      default:
        return {
          bg: 'bg-slate-800 border-slate-700 text-slate-300',
          dot: 'bg-slate-400',
          label: status
        };
    }
  };

  const info = getStyles();

  const sizeClasses = {
    xs: 'text-[10px] px-1.5 py-0.5 gap-1',
    sm: 'text-xs px-2 py-0.5 gap-1.5',
    md: 'text-xs px-2.5 py-1 gap-1.5'
  };

  return (
    <span
      className={`inline-flex items-center font-mono font-medium rounded border tracking-wide uppercase ${info.bg} ${sizeClasses[size]} ${className}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {(pulse || status === 'printing') && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${info.dot}`} />
        )}
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${info.dot}`} />
      </span>
      <span>{info.label}</span>
    </span>
  );
};
