import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Button } from '../common/Button';
import { Radio, Building2, ArrowRight, Loader2, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export const WorkspaceSetupScreen: React.FC = () => {
  const { createWorkspace, userProfile, user, signOut } = useApp();
  const [workspaceName, setWorkspaceName] = useState('Apex Manufacturing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = workspaceName.trim();
    if (!trimmed) {
      setErrorMessage('Please provide a name for your fleet workspace.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await createWorkspace(trimmed);
      // createWorkspace in AppContext will update state and seamlessly transition to dashboard
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to create your workspace. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950 flex flex-col justify-between relative overflow-hidden">
      {/* Background Subtle Grid Effect */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" 
      />

      {/* Glow highlight */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 px-6 py-6 flex items-center justify-between border-b border-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-slate-100 font-sans">
                PrintPulse
              </span>
              <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-emerald-500 text-slate-950">
                PRO
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500 tracking-wider">
              FLEET ONBOARDING
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">
            Logged in as <strong className="text-slate-200">{user?.email}</strong>
          </span>
          <Button variant="ghost" size="sm" onClick={() => signOut()}>
            Sign Out
          </Button>
        </div>
      </header>

      {/* Central Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-md space-y-6">
            {/* Top Icon Badge */}
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-inner">
                <Building2 className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 uppercase tracking-wider">
                Step 1 of 1 • Workspace Setup
              </span>
            </div>

            {/* Title & Description */}
            <div className="space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
                Create your workspace
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Your workspace is the operational home for your entire print fleet. Connect physical cells, assign operator permissions, and monitor telemetry.
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono animate-fadeIn flex items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0 animate-pulse" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Workspace Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-mono font-medium text-slate-300">
                  Workspace Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Apex Manufacturing or Cell A Labs"
                    disabled={isSubmitting}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-sans"
                  />
                </div>
                <p className="text-[11px] text-slate-500 font-mono">
                  You can rename or add additional production workspaces later.
                </p>
              </div>

              {/* Highlights */}
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2 text-xs text-slate-300 font-mono">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Multi-printer real-time fleet orchestration</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Automatic Row-Level Security (RLS) isolation</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Live telemetry, G-code dispatch & thermal safety</span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full justify-center text-sm py-3"
                  icon={isSubmitting ? Loader2 : ArrowRight}
                  iconPosition="right"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Provisioning Workspace...' : 'Create Workspace'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-4 px-6 text-center border-t border-slate-900 text-xs font-mono text-slate-500">
        PrintPulse Pro • Enterprise Industrial Fleet OS • Powered by Supabase
      </footer>
    </div>
  );
};
