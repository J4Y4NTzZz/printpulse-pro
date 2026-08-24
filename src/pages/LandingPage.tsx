import React from 'react';
import { useApp } from '../context/AppContext';
import { Button } from '../components/common/Button';
import { 
  Radio, 
  Layers, 
  Video, 
  ShieldCheck, 
  Activity, 
  BarChart3, 
  Cpu, 
  CheckCircle2, 
  ArrowRight, 
  Play, 
  Flame, 
  Zap,
  Box
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { navigateTo, setAuthMode, isAuthenticated } = useApp();

  const handleSignInClick = () => {
    if (isAuthenticated) {
      navigateTo('/dashboard');
    } else {
      setAuthMode('signin');
      navigateTo('/auth');
    }
  };

  const handleSignUpClick = () => {
    if (isAuthenticated) {
      navigateTo('/dashboard');
    } else {
      setAuthMode('signup');
      navigateTo('/auth');
    }
  };

  const handleEnterConsole = () => {
    if (isAuthenticated) {
      navigateTo('/dashboard');
    } else {
      setAuthMode('signin');
      navigateTo('/auth');
    }
  };

  const handleCameraWall = () => {
    if (isAuthenticated) {
      navigateTo('/monitor');
    } else {
      setAuthMode('signin');
      navigateTo('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950 flex flex-col">
      {/* Top Marketing Nav */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Radio className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-base tracking-tight text-slate-100">
              PrintPulse
            </span>
            <span className="text-[10px] font-mono font-extrabold px-1.5 py-0.2 rounded bg-emerald-500 text-slate-950">
              PRO
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={handleSignInClick}>
            {isAuthenticated ? 'Enter Console' : 'Sign In'}
          </Button>
          <Button variant="primary" size="sm" icon={ArrowRight} iconPosition="right" onClick={handleSignUpClick}>
            {isAuthenticated ? 'Launch Live Fleet OS' : 'Create Account'}
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 px-6 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>NEXT-GEN B2B 3D PRINTING OPERATIONS PLATFORM</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-100 tracking-tight leading-tight">
          Industrial Fleet Orchestration <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
            For Professional 3D Print Farms
          </span>
        </h1>

        <p className="text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Monitor multi-brand printer fleets in real time, view low-latency 1080p camera feeds with AI anomaly detection, automate queue scheduling, and analyze production economics.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            variant="primary"
            size="lg"
            icon={ArrowRight}
            iconPosition="right"
            onClick={handleEnterConsole}
          >
            Enter Operations Console
          </Button>
          <Button
            variant="secondary"
            size="lg"
            icon={Video}
            onClick={handleCameraWall}
          >
            Live Multi-Camera Wall
          </Button>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-12 px-6 max-w-6xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-100">
              Low-Latency Video & AI Anomaly Detection
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Watch 1080p WebRTC camera feeds across all machines simultaneously. Autonomous vision algorithms catch layer shifts and spaghetti failures before wasting filament.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-100">
              Smart Queue & Slicer Integration
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Drag-and-drop production queue dispatcher automatically matches queued G-code jobs with compatible idle printers based on loaded filament and nozzle size.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-slate-100">
              Factory Economics & OEE Analytics
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Complete cost breakdowns factoring polymer mass, machine depreciation, operator labor, and electricity overhead to calculate accurate profit margins.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-slate-800/80 text-center text-xs text-slate-500 font-mono">
        PrintPulse Pro • Enterprise 3D Printing Operations Platform • v2.4
      </footer>
    </div>
  );
};
