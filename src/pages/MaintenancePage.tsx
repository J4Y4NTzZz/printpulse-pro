import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { 
  Wrench, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Printer, 
  ShieldCheck, 
  Calendar 
} from 'lucide-react';

export const MaintenancePage: React.FC = () => {
  const { maintenanceTasks, completeMaintenanceTask, printers, showToast } = useApp();
  const [filter, setFilter] = useState<'all' | 'due' | 'completed'>('all');
  const [selectedTask, setSelectedTask] = useState<any | null>(null);

  const filteredTasks = maintenanceTasks.filter(t => {
    if (filter === 'due') return t.status === 'due' || t.status === 'overdue';
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  const handleComplete = (id: string, name: string) => {
    completeMaintenanceTask(id);
    showToast({
      title: 'Maintenance Logged',
      message: `Completed "${name}". Service interval reset to 150 hours.`,
      type: 'success'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Preventive Maintenance Schedule
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Automated service checklists, linear rail lubrication, nozzle swaps, and belt tension logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs font-mono">
            {(['all', 'due', 'completed'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded font-semibold transition-colors ${
                  filter === f ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.map(task => {
          const isDue = task.status === 'due' || task.status === 'overdue';
          const isDone = task.status === 'completed';

          return (
            <Card
              key={task.id}
              className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                task.status === 'overdue' ? 'border-rose-500/40 bg-rose-950/10' : ''
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`p-2.5 rounded-xl border mt-0.5 shrink-0 ${
                  isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : isDue
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}>
                  <Wrench className="w-4 h-4" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-100 truncate">
                      {task.title}
                    </h3>
                    <StatusBadge status={task.status} size="xs" />
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {task.instructions}
                  </p>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 mt-1">
                    <span className="text-emerald-400">{task.printerName}</span>
                    <span>•</span>
                    <span>Est Duration: {task.estimatedDurationMins}m</span>
                    <span>•</span>
                    <span>Remaining: {task.hoursRemaining}h</span>
                    <span>•</span>
                    <span>Assigned: {task.assignedTo}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isDone ? (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={CheckCircle2}
                    onClick={() => handleComplete(task.id, task.title)}
                  >
                    Mark Serviced
                  </Button>
                ) : (
                  <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed {task.lastPerformed}</span>
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
