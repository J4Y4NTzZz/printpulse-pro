import React from 'react';

interface StatusIndicatorProps {
  status: 'online' | 'printing' | 'paused' | 'attention' | 'offline' | 'idle' | string;
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md' | 'lg';
  showPulse?: boolean;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  label,
  sublabel,
  size = 'md',
  showPulse = true
}) => {
  const getColors = () => {
    switch (status.toLowerCase()) {
      case 'online':
      case 'printing':
      case 'active':
      case 'operational':
        return {
          dot: 'bg-emerald-400',
          ping: 'bg-emerald-400',
          text: 'text-emerald-400',
          defaultLabel: 'OPERATIONAL'
        };
      case 'idle':
      case 'ready':
        return {
          dot: 'bg-slate-400',
          ping: 'bg-slate-400',
          text: 'text-slate-300',
          defaultLabel: 'IDLE'
        };
      case 'paused':
      case 'warning':
      case 'attention':
        return {
          dot: 'bg-amber-400',
          ping: 'bg-amber-400',
          text: 'text-amber-400',
          defaultLabel: 'ATTENTION REQUIRED'
        };
      case 'offline':
      case 'error':
      case 'stopped':
        return {
          dot: 'bg-rose-400',
          ping: 'bg-rose-400',
          text: 'text-rose-400',
          defaultLabel: 'OFFLINE'
        };
      default:
        return {
          dot: 'bg-slate-400',
          ping: 'bg-slate-400',
          text: 'text-slate-400',
          defaultLabel: status.toUpperCase()
        };
    }
  };

  const colors = getColors();

  const dotSize = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5'
  };

  return (
    <div className="inline-flex items-center gap-2">
      <span className="relative flex items-center justify-center">
        {showPulse && (status === 'online' || status === 'printing' || status === 'attention') && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-70 ${colors.ping}`} />
        )}
        <span className={`relative inline-flex rounded-full ${dotSize[size]} ${colors.dot}`} />
      </span>
      {(label || sublabel) && (
        <div className="flex flex-col">
          <span className={`font-mono text-xs font-semibold tracking-wider uppercase ${colors.text}`}>
            {label || colors.defaultLabel}
          </span>
          {sublabel && (
            <span className="text-[11px] text-slate-400 font-sans">{sublabel}</span>
          )}
        </div>
      )}
    </div>
  );
};
