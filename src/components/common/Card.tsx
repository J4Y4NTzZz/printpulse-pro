import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  id?: string;
  onClick?: () => void;
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  id,
  onClick,
  hover = false
}) => {
  return (
    <div
      id={id}
      onClick={onClick}
      className={`bg-slate-900/90 border border-slate-800/90 rounded-xl transition-all duration-150 backdrop-blur-sm ${
        hover ? 'hover:border-slate-700/90 hover:bg-slate-900 cursor-pointer shadow-lg shadow-black/20' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

interface KPICardProps {
  id?: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  trend?: {
    value: string;
    isPositive?: boolean;
    isNeutral?: boolean;
    label?: string;
  };
  accentColor?: 'emerald' | 'cyan' | 'amber' | 'indigo' | 'purple' | 'slate';
  badge?: string;
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({
  id,
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentColor = 'emerald',
  badge,
  onClick
}) => {
  const accentStyles = {
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    slate: 'text-slate-400 bg-slate-800/60 border-slate-700/50'
  };

  return (
    <div
      id={id}
      onClick={onClick}
      className={`bg-slate-900/95 border border-slate-800/90 rounded-xl p-4 transition-all duration-150 relative overflow-hidden ${
        onClick ? 'hover:border-slate-700 cursor-pointer hover:bg-slate-900' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-medium">
          {title}
        </span>
        <div className={`p-2 rounded-lg border ${accentStyles[accentColor]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <div className="text-2xl font-bold font-mono text-slate-100 tracking-tight">
          {value}
        </div>
        {badge && (
          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
            {badge}
          </span>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
          {subtitle && <span className="truncate">{subtitle}</span>}
          {trend && (
            <span
              className={`font-mono text-xs flex items-center gap-1 font-medium ${
                trend.isNeutral
                  ? 'text-slate-400'
                  : trend.isPositive
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              <span>{trend.isPositive ? '↑' : trend.isNeutral ? '•' : '↓'}</span>
              <span>{trend.value}</span>
              {trend.label && <span className="text-slate-500 ml-0.5">{trend.label}</span>}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
