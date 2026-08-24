import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { Button } from '../components/common/Button';
import { 
  Radio, 
  Lock, 
  Mail, 
  ArrowRight, 
  User, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldCheck,
  Cpu,
  Layers,
  ChevronLeft,
  Loader2,
  KeyRound
} from 'lucide-react';

interface AuthPageProps {
  initialMode?: 'signin' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode }) => {
  const { authMode, setAuthMode, navigateTo, showToast } = useApp();
  
  const mode = initialMode || authMode;
  const isSignUp = mode === 'signup';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Clear errors when toggling mode
  const handleSwitchMode = (newMode: 'signin' | 'signup') => {
    setAuthMode(newMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const translateAuthError = (err: any): string => {
    if (!err) return 'An unexpected authentication error occurred.';
    const msg = (err.message || err.error_description || String(err)).toLowerCase();

    if (msg.includes('invalid login credentials') || msg.includes('invalid grant') || msg.includes('invalid credentials')) {
      return 'Email or password is incorrect.';
    }
    if (msg.includes('user already registered') || msg.includes('already exists')) {
      return 'This email is already registered. Please sign in instead.';
    }
    if (msg.includes('password should be at least') || msg.includes('weak password') || msg.includes('password is too short')) {
      return "Your password must meet Supabase's password requirements (at least 6 characters).";
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('connect')) {
      return 'Unable to connect to PrintPulse right now. Please check your connection and try again.';
    }
    return err.message || 'Unable to complete authentication. Please try again.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter your email and password.');
      return;
    }

    if (isSignUp) {
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
    }

    if (!isSupabaseConfigured) {
      setErrorMessage('Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured. Please add them in project settings.');
      return;
    }

    setIsLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim() || undefined,
              role: 'Operator'
            }
          }
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          showToast({
            title: 'Welcome to PrintPulse Pro',
            message: `Account created for ${trimmedEmail}. Fleet OS initialized.`,
            type: 'success'
          });
          navigateTo('/dashboard');
        } else if (data.user) {
          setSuccessMessage('Account registered! If confirmation is enabled on your Supabase project, please verify your email before signing in.');
          showToast({
            title: 'Verification Email Sent',
            message: 'Please check your inbox to confirm your account.',
            type: 'info'
          });
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          showToast({
            title: 'Authenticated',
            message: `Welcome back, ${data.user.email}.`,
            type: 'success'
          });
          navigateTo('/dashboard');
        }
      }
    } catch (err: any) {
      const friendlyError = translateAuthError(err);
      setErrorMessage(friendlyError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950 flex flex-col justify-between relative overflow-hidden">
      {/* Background Subtle Ambience Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 sm:w-[600px] h-96 sm:h-[400px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 right-10 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar / Back to Landing */}
      <header className="px-6 py-5 max-w-7xl mx-auto w-full flex items-center justify-between z-10">
        <button
          onClick={() => navigateTo('/landing')}
          className="flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors group"
        >
          <ChevronLeft className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
          <span>BACK TO HOMEPAGE</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono text-emerald-400/90 font-medium tracking-wider uppercase">
            OPERATIONS GATEWAY
          </span>
        </div>
      </header>

      {/* Main Auth Card Container */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 z-10">
        <div className="w-full max-w-md space-y-6">
          {/* Brand & Heading */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mb-1 shadow-lg shadow-emerald-950/40">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            
            <div className="flex items-center justify-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-100 font-sans">
                PRINTPULSE
              </h1>
              <span className="text-xs font-mono font-extrabold px-2 py-0.5 rounded bg-emerald-500 text-slate-950">
                PRO
              </span>
            </div>

            <p className="text-xs font-medium text-slate-300 font-sans">
              Operations Intelligence for Your Print Fleet
            </p>
            <p className="text-[11px] text-slate-400 max-w-xs mx-auto leading-relaxed">
              Monitor and manage your production fleet from anywhere.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="bg-slate-900/90 p-1 rounded-xl border border-slate-800 flex items-center gap-1 shadow-inner">
            <button
              type="button"
              onClick={() => handleSwitchMode('signin')}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                !isSignUp
                  ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700/80 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('signup')}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                isSignUp
                  ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700/80 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Form Card */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-2xl backdrop-blur-md space-y-4">
            {/* Warning if Supabase is not configured */}
            {!isSupabaseConfigured && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-semibold block text-amber-200">Supabase Config Required</span>
                  Set <code className="text-amber-300 bg-amber-950/60 px-1 py-0.5 rounded font-mono text-[10px]">VITE_SUPABASE_URL</code> and <code className="text-amber-300 bg-amber-950/60 px-1 py-0.5 rounded font-mono text-[10px]">VITE_SUPABASE_ANON_KEY</code> in your environment to authenticate with your database.
                </div>
              </div>
            )}

            {/* Error Message Display */}
            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-shake">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {/* Success Message Display */}
            {successMessage && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">{successMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Optional Full Name during Sign Up */}
              {isSignUp && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Full Name / Operator ID
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="e.g. Alex Morgan"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      disabled={isLoading}
                      className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-sans"
                    />
                  </div>
                </div>
              )}

              {/* Email Field */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    placeholder="operator@printfarm.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    disabled={isLoading}
                    autoComplete="email"
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-sans"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Password
                  </label>
                  {!isSignUp && (
                    <span className="text-[10px] text-slate-500 font-mono">
                      Encrypted SSL
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-sans"
                  />
                </div>
              </div>

              {/* Confirm Password Field (Sign Up only) */}
              {isSignUp && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      disabled={isLoading}
                      autoComplete="new-password"
                      className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-sans"
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isLoading}
                  className="w-full justify-center py-2.5 text-xs font-bold"
                  icon={isLoading ? Loader2 : ArrowRight}
                  iconPosition={isLoading ? 'left' : 'right'}
                >
                  {isLoading 
                    ? (isSignUp ? 'Creating Account...' : 'Authenticating...') 
                    : (isSignUp ? 'Create Operator Account' : 'Authenticate & Launch Fleet')}
                </Button>
              </div>
            </form>

            {/* Security note */}
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400/80" />
                <span>Supabase Auth</span>
              </span>
              <span>256-Bit TLS</span>
            </div>
          </div>

          {/* Quick toggle prompt */}
          <div className="text-center text-xs text-slate-400">
            {!isSignUp ? (
              <p>
                Don't have an operator account yet?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('signup')}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold hover:underline"
                >
                  Create one now
                </button>
              </p>
            ) : (
              <p>
                Already have credentials?{' '}
                <button
                  type="button"
                  onClick={() => handleSwitchMode('signin')}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold hover:underline"
                >
                  Sign in to existing farm
                </button>
              </p>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-5 border-t border-slate-900 text-center text-xs text-slate-500 font-mono z-10">
        PrintPulse Pro Enterprise • Secure Fleet Orchestration Engine
      </footer>
    </div>
  );
};
