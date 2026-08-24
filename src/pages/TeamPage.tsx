import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Users, UserPlus, Shield, Key, Mail, CheckCircle2 } from 'lucide-react';

export const TeamPage: React.FC = () => {
  const { teamMembers, showToast } = useApp();

  const handleInvite = () => {
    showToast({
      title: 'Invite Link Generated',
      message: 'Copied organization onboarding invite link to clipboard.',
      type: 'success'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Team & Operator Access Control
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage plant engineers, slicer technicians, and RBAC operational permissions.
          </p>
        </div>

        <Button variant="primary" icon={UserPlus} onClick={handleInvite}>
          Invite Operator
        </Button>
      </div>

      {/* Member Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {teamMembers.map(member => (
          <Card key={member.id} className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white ${member.avatarColor}`}>
                {member.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-sm text-slate-100 truncate">
                  {member.name}
                </h3>
                <p className="text-xs text-slate-400 font-mono truncate">
                  {member.email}
                </p>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1 text-xs">
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-500 font-mono text-[10px] uppercase">Role:</span>
                <span className="font-semibold text-emerald-400">{member.role}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="text-slate-500 font-mono text-[10px] uppercase">Last Active:</span>
                <span className="font-mono text-[11px]">{member.lastActive}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 pt-1">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 uppercase">
                {member.department}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 uppercase">
                {member.status}
              </span>
              {member.role === 'Owner' || member.role === 'Admin' ? (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-300 uppercase">
                  Full Access
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/30 text-blue-300 uppercase">
                  Operator Control
                </span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
