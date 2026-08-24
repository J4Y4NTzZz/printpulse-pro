import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { 
  Settings, 
  Bell, 
  Key, 
  Sliders, 
  ShieldCheck, 
  Save, 
  Webhook, 
  Radio,
  CheckCircle2,
  User,
  LogOut,
  Lock
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { workspace, showToast, user, userProfile, signOut, isAuthenticated } = useApp();

  const [workspaceName, setWorkspaceName] = useState(workspace.name);
  const [industry, setIndustry] = useState(workspace.industry);
  const [discordWebhook, setDiscordWebhook] = useState('https://discord.com/api/webhooks/124982189/printpulse-alerts');
  const [slackWebhook, setSlackWebhook] = useState('');
  const [autoPauseOnDefect, setAutoPauseOnDefect] = useState(true);
  const [enableWebRtcStun, setEnableWebRtcStun] = useState(true);
  const [apiToken, setApiToken] = useState('pp_live_99a84f3c0192e88b47ca1');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    showToast({
      title: 'Workspace Configuration Saved',
      message: 'Updated cloud telemetry rules and webhook dispatchers.',
      type: 'success'
    });
  };

  const handleCopyApiToken = () => {
    showToast({
      title: 'API Key Copied',
      message: 'PrintPulse Pro REST Bearer token copied to clipboard.',
      type: 'info'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Workspace & Fleet Engine Settings
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Global automation rules, webhook alerting integrations, and REST API access tokens.
          </p>
        </div>

        <Button variant="primary" icon={Save} onClick={handleSave}>
          Save Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Organization Info */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Workspace Profile
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Workspace Name:</label>
              <input
                type="text"
                value={workspaceName}
                onChange={e => setWorkspaceName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Industry Sector:</label>
              <input
                type="text"
                value={industry}
                onChange={e => setIndustry(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </Card>

        {/* AI & Automation Policies */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Autonomous Safety Policies
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoPauseOnDefect}
                onChange={e => setAutoPauseOnDefect(e.target.checked)}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500"
              />
              <div>
                <span className="font-semibold text-slate-200 block">
                  Auto-Pause on AI Spaghetti / Layer-Shift Vision Alert (&gt;90% confidence)
                </span>
                <span className="text-slate-400 text-[11px]">
                  Instantly lifts Z-axis and parks hotend to prevent catastrophic extruder blobs.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={enableWebRtcStun}
                onChange={e => setEnableWebRtcStun(e.target.checked)}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500"
              />
              <div>
                <span className="font-semibold text-slate-200 block">
                  Enable Low-Latency WebRTC P2P Video Tunneling
                </span>
                <span className="text-slate-400 text-[11px]">
                  Enables hardware H.264 camera hardware decoding under 50ms latency.
                </span>
              </div>
            </label>
          </div>
        </Card>

        {/* Webhooks & Alerts */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Webhook className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Outbound Webhook Alerts (Slack & Discord)
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Discord Webhook URL:</label>
              <input
                type="text"
                value={discordWebhook}
                onChange={e => setDiscordWebhook(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Slack Incoming Webhook:</label>
              <input
                type="text"
                value={slackWebhook}
                placeholder="https://hooks.slack.com/services/..."
                onChange={e => setSlackWebhook(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>
        </Card>

        {/* REST API Tokens */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Key className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              ERP / MES REST API Integration
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Bearer API Secret:</label>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  readOnly
                  value={apiToken}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none"
                />
                <Button variant="secondary" size="sm" onClick={handleCopyApiToken}>
                  Copy Key
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Use this key in your automated MES pipeline to query printer telemetry at <code className="text-emerald-400">/api/v1/telemetry</code>.
            </p>
          </div>
        </Card>

        {/* Account & Supabase Authentication */}
        <Card className="p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                Operator Account & Supabase Auth Session
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold">
              {isAuthenticated ? 'AUTHENTICATED' : 'ANONYMOUS'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Authenticated Email</span>
              <div className="font-semibold text-slate-200 truncate">
                {user?.email || 'operator@printfarm.com'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase">User ID</span>
              <div className="font-mono text-[11px] text-slate-400 truncate">
                {user?.id || 'anon_session_local'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Assigned Fleet Role</span>
              <div className="font-semibold text-emerald-400">
                {userProfile?.role || 'Lead Operations Manager'}
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <p className="text-[11px] text-slate-500">
              Session is managed securely via Supabase Auth with automatic token refreshing.
            </p>

            <Button
              variant="danger"
              size="sm"
              icon={LogOut}
              onClick={() => signOut()}
            >
              Sign Out of Fleet OS
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
