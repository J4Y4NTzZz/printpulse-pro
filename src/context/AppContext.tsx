import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  Printer,
  Job,
  MaterialItem,
  MaintenanceTask,
  TeamMember,
  ActivityLogItem,
  NotificationItem,
  WorkspaceConfig,
  PrinterStatus,
  JobPriority,
  UserProfile,
  Workspace,
  DbPrinter
} from '../types';
import { workspaceService } from '../services/workspaceService';
import { printerService } from '../services/printerService';
import { printJobService } from '../services/printJobService';
import { eventService } from '../services/eventService';
import { notificationService } from '../services/notificationService';
import { materialService } from '../services/materialService';
import { costService } from '../services/costService';
import { printerConnectionManager } from '../printer-connectors';
import {
  initialWorkspace,
  initialPrinters,
  initialMaterials,
  initialMaintenanceTasks,
  initialTeamMembers,
  initialActivityLogs,
  initialNotifications
} from '../data/mockData';

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'danger' | 'info';
  durationMs?: number;
}

interface AppContextType {
  // Navigation & Routing
  currentRoute: string;
  navigateTo: (route: string) => void;
  selectedPrinterId: string | null;
  setSelectedPrinterId: (id: string | null) => void;
  selectedJobId: string | null;
  setSelectedJobId: (id: string | null) => void;

  // Real Supabase Workspaces
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  workspaceLoading: boolean;
  createWorkspace: (name: string) => Promise<Workspace | null>;
  switchWorkspace: (id: string) => Promise<void>;
  workspace: WorkspaceConfig;
  updateWorkspace: (updates: Partial<WorkspaceConfig>) => void;
  workspacesList: { id: string; name: string; industry: string; printersCount: number }[];
  activeWorkspaceId: string;

  // Printers & Fleet State
  printers: Printer[];
  printersLoading: boolean;
  loadWorkspacePrinters: (workspaceId: string) => Promise<void>;
  getPrinterById: (id: string) => Printer | undefined;
  updatePrinter: (id: string, updates: Partial<Printer>) => void;
  addPrinter: (newPrinter: Partial<DbPrinter> | any) => Promise<string>;
  
  // Interactive Printer Commands (Simulated)
  pausePrinter: (id: string, reason?: string) => Promise<void>;
  resumePrinter: (id: string) => Promise<void>;
  stopPrinter: (id: string, reason?: string) => Promise<void>;
  restartPrinter: (id: string) => Promise<void>;
  homePrinter: (id: string) => Promise<void>;
  preheatPrinter: (id: string, nozzleTemp: number, bedTemp: number) => Promise<void>;
  coolDownPrinter: (id: string) => Promise<void>;
  emergencyStopAll: () => Promise<void>;
  togglePrinterLed: (id: string) => void;
  togglePrinterNightVision: (id: string) => void;

  // Jobs & Production Queue
  jobs: Job[];
  jobsLoading: boolean;
  loadWorkspaceJobs: (workspaceId: string) => Promise<void>;
  activeJobs: Job[];
  queuedJobs: Job[];
  completedJobs: Job[];
  createJob: (newJob: Partial<Job>) => Promise<string>;
  cancelJob: (jobId: string) => Promise<void>;
  reorderQueue: (sourceIndex: number, destIndex: number) => void;
  changeJobPriority: (jobId: string, priority: JobPriority) => void;
  assignPrinterToJob: (jobId: string, printerId: string) => Promise<void>;

  // Materials & Spool Inventory
  materials: MaterialItem[];
  materialsLoading: boolean;
  loadWorkspaceMaterials: (workspaceId: string) => Promise<void>;
  addMaterial: (material: Omit<MaterialItem, 'id'> | any) => Promise<void>;
  updateMaterial: (id: string, updates: Partial<MaterialItem>) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  updateMaterialStock: (id: string, deltaKg: number) => void;
  restockMaterial: (id: string, addedKg: number) => void;

  // Power & Cost Intelligence Settings
  electricityCostPerKwh: number;
  updateElectricityCostPerKwh: (rate: number) => void;

  // Maintenance
  maintenanceTasks: MaintenanceTask[];
  completeMaintenanceTask: (taskId: string) => Promise<void>;
  createMaintenanceTask: (task: Omit<MaintenanceTask, 'id'>) => Promise<void>;

  // Team
  teamMembers: TeamMember[];
  inviteTeamMember: (member: Omit<TeamMember, 'id' | 'status' | 'activeJobsCount' | 'lastActive'>) => Promise<void>;
  currentUser: TeamMember;

  // Activity & Audit
  activityLogs: ActivityLogItem[];
  addActivityLog: (log: Omit<ActivityLogItem, 'id' | 'timestamp' | 'relativeTime'>) => void;
  loadWorkspaceEvents?: (workspaceId: string) => Promise<void>;

  // Notifications
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  loadWorkspaceNotifications?: (workspaceId: string) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  removeToast: (id: string) => void;

  // Global Search & Palette (⌘K)
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  
  // Simulation Engine Status
  isSimulationLive: boolean;
  setIsSimulationLive: (live: boolean) => void;
  simulationSpeedMultiplier: number;
  setSimulationSpeedMultiplier: (mult: number) => void;
  triggerSimulatedAlert: () => void;
  triggerSimulatedJobComplete: () => void;

  // UI Modes
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  isHelpModalOpen: boolean;
  setIsHelpModalOpen: (open: boolean) => void;
  isAddPrinterModalOpen: boolean;
  setIsAddPrinterModalOpen: (open: boolean) => void;

  // Supabase Authentication & User Profile
  user: User | null;
  session: Session | null;
  authLoading: boolean;
  authMode: 'signin' | 'signup';
  setAuthMode: (mode: 'signin' | 'signup') => void;
  userProfile: UserProfile | null;
  signOut: () => Promise<void>;
  isAuthenticated: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Authentication State
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Navigation
  const [currentRoute, setCurrentRoute] = useState<string>('/landing');
  const [selectedPrinterId, setSelectedPrinterId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Real Supabase Workspaces State
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(true);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('');
  const [workspace, setWorkspace] = useState<WorkspaceConfig>(initialWorkspace);

  // Real Supabase Printers State
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [printersLoading, setPrintersLoading] = useState<boolean>(false);

  // Dynamic workspaces list for UI components
  const workspacesList = useMemo(() => {
    return workspaces.map(w => ({
      id: w.id,
      name: w.name,
      industry: 'Additive Manufacturing Bay',
      printersCount: w.id === currentWorkspace?.id ? printers.length : (w.printersCount || 0)
    }));
  }, [workspaces, currentWorkspace, printers.length]);

  // Load printers from Supabase for a specific workspace ID
  const loadWorkspacePrinters = useCallback(async (workspaceId: string) => {
    if (!workspaceId) {
      setPrinters([]);
      return;
    }
    setPrintersLoading(true);
    try {
      if (isSupabaseConfigured) {
        const dbPrinters = await printerService.getPrinters(workspaceId);
        if (dbPrinters && dbPrinters.length > 0) {
          const uiPrinters = dbPrinters.map(printerService.mapDbPrinterToUiPrinter);
          setPrinters(uiPrinters);
          setSelectedPrinterId(prev => (prev && uiPrinters.some(p => p.id === prev) ? prev : uiPrinters[0].id));
        } else {
          // Zero printers in Supabase database for this workspace:
          // Keep printers empty so empty state shows, as mandated.
          setPrinters([]);
          setSelectedPrinterId(null);
        }
      } else {
        setPrinters(initialPrinters);
        setSelectedPrinterId(initialPrinters[0]?.id || null);
      }
    } catch (err) {
      console.warn('Could not load printers from Supabase:', err);
      setPrinters([]);
    } finally {
      setPrintersLoading(false);
    }
  }, []);

  // Load user workspaces from Supabase
  const loadUserWorkspaces = useCallback(async (userId?: string) => {
    if (!userId) {
      setWorkspaces([]);
      setCurrentWorkspace(null);
      setWorkspaceLoading(false);
      setPrinters([]);
      return;
    }

    setWorkspaceLoading(true);
    try {
      if (isSupabaseConfigured) {
        const userWsList = await workspaceService.getUserWorkspaces(userId);
        setWorkspaces(userWsList);

        if (userWsList.length > 0) {
          const savedId = localStorage.getItem('printpulse_selected_workspace_id');
          const matched = userWsList.find(w => w.id === savedId) || userWsList[0];
          setCurrentWorkspace(matched);
          setActiveWorkspaceId(matched.id);
          setWorkspace(prev => ({
            ...prev,
            id: matched.id,
            name: matched.name,
            companyName: matched.name
          }));
          await loadWorkspacePrinters(matched.id);
        } else {
          setCurrentWorkspace(null);
          setPrinters([]);
        }
      } else {
        const fallbackWs = { id: 'ws-apex-01', name: 'Apex Manufacturing' };
        setWorkspaces([fallbackWs]);
        setCurrentWorkspace(fallbackWs);
        setActiveWorkspaceId(fallbackWs.id);
        setPrinters(initialPrinters);
      }
    } catch (err) {
      console.error('Error loading workspaces:', err);
      setCurrentWorkspace(null);
      setPrinters([]);
    } finally {
      setWorkspaceLoading(false);
    }
  }, [loadWorkspacePrinters]);

  const switchWorkspace = async (id: string) => {
    const target = workspaces.find(w => w.id === id);
    if (target) {
      // Clean up previous workspace printer connections
      printerConnectionManager.disposeAll();

      setCurrentWorkspace(target);
      setActiveWorkspaceId(target.id);
      localStorage.setItem('printpulse_selected_workspace_id', target.id);
      setWorkspace(prev => ({
        ...prev,
        id: target.id,
        name: target.name,
        companyName: target.name
      }));
      showToast({
        title: 'Switched Workspace',
        message: `Now viewing ${target.name} operations workspace.`,
        type: 'info'
      });
      await loadWorkspacePrinters(target.id);
    }
  };

  const createWorkspace = async (name: string): Promise<Workspace | null> => {
    setWorkspaceLoading(true);
    try {
      const created = await workspaceService.createWorkspace(name);
      if (created) {
        setWorkspaces(prev => {
          const exists = prev.some(w => w.id === created.id);
          return exists ? prev : [...prev, created];
        });
        setCurrentWorkspace(created);
        setActiveWorkspaceId(created.id);
        localStorage.setItem('printpulse_selected_workspace_id', created.id);
        setWorkspace(prev => ({
          ...prev,
          id: created.id,
          name: created.name,
          companyName: created.name
        }));
        // Newly created workspace has zero printers initially
        setPrinters([]);
        setSelectedPrinterId(null);

        addActivityLog({
          type: 'command_sent',
          severity: 'success',
          userName: currentUser.name,
          message: `Created new production workspace "${created.name}".`,
          details: `Workspace ID: ${created.id}`
        });

        showToast({
          title: 'Workspace Created',
          message: `Workspace "${created.name}" is ready for fleet deployment.`,
          type: 'success'
        });

        return created;
      }
      return null;
    } catch (err: any) {
      showToast({
        title: 'Workspace Creation Failed',
        message: err.message || 'Could not create workspace. Please try again.',
        type: 'danger'
      });
      throw err;
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const updateWorkspace = (updates: Partial<WorkspaceConfig>) => {
    setWorkspace(prev => ({ ...prev, ...updates }));
    showToast({
      title: 'Settings Saved',
      message: 'Workspace configurations updated successfully.',
      type: 'success'
    });
  };

  // State collections
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState<boolean>(false);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState<boolean>(false);
  const [electricityCostPerKwh, setElectricityCostPerKwh] = useState<number>(0);
  const [maintenanceTasks, setMaintenanceTasks] = useState<MaintenanceTask[]>(initialMaintenanceTasks);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialTeamMembers);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>(initialActivityLogs);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);

  // Power rate helper
  const updateElectricityCostPerKwh = useCallback((rate: number) => {
    const validRate = isNaN(rate) || rate < 0 ? 0 : Number(rate.toFixed(4));
    setElectricityCostPerKwh(validRate);
    if (currentWorkspace?.id) {
      try {
        localStorage.setItem(`printpulse_power_cost_${currentWorkspace.id}`, String(validRate));
      } catch {}
    }
  }, [currentWorkspace?.id]);

  // Sync electricity cost per kWh when workspace changes
  useEffect(() => {
    if (currentWorkspace?.id) {
      const stored = localStorage.getItem(`printpulse_power_cost_${currentWorkspace.id}`);
      if (stored !== null && !isNaN(Number(stored))) {
        setElectricityCostPerKwh(Number(stored));
      } else if (typeof currentWorkspace.electricity_cost_per_kwh === 'number') {
        setElectricityCostPerKwh(currentWorkspace.electricity_cost_per_kwh);
      } else {
        setElectricityCostPerKwh(0);
      }
    } else {
      setElectricityCostPerKwh(0);
    }
  }, [currentWorkspace?.id]);

  // Load workspace materials from Supabase
  const loadWorkspaceMaterials = useCallback(async (workspaceId: string) => {
    if (!workspaceId) {
      setMaterials([]);
      return;
    }
    setMaterialsLoading(true);
    try {
      if (isSupabaseConfigured) {
        const dbMaterials = await materialService.getMaterials(workspaceId);
        setMaterials(dbMaterials);
      } else {
        setMaterials([]);
      }
    } catch (err) {
      console.warn('Could not load materials from Supabase:', err);
      setMaterials([]);
    } finally {
      setMaterialsLoading(false);
    }
  }, []);

  // Load workspace print jobs from Supabase
  const loadWorkspaceJobs = useCallback(async (workspaceId: string) => {
    if (!workspaceId) {
      setJobs([]);
      return;
    }
    setJobsLoading(true);
    try {
      if (isSupabaseConfigured) {
        const dbJobs = await printJobService.getJobs(workspaceId);
        const uiJobs = dbJobs.map(dbJob => {
          const matchingPrinter = printers.find(p => p.id === dbJob.printer_id);
          return printJobService.mapDbJobToUiJob(dbJob, matchingPrinter?.name);
        });
        setJobs(uiJobs);
      } else {
        setJobs([]);
      }
    } catch (err) {
      console.warn('Could not load print jobs from Supabase:', err);
      setJobs([]);
    } finally {
      setJobsLoading(false);
    }
  }, [printers]);

  // Load workspace operational events from Supabase
  const loadWorkspaceEvents = useCallback(async (workspaceId: string) => {
    if (!workspaceId) return;
    try {
      if (isSupabaseConfigured) {
        const dbEvents = await eventService.getWorkspaceEvents(workspaceId);
        if (dbEvents && dbEvents.length > 0) {
          const mapped = dbEvents.map(ev => {
            const matchingPrinter = printers.find(p => p.id === ev.printer_id);
            return eventService.mapDbEventToActivity(ev, matchingPrinter?.name);
          });
          setActivityLogs(mapped);
        }
      }
    } catch (err) {
      console.warn('Could not load workspace events from Supabase:', err);
    }
  }, [printers]);

  // Load workspace notifications from Supabase
  const loadWorkspaceNotifications = useCallback(async (workspaceId: string) => {
    if (!workspaceId) return;
    try {
      if (isSupabaseConfigured) {
        const dbNotifs = await notificationService.getNotifications(workspaceId);
        if (dbNotifs && dbNotifs.length > 0) {
          const mapped = dbNotifs.map(notificationService.mapDbNotificationToUi);
          setNotifications(mapped);
        }
      }
    } catch (err) {
      console.warn('Could not load workspace notifications from Supabase:', err);
    }
  }, []);

  // Load jobs, materials, events, notifications when current workspace changes
  useEffect(() => {
    if (currentWorkspace?.id) {
      loadWorkspaceJobs(currentWorkspace.id);
      loadWorkspaceMaterials(currentWorkspace.id);
      loadWorkspaceEvents(currentWorkspace.id);
      loadWorkspaceNotifications(currentWorkspace.id);
    } else {
      setJobs([]);
      setMaterials([]);
    }
  }, [currentWorkspace?.id, loadWorkspaceJobs, loadWorkspaceMaterials, loadWorkspaceEvents, loadWorkspaceNotifications]);

  // Supabase Realtime subscription for workspace print jobs
  useEffect(() => {
    if (!isSupabaseConfigured || !currentWorkspace?.id) return;

    const unsubscribe = printJobService.subscribeToWorkspaceJobs(
      currentWorkspace.id,
      (updatedDbJob) => {
        setJobs(prev => {
          const matchingPrinter = printers.find(p => p.id === updatedDbJob.printer_id);
          const mapped = printJobService.mapDbJobToUiJob(updatedDbJob, matchingPrinter?.name);
          const idx = prev.findIndex(j => j.id === updatedDbJob.id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = mapped;
            return next;
          } else {
            return [mapped, ...prev];
          }
        });
      },
      (deletedJobId) => {
        setJobs(prev => prev.filter(j => j.id !== deletedJobId));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentWorkspace?.id, printers]);

  // Supabase Realtime subscription for workspace events
  useEffect(() => {
    if (!isSupabaseConfigured || !currentWorkspace?.id) return;

    const unsubscribe = eventService.subscribeToWorkspaceEvents(
      currentWorkspace.id,
      (newDbEvent) => {
        setActivityLogs(prev => {
          const matchingPrinter = printers.find(p => p.id === newDbEvent.printer_id);
          const mapped = eventService.mapDbEventToActivity(newDbEvent, matchingPrinter?.name);
          const exists = prev.some(item => item.id === mapped.id);
          if (exists) return prev;
          return [mapped, ...prev.slice(0, 99)];
        });
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentWorkspace?.id, printers]);

  // Supabase Realtime subscription for workspace notifications
  useEffect(() => {
    if (!isSupabaseConfigured || !currentWorkspace?.id) return;

    const unsubscribe = notificationService.subscribeToNotifications(
      currentWorkspace.id,
      (newNotif) => {
        setNotifications(prev => {
          const mapped = notificationService.mapDbNotificationToUi(newNotif);
          const exists = prev.some(item => item.id === mapped.id);
          if (exists) return prev;
          return [mapped, ...prev];
        });
      },
      (updatedNotif) => {
        setNotifications(prev => {
          const mapped = notificationService.mapDbNotificationToUi(updatedNotif);
          return prev.map(item => item.id === mapped.id ? mapped : item);
        });
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentWorkspace?.id]);

  // Supabase Realtime subscription for workspace materials
  useEffect(() => {
    if (!isSupabaseConfigured || !currentWorkspace?.id) return;

    const unsubscribe = materialService.subscribeToWorkspaceMaterials(
      currentWorkspace.id,
      (updatedMat) => {
        setMaterials(prev => {
          const idx = prev.findIndex(m => m.id === updatedMat.id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = updatedMat;
            return next;
          }
          return [updatedMat, ...prev];
        });
      },
      (deletedId) => {
        setMaterials(prev => prev.filter(m => m.id !== deletedId));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentWorkspace?.id]);
  
  // UI States
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false);
  const [isAddPrinterModalOpen, setIsAddPrinterModalOpen] = useState<boolean>(false);

  // Simulation parameters
  const [isSimulationLive, setIsSimulationLive] = useState<boolean>(true);
  const [simulationSpeedMultiplier, setSimulationSpeedMultiplier] = useState<number>(1);

  // Fetch Supabase User Profile from public.profiles
  const fetchProfile = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setUserProfile({
          id: data.id,
          email: data.email || undefined,
          fullName: data.full_name || undefined,
          role: data.role || 'Operator',
          organization: data.organization || undefined,
          avatarUrl: data.avatar_url || undefined,
          createdAt: data.created_at || undefined,
          updatedAt: data.updated_at || undefined
        });
      }
    } catch (err) {
      console.warn('Profile fetch ignored:', err);
    }
  }, []);

  // Supabase Auth Listener & Session initialization
  useEffect(() => {
    let isMounted = true;

    async function initializeAuth() {
      if (!isSupabaseConfigured) {
        if (isMounted) setAuthLoading(false);
        return;
      }

      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Error fetching initial session:', error);
        }
        if (isMounted) {
          setSession(initialSession);
          setUser(initialSession?.user ?? null);
          if (initialSession?.user) {
            fetchProfile(initialSession.user.id);
            loadUserWorkspaces(initialSession.user.id);
          } else {
            setWorkspaceLoading(false);
          }
        }
      } catch (err) {
        console.warn('Auth initialization error:', err);
      } finally {
        if (isMounted) {
          setAuthLoading(false);
        }
      }
    }

    initializeAuth();

    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
        if (!isMounted) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        setAuthLoading(false);

        if (newSession?.user) {
          fetchProfile(newSession.user.id);
          loadUserWorkspaces(newSession.user.id);
        } else {
          setUserProfile(null);
          setWorkspaces([]);
          setCurrentWorkspace(null);
          setPrinters([]);
          setWorkspaceLoading(false);
        }

        if (event === 'SIGNED_OUT') {
          setCurrentRoute('/landing');
        }
      });

      return () => {
        isMounted = false;
        subscription.unsubscribe();
      };
    } else {
      if (isMounted) setAuthLoading(false);
      return () => {
        isMounted = false;
      };
    }
  }, [fetchProfile]);

  // Sign out method
  const signOut = async () => {
    try {
      printerConnectionManager.disposeAll();
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.error('Error signing out:', err);
    } finally {
      printerConnectionManager.disposeAll();
      setUser(null);
      setSession(null);
      setUserProfile(null);
      setCurrentRoute('/landing');
      showToast({
        title: 'Signed Out',
        message: 'You have been securely signed out of PrintPulse Pro.',
        type: 'info'
      });
    }
  };

  const isAuthenticated = Boolean(user && session);

  const currentUser: TeamMember = useMemo(() => {
    if (user) {
      const name = userProfile?.fullName || user.user_metadata?.full_name || (user.email ? user.email.split('@')[0] : 'Fleet Operator');
      return {
        id: user.id,
        name: name,
        email: user.email || 'operator@printfarm.com',
        role: (userProfile?.role as any) || 'Operations Manager',
        avatarColor: 'bg-emerald-600',
        status: 'active',
        activeJobsCount: 4,
        lastActive: 'Active now',
        department: 'Operations'
      };
    }
    return teamMembers[0];
  }, [user, userProfile, teamMembers]);

  const toggleSidebar = () => setSidebarCollapsed(prev => !prev);

  const navigateTo = useCallback((route: string) => {
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setToasts(prev => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, toast.durationMs || 4500);
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const addActivityLog = useCallback((log: Omit<ActivityLogItem, 'id' | 'timestamp' | 'relativeTime'>) => {
    const newEntry: ActivityLogItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      relativeTime: 'Just now',
      ...log
    };
    setActivityLogs(prev => [newEntry, ...prev.slice(0, 99)]);

    if (currentWorkspace?.id) {
      eventService.createEvent(currentWorkspace.id, {
        printerId: log.printerId || null,
        eventType: log.type || 'status_change',
        severity: (log.severity === 'danger' ? 'critical' : log.severity) as any,
        title: log.message,
        description: log.details || '',
        metadata: {
          printer_name: log.printerName,
          job_id: log.jobId,
          job_name: log.jobName,
          user_name: log.userName
        }
      }).catch(() => {});
    }
  }, [currentWorkspace?.id]);

  const addNotification = useCallback((notif: Omit<NotificationItem, 'id' | 'timestamp' | 'relativeTime' | 'read'>) => {
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      relativeTime: 'Just now',
      read: false,
      ...notif
    };
    setNotifications(prev => [newNotif, ...prev]);

    if (currentWorkspace?.id) {
      notificationService.createNotification(currentWorkspace.id, {
        userId: user?.id || null,
        type: notif.type || 'alert',
        title: notif.title,
        message: notif.message,
        severity: (notif.severity === 'danger' ? 'critical' : notif.severity) as any,
        metadata: {
          printer_id: notif.printerId,
          linkRoute: notif.linkRoute,
          actionRequired: notif.actionRequired
        }
      }).catch(() => {});
    }
  }, [currentWorkspace?.id, user?.id]);

  const getPrinterById = useCallback((id: string) => {
    return printers.find(p => p.id === id);
  }, [printers]);

  const updatePrinter = useCallback((id: string, updates: Partial<Printer>) => {
    setPrinters(prev => prev.map(p => (p.id === id ? { ...p, ...updates } : p)));
  }, []);

  // Interactive Printer Commands
  const pausePrinter = async (id: string, reason?: string) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;
    
    // Dispatch to normalized connector
    await printerConnectionManager.sendCommand(id, {
      type: 'pause',
      parameters: { reason }
    });

    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        return {
          ...p,
          status: 'paused',
          statusMessage: reason || `Paused by ${currentUser.name}`,
          telemetry: { ...p.telemetry, printSpeed: 0 }
        };
      }
      return p;
    }));

    if (printer.currentJobId) {
      setJobs(prev => prev.map(j => j.id === printer.currentJobId ? { ...j, status: 'paused' } : j));
      if (isSupabaseConfigured) {
        printJobService.updateJob(printer.currentJobId, { status: 'paused' }).catch(() => {});
      }
    }

    addActivityLog({
      type: 'print_paused',
      severity: 'warning',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      jobId: printer.currentJobId,
      jobName: printer.currentJobName,
      message: `Paused ${printer.name}. Toolhead parked in safe standby.`,
      details: reason || 'Manual pause issued from dashboard.'
    });

    addNotification({
      title: 'Printer Paused',
      message: `${printer.name} was paused. Print job "${printer.currentJobName || 'Active Job'}" is holding.`,
      type: 'job',
      severity: 'warning',
      printerId: printer.id,
      linkRoute: `/printers/${printer.id}`
    });

    showToast({
      title: 'Printer Paused',
      message: `${printer.name} toolhead parked at safe coordinates.`,
      type: 'warning'
    });
  };

  const resumePrinter = async (id: string) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;

    // Dispatch to normalized connector
    await printerConnectionManager.sendCommand(id, {
      type: 'resume'
    });

    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        return {
          ...p,
          status: 'printing',
          statusMessage: undefined,
          telemetry: { ...p.telemetry, printSpeed: 240 }
        };
      }
      return p;
    }));

    if (printer.currentJobId) {
      setJobs(prev => prev.map(j => j.id === printer.currentJobId ? { ...j, status: 'printing' } : j));
      if (isSupabaseConfigured) {
        printJobService.updateJob(printer.currentJobId, { status: 'printing' }).catch(() => {});
      }
    }

    addActivityLog({
      type: 'command_sent',
      severity: 'success',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      jobId: printer.currentJobId,
      jobName: printer.currentJobName,
      message: `Resumed printing on ${printer.name}. Hotend returning to toolpath.`,
      details: 'Command verified by machine controller.'
    });

    showToast({
      title: 'Print Resumed',
      message: `${printer.name} is continuing layer deposition.`,
      type: 'success'
    });
  };

  const stopPrinter = async (id: string, reason?: string) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;

    // Dispatch to normalized connector
    await printerConnectionManager.sendCommand(id, {
      type: 'cancel',
      parameters: { reason }
    });

    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        return {
          ...p,
          status: 'idle',
          statusMessage: `Job aborted: ${reason || 'Operator cancellation'}`,
          currentJobId: undefined,
          currentJobName: undefined,
          progressPercent: 0,
          layerCurrent: 0,
          layerTotal: 0,
          etaMinutesRemaining: 0,
          telemetry: { ...p.telemetry, printSpeed: 0, powerWatt: 18 },
          temperatures: { ...p.temperatures, targetNozzle: 0, targetBed: 0, targetChamber: 0 }
        };
      }
      return p;
    }));

    if (printer.currentJobId) {
      setJobs(prev => prev.map(j => {
        if (j.id === printer.currentJobId) {
          return {
            ...j,
            status: 'cancelled',
            failureReason: reason || 'Stopped by operator'
          };
        }
        return j;
      }));
    }

    addActivityLog({
      type: 'print_failed',
      severity: 'danger',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      message: `Stopped job on ${printer.name}. Extruder heaters shut off.`,
      details: reason || 'Emergency/Manual cancel command executed.'
    });

    showToast({
      title: 'Print Job Aborted',
      message: `${printer.name} heaters shut down and build plate cleared.`,
      type: 'danger'
    });
  };

  const restartPrinter = async (id: string) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;

    showToast({
      title: 'Rebooting Host Controller',
      message: `Sending soft reboot sequence to ${printer.name}...`,
      type: 'info'
    });

    await printerConnectionManager.sendCommand(id, { type: 'reset' });

    setPrinters(prev => prev.map(p => p.id === id ? { ...p, status: 'offline', statusMessage: 'Rebooting controller...' } : p));
    await new Promise(r => setTimeout(r, 1200));

    setPrinters(prev => prev.map(p => p.id === id ? { ...p, status: 'idle', statusMessage: 'Online. Klipper/Firmware ready.', healthScore: Math.min(100, p.healthScore + 2) } : p));

    addActivityLog({
      type: 'command_sent',
      severity: 'info',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      message: `Rebooted host controller on ${printer.name}. Telemetry reconnected.`,
      details: `Firmware ${printer.firmwareVersion} re-initialized.`
    });

    showToast({
      title: 'Printer Ready',
      message: `${printer.name} is back online and idle.`,
      type: 'success'
    });
  };

  const homePrinter = async (id: string) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;

    showToast({
      title: 'Homing Toolhead',
      message: `Executing G28 on ${printer.name} (X, Y, Z)...`,
      type: 'info'
    });

    await printerConnectionManager.sendCommand(id, { type: 'home' });

    addActivityLog({
      type: 'command_sent',
      severity: 'info',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      message: `G28 All Axes Homed on ${printer.name}. Coordinate frame synchronized.`,
    });

    showToast({
      title: 'Homing Complete',
      message: `${printer.name} endstops and optical probes verified at (0,0,0).`,
      type: 'success'
    });
  };

  const preheatPrinter = async (id: string, nozzleTemp: number, bedTemp: number) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;

    await printerConnectionManager.sendCommand(id, {
      type: 'preheat',
      parameters: { nozzle: nozzleTemp, bed: bedTemp }
    });

    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        return {
          ...p,
          temperatures: {
            ...p.temperatures,
            targetNozzle: nozzleTemp,
            targetBed: bedTemp
          }
        };
      }
      return p;
    }));

    addActivityLog({
      type: 'command_sent',
      severity: 'info',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      message: `Preheat set on ${printer.name}: Nozzle ${nozzleTemp}°C, Bed ${bedTemp}°C.`,
    });

    showToast({
      title: 'Preheating Set',
      message: `${printer.name} PID targets updated: ${nozzleTemp}°C / ${bedTemp}°C.`,
      type: 'info'
    });
  };

  const coolDownPrinter = async (id: string) => {
    const printer = printers.find(p => p.id === id);
    if (!printer) return;

    await printerConnectionManager.sendCommand(id, { type: 'coolDown' });

    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        return {
          ...p,
          temperatures: {
            ...p.temperatures,
            targetNozzle: 0,
            targetBed: 0,
            targetChamber: 0
          }
        };
      }
      return p;
    }));

    showToast({
      title: 'Cooldown Active',
      message: `${printer.name} all heaters turned off.`,
      type: 'info'
    });
  };

  const emergencyStopAll = async () => {
    showToast({
      title: 'EMERGENCY STOP EXECUTED',
      message: 'M112 Emergency Halt sent to all connected printers!',
      type: 'danger',
      durationMs: 8000
    });

    setPrinters(prev => prev.map(p => ({
      ...p,
      status: p.status === 'printing' ? 'attention' : p.status,
      statusMessage: 'M112 Emergency Stop Triggered by Alex Morgan. All stepper drivers disabled.',
      telemetry: { ...p.telemetry, printSpeed: 0 },
      temperatures: { ...p.temperatures, targetNozzle: 0, targetBed: 0 }
    })));

    addActivityLog({
      type: 'printer_alert',
      severity: 'danger',
      userName: currentUser.name,
      message: 'GLOBAL EMERGENCY STOP (M112) BROADCAST TO ALL 10 FLEET PRINTERS.',
      details: 'All heater MOSFETs de-energized. Stepper motors disabled.'
    });

    addNotification({
      title: 'Global Emergency Stop Triggered',
      message: 'Alex Morgan executed global fleet emergency stop. Manual safety check required.',
      type: 'alert',
      severity: 'danger',
      actionRequired: true
    });
  };

  const togglePrinterLed = (id: string) => {
    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        const nextState = !p.cameraFeed.isLedOn;
        showToast({
          title: nextState ? 'Chamber LED On' : 'Chamber LED Off',
          message: `${p.name} chamber illuminator ${nextState ? 'enabled' : 'disabled'}.`,
          type: 'info',
          durationMs: 2000
        });
        return {
          ...p,
          cameraFeed: { ...p.cameraFeed, isLedOn: nextState }
        };
      }
      return p;
    }));
  };

  const togglePrinterNightVision = (id: string) => {
    setPrinters(prev => prev.map(p => {
      if (p.id === id) {
        const nextState = !p.cameraFeed.isNightVision;
        return {
          ...p,
          cameraFeed: { ...p.cameraFeed, isNightVision: nextState }
        };
      }
      return p;
    }));
  };

  const addPrinter = async (printerData: Partial<DbPrinter> | any): Promise<string> => {
    if (!currentWorkspace) {
      showToast({
        title: 'No Active Workspace',
        message: 'Please create or select a workspace before adding printers.',
        type: 'danger'
      });
      throw new Error('No active workspace');
    }

    try {
      if (isSupabaseConfigured) {
        const createdDbPrinter = await printerService.createPrinter(currentWorkspace.id, {
          name: printerData.name || 'New Production Machine',
          manufacturer: printerData.manufacturer || 'Bambu Lab',
          model: printerData.model || 'X1-Carbon',
          serial_number: printerData.serial_number || printerData.serialNumber || '',
          ip_address: printerData.ip_address || printerData.ipAddress || '',
          firmware_version: printerData.firmware_version || printerData.firmwareVersion || 'v1.0.0',
          capabilities: printerData.capabilities || {}
        });

        if (createdDbPrinter) {
          const uiPrinter = printerService.mapDbPrinterToUiPrinter(createdDbPrinter);
          setPrinters(prev => [...prev, uiPrinter]);
          setSelectedPrinterId(uiPrinter.id);

          addActivityLog({
            type: 'command_sent',
            severity: 'success',
            userName: currentUser.name,
            printerId: uiPrinter.id,
            printerName: uiPrinter.name,
            message: `Enrolled ${uiPrinter.name} into workspace "${currentWorkspace.name}".`,
            details: `Model ${uiPrinter.model} • Status: Offline (Physical link pending)`
          });

          addNotification({
            title: 'New Printer Connected',
            message: `${uiPrinter.name} has been enrolled in ${currentWorkspace.name}.`,
            type: 'system',
            severity: 'success',
            printerId: uiPrinter.id,
            linkRoute: `/printers/${uiPrinter.id}`
          });

          showToast({
            title: 'Printer Connected Successfully',
            message: `${uiPrinter.name} has joined the ${currentWorkspace.name} fleet.`,
            type: 'success'
          });

          return uiPrinter.id;
        }
      }

      const newId = `pr-${(printers.length + 1).toString().padStart(2, '0')}`;
      const newPrinter: Printer = {
        ...printerData,
        id: newId
      };
      setPrinters(prev => [...prev, newPrinter]);
      setSelectedPrinterId(newId);
      return newId;
    } catch (err: any) {
      showToast({
        title: 'Failed to Add Printer',
        message: err.message || 'Could not save printer to database.',
        type: 'danger'
      });
      throw err;
    }
  };

  // Jobs
  const createJob = async (newJobData: Partial<Job>): Promise<string> => {
    const code = `JOB-2026-${(850 + jobs.length).toString()}`;
    const partName = newJobData.partName || 'Custom Engineering Component';
    
    let createdJobId = `job-${(jobs.length + 1).toString().padStart(2, '0')}`;

    // Calculate estimated material cost if enough info exists
    let estimatedCost = typeof newJobData.costAud === 'number' && newJobData.costAud > 0 ? newJobData.costAud : 0;
    const gramsUsed = newJobData.weightGrams || 0;
    if (estimatedCost === 0 && gramsUsed > 0) {
      const matchingMat = materials.find(m => 
        (newJobData.materialId && m.id === newJobData.materialId) ||
        (newJobData.materialType && m.type.toLowerCase() === newJobData.materialType.toLowerCase())
      );
      if (matchingMat && matchingMat.costPerKg > 0) {
        estimatedCost = costService.calculateMaterialCost(gramsUsed, matchingMat.costPerKg);
      }
    }

    if (isSupabaseConfigured && currentWorkspace?.id) {
      try {
        const dbPayload = printJobService.mapUiJobToDb(currentWorkspace.id, {
          ...newJobData,
          partName,
          code,
          weightGrams: gramsUsed,
          costAud: estimatedCost,
          projectName: newJobData.projectName || 'Production Batch',
          customerName: newJobData.customerName || workspace.name,
          operatorName: currentUser.name,
          status: (newJobData.status as any) || 'queued'
        });

        const createdDb = await printJobService.createJob(currentWorkspace.id, dbPayload);
        if (createdDb) {
          createdJobId = createdDb.id;
          const matchingPrinter = printers.find(p => p.id === createdDb.printer_id);
          const uiJob = printJobService.mapDbJobToUiJob(createdDb, matchingPrinter?.name);
          setJobs(prev => [uiJob, ...prev.filter(j => j.id !== createdDb.id)]);
        }
      } catch (err) {
        console.warn('Could not persist job to Supabase:', err);
      }
    } else {
      const newJob: Job = {
        id: createdJobId,
        code,
        partName,
        projectName: newJobData.projectName || 'Internal Tooling',
        customerName: newJobData.customerName || workspace.name,
        operatorName: currentUser.name,
        status: newJobData.status || 'queued',
        priority: newJobData.priority || 'normal',
        progressPercent: 0,
        materialType: newJobData.materialType || 'PLA',
        materialColor: newJobData.materialColor || 'Default',
        materialColorHex: newJobData.materialColorHex || '#1E232A',
        weightGrams: gramsUsed,
        layerCountTotal: newJobData.layerCountTotal || 600,
        layerCurrent: 0,
        durationEstimatedMinutes: newJobData.durationEstimatedMinutes || 240,
        costAud: estimatedCost,
        notes: newJobData.notes,
        slicerProfile: newJobData.slicerProfile || 'PrintPulse Pro Standard 0.20mm',
        infillPercent: newJobData.infillPercent || 30
      };
      setJobs(prev => [newJob, ...prev]);
    }

    addActivityLog({
      type: 'print_start',
      severity: 'info',
      userName: currentUser.name,
      jobId: createdJobId,
      jobName: partName,
      message: `Submitted new print job "${partName}" (${code}) to production queue.`,
      details: `Estimated print time: ${Math.floor((newJobData.durationEstimatedMinutes || 240) / 60)}h ${(newJobData.durationEstimatedMinutes || 240) % 60}m.`
    });

    showToast({
      title: 'Job Queued',
      message: `"${partName}" added to the production queue.`,
      type: 'success'
    });

    return createdJobId;
  };

  const cancelJob = async (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return;

    if (isSupabaseConfigured) {
      await printJobService.cancelJob(jobId);
    }

    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, status: 'cancelled' } : j));
    
    if (job.printerId) {
      await printerConnectionManager.sendCommand(job.printerId, { type: 'cancel' });
      setPrinters(prev => prev.map(p => {
        if (p.id === job.printerId) {
          return {
            ...p,
            status: 'idle',
            currentJobId: undefined,
            currentJobName: undefined,
            progressPercent: 0
          };
        }
        return p;
      }));
    }

    addActivityLog({
      type: 'print_failed',
      severity: 'warning',
      userName: currentUser.name,
      jobId: job.id,
      jobName: job.partName,
      message: `Cancelled job "${job.partName}" (${job.code}).`,
    });

    showToast({
      title: 'Job Cancelled',
      message: `Job ${job.code} has been cancelled.`,
      type: 'warning'
    });
  };

  const reorderQueue = (sourceIndex: number, destIndex: number) => {
    const queued = jobs.filter(j => j.status === 'queued');
    const others = jobs.filter(j => j.status !== 'queued');

    const result: Job[] = [...queued];
    const removed = result.splice(sourceIndex, 1)[0];
    if (removed) {
      result.splice(destIndex, 0, removed);
    }

    setJobs([...others, ...result]);
    showToast({
      title: 'Queue Updated',
      message: `Reordered priority for "${removed ? removed.partName : 'Job'}".`,
      type: 'info',
      durationMs: 2000
    });
  };

  const changeJobPriority = (jobId: string, priority: JobPriority) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, priority } : j));
    if (isSupabaseConfigured) {
      printJobService.updateJob(jobId, {
        metadata: { priority }
      }).catch(() => {});
    }
    showToast({
      title: 'Priority Changed',
      message: `Job priority updated to ${priority.toUpperCase()}.`,
      type: 'info',
      durationMs: 2000
    });
  };

  const assignPrinterToJob = async (jobId: string, printerId: string) => {
    const printer = printers.find(p => p.id === printerId);
    const job = jobs.find(j => j.id === jobId);
    if (!printer || !job) return;

    if (isSupabaseConfigured) {
      await printJobService.updateJob(jobId, {
        printer_id: printer.id,
        status: 'printing',
        started_at: new Date().toISOString()
      });
    }

    // Command the connector to begin execution
    await printerConnectionManager.sendCommand(printerId, {
      type: 'startPrint',
      parameters: {
        job: {
          id: job.id,
          name: job.partName,
          fileName: job.fileName || `${job.partName.toLowerCase().replace(/\s+/g, '_')}.gcode`,
          estimatedDuration: job.durationEstimatedMinutes * 60,
          layerCount: job.layerCountTotal,
          material: job.materialType
        }
      }
    });

    setJobs(prev => prev.map(j => {
      if (j.id === jobId) {
        return {
          ...j,
          printerId: printer.id,
          printerName: printer.name,
          status: 'printing',
          startedAt: new Date().toISOString()
        };
      }
      return j;
    }));

    setPrinters(prev => prev.map(p => {
      if (p.id === printerId) {
        return {
          ...p,
          status: 'printing',
          currentJobId: job.id,
          currentJobName: job.partName,
          currentJobCustomer: job.customerName,
          progressPercent: 1,
          layerCurrent: 1,
          layerTotal: job.layerCountTotal,
          etaMinutesRemaining: job.durationEstimatedMinutes,
          startedAt: new Date().toISOString()
        };
      }
      return p;
    }));

    addActivityLog({
      type: 'print_start',
      severity: 'success',
      userName: currentUser.name,
      printerId: printer.id,
      printerName: printer.name,
      jobId: job.id,
      jobName: job.partName,
      message: `Dispatched "${job.partName}" to ${printer.name}. Auto bed leveling in progress.`,
    });

    showToast({
      title: 'Job Dispatched',
      message: `"${job.partName}" is starting on ${printer.name}.`,
      type: 'success'
    });
  };

  // Materials & Spool Inventory
  const addMaterial = async (materialData: any) => {
    try {
      if (isSupabaseConfigured && currentWorkspace?.id) {
        const totalGrams = materialData.totalWeightGrams ?? (materialData.initialStockKg ? materialData.initialStockKg * 1000 : 1000);
        const remGrams = materialData.remainingWeightGrams ?? (materialData.stockKg ? materialData.stockKg * 1000 : totalGrams);
        const costKg = materialData.costPerKg ?? materialData.costPerKgAud ?? 25.00;

        const created = await materialService.createMaterial(currentWorkspace.id, {
          name: materialData.name,
          manufacturer: materialData.manufacturer || materialData.supplier || 'Generic',
          type: materialData.type || 'PLA',
          color: materialData.color || 'Default',
          totalWeightGrams: totalGrams,
          remainingWeightGrams: remGrams,
          costPerKg: costKg
        });

        if (created) {
          setMaterials(prev => [created, ...prev.filter(m => m.id !== created.id)]);
        }
      } else {
        const newId = `mat-${(materials.length + 1).toString().padStart(2, '0')}`;
        const newMat: MaterialItem = {
          ...materialData,
          id: newId,
          totalWeightGrams: materialData.totalWeightGrams ?? (materialData.initialStockKg ? materialData.initialStockKg * 1000 : 1000),
          remainingWeightGrams: materialData.remainingWeightGrams ?? (materialData.stockKg ? materialData.stockKg * 1000 : 1000),
          costPerKg: materialData.costPerKg ?? materialData.costPerKgAud ?? 25.00
        };
        setMaterials(prev => [newMat, ...prev]);
      }

      addActivityLog({
        type: 'material_load',
        severity: 'info',
        userName: currentUser.name,
        message: `Registered new material spool: ${materialData.name}.`,
        details: `Type: ${materialData.type || 'PLA'} • Cost: $${(materialData.costPerKg ?? 25).toFixed(2)}/kg.`
      });

      showToast({
        title: 'Material Registered',
        message: `${materialData.name} added to inventory.`,
        type: 'success'
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not add material spool.';
      showToast({
        title: 'Error Adding Material',
        message,
        type: 'danger'
      });
      throw err;
    }
  };

  const updateMaterial = async (id: string, updates: Partial<MaterialItem>) => {
    try {
      if (isSupabaseConfigured) {
        const updated = await materialService.updateMaterial(id, {
          name: updates.name,
          manufacturer: updates.manufacturer,
          type: updates.type,
          color: updates.color,
          totalWeightGrams: updates.totalWeightGrams,
          remainingWeightGrams: updates.remainingWeightGrams,
          costPerKg: updates.costPerKg ?? updates.costPerKgAud
        });

        if (updated) {
          setMaterials(prev => prev.map(m => m.id === id ? updated : m));
        }
      } else {
        setMaterials(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
      }

      showToast({
        title: 'Material Updated',
        message: `Inventory record updated successfully.`,
        type: 'success'
      });
    } catch (err) {
      console.error('Failed to update material:', err);
    }
  };

  const deleteMaterial = async (id: string) => {
    try {
      if (isSupabaseConfigured) {
        await materialService.deleteMaterial(id);
      }
      setMaterials(prev => prev.filter(m => m.id !== id));
      showToast({
        title: 'Material Removed',
        message: 'Spool removed from inventory registry.',
        type: 'warning'
      });
    } catch (err) {
      console.error('Failed to delete material:', err);
    }
  };

  const updateMaterialStock = (id: string, deltaKg: number) => {
    setMaterials(prev => prev.map(m => {
      if (m.id === id) {
        const currStock = m.remainingWeightGrams !== undefined ? m.remainingWeightGrams / 1000 : (m.stockKg || 1);
        const nextStock = Math.max(0, Math.round((currStock + deltaKg) * 100) / 100);
        const nextGrams = Math.round(nextStock * 1000);
        const status = nextStock <= 0.15 ? 'critical' : nextStock <= 0.35 ? 'low_stock' : 'optimal';
        
        if (isSupabaseConfigured) {
          materialService.updateMaterial(id, { remainingWeightGrams: nextGrams }).catch(() => {});
        }

        return {
          ...m,
          remainingWeightGrams: nextGrams,
          stockKg: nextStock,
          status
        };
      }
      return m;
    }));
  };

  const restockMaterial = (id: string, addedKg: number) => {
    setMaterials(prev => prev.map(m => {
      if (m.id === id) {
        const currStock = m.remainingWeightGrams !== undefined ? m.remainingWeightGrams / 1000 : (m.stockKg || 1);
        const nextStock = Math.round((currStock + addedKg) * 100) / 100;
        const nextGrams = Math.round(nextStock * 1000);
        const status = nextStock <= 0.15 ? 'critical' : nextStock <= 0.35 ? 'low_stock' : 'optimal';

        if (isSupabaseConfigured) {
          materialService.updateMaterial(id, { remainingWeightGrams: nextGrams }).catch(() => {});
        }

        return {
          ...m,
          remainingWeightGrams: nextGrams,
          stockKg: nextStock,
          status
        };
      }
      return m;
    }));

    showToast({
      title: 'Inventory Restocked',
      message: `Added +${addedKg} kg to spool inventory.`,
      type: 'success'
    });
  };

  // Maintenance
  const completeMaintenanceTask = async (taskId: string) => {
    const task = maintenanceTasks.find(t => t.id === taskId);
    if (!task) return;

    setMaintenanceTasks(prev => prev.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          status: 'completed',
          lastPerformed: new Date().toISOString().split('T')[0]
        };
      }
      return t;
    }));

    // Boost printer health
    setPrinters(prev => prev.map(p => {
      if (p.id === task.printerId) {
        return {
          ...p,
          healthScore: Math.min(100, p.healthScore + task.healthImpactPercent),
          hoursUntilMaintenance: 120,
          lastMaintenanceDate: new Date().toISOString().split('T')[0]
        };
      }
      return p;
    }));

    addActivityLog({
      type: 'maintenance',
      severity: 'success',
      userName: currentUser.name,
      printerId: task.printerId,
      printerName: task.printerName,
      message: `Completed maintenance: "${task.title}" on ${task.printerName}.`,
      details: `Health score restored by +${task.healthImpactPercent}%.`
    });

    showToast({
      title: 'Maintenance Logged',
      message: `Completed "${task.title}". ${task.printerName} health restored.`,
      type: 'success'
    });
  };

  const createMaintenanceTask = async (taskData: Omit<MaintenanceTask, 'id'>) => {
    const newId = `maint-${(maintenanceTasks.length + 1).toString().padStart(2, '0')}`;
    const newTask: MaintenanceTask = {
      ...taskData,
      id: newId
    };
    setMaintenanceTasks(prev => [newTask, ...prev]);

    showToast({
      title: 'Maintenance Scheduled',
      message: `Task scheduled for ${newTask.dueDate}.`,
      type: 'info'
    });
  };

  // Team
  const inviteTeamMember = async (memberData: Omit<TeamMember, 'id' | 'status' | 'activeJobsCount' | 'lastActive'>) => {
    const newId = `usr-${(teamMembers.length + 1).toString().padStart(2, '0')}`;
    const newMember: TeamMember = {
      ...memberData,
      id: newId,
      status: 'invited',
      activeJobsCount: 0,
      lastActive: 'Invitation sent'
    };
    setTeamMembers(prev => [...prev, newMember]);

    addActivityLog({
      type: 'command_sent',
      severity: 'info',
      userName: currentUser.name,
      message: `Invited ${newMember.name} (${newMember.email}) to workspace with ${newMember.role} permissions.`,
    });

    showToast({
      title: 'Invitation Dispatched',
      message: `Invite email sent to ${newMember.email}.`,
      type: 'success'
    });
  };

  // Notifications
  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    notificationService.markNotificationRead(id).catch(() => {});
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (currentWorkspace?.id) {
      notificationService.markAllNotificationsRead(currentWorkspace.id, user?.id).catch(() => {});
    }
    showToast({
      title: 'Notifications Cleared',
      message: 'All notifications marked as read.',
      type: 'info',
      durationMs: 2000
    });
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  // Simulation triggers
  const triggerSimulatedAlert = () => {
    const activePrinter = printers.find(p => p.status === 'printing');
    if (!activePrinter) return;

    setPrinters(prev => prev.map(p => {
      if (p.id === activePrinter.id) {
        return {
          ...p,
          status: 'attention',
          statusMessage: 'AI Spaghetti Vision detected layer extrusion anomaly at corner.',
          cameraFeed: {
            ...p.cameraFeed,
            isSpaghettiDetected: true
          }
        };
      }
      return p;
    }));

    addNotification({
      title: 'AI Anomaly Detected',
      message: `Computer vision detected adhesion detachment on ${activePrinter.name}.`,
      type: 'alert',
      severity: 'danger',
      printerId: activePrinter.id,
      linkRoute: `/printers/${activePrinter.id}`,
      actionRequired: true
    });

    showToast({
      title: 'Vision Alert Triggered',
      message: `AI Vision flagged defect on ${activePrinter.name}.`,
      type: 'danger'
    });
  };

  const triggerSimulatedJobComplete = () => {
    const printing = printers.find(p => p.status === 'printing');
    if (!printing || !printing.currentJobId) return;

    const jobName = printing.currentJobName || 'Active Job';

    setPrinters(prev => prev.map(p => {
      if (p.id === printing.id) {
        return {
          ...p,
          status: 'idle',
          statusMessage: 'Print finished. Please clear build plate.',
          progressPercent: 100,
          currentJobId: undefined,
          currentJobName: undefined,
          temperatures: { ...p.temperatures, targetNozzle: 0, targetBed: 0 }
        };
      }
      return p;
    }));

    setJobs(prev => prev.map(j => {
      if (j.id === printing.currentJobId) {
        return {
          ...j,
          status: 'completed',
          progressPercent: 100,
          completedAt: new Date().toISOString()
        };
      }
      return j;
    }));

    addActivityLog({
      type: 'print_complete',
      severity: 'success',
      userName: 'System Daemon',
      printerId: printing.id,
      printerName: printing.name,
      message: `Print completed: "${jobName}" on ${printing.name}. Inspection report generated.`,
    });

    addNotification({
      title: 'Print Job Finished',
      message: `"${jobName}" on ${printing.name} finished with 100% layer fidelity.`,
      type: 'job',
      severity: 'success',
      linkRoute: '/jobs'
    });

    showToast({
      title: 'Job Completed!',
      message: `"${jobName}" is ready for part removal.`,
      type: 'success'
    });
  };

  // Live Simulation Engine Ticker (Runs every 3 seconds to create an organic breathing dashboard)
  useEffect(() => {
    if (!isSimulationLive) return;

    const interval = setInterval(() => {
      setPrinters(prevPrinters => {
        return prevPrinters.map(printer => {
          if (printer.status === 'printing') {
            // Organic temperature fluctuation ±0.3°C around target
            const tempNoise = (Math.random() - 0.5) * 0.6;
            const bedNoise = (Math.random() - 0.5) * 0.3;
            const chamberNoise = (Math.random() - 0.5) * 0.2;

            // Increment progress slightly
            const deltaProgress = Math.random() > 0.4 ? 1 : 0;
            const newProgress = Math.min(99, printer.progressPercent + deltaProgress);
            const newLayer = Math.min(
              printer.layerTotal,
              Math.round((newProgress / 100) * printer.layerTotal)
            );
            const newEta = Math.max(1, printer.etaMinutesRemaining - (deltaProgress > 0 ? 1 : 0));

            return {
              ...printer,
              progressPercent: newProgress,
              layerCurrent: newLayer,
              etaMinutesRemaining: newEta,
              temperatures: {
                ...printer.temperatures,
                nozzle: Math.round((printer.temperatures.targetNozzle + tempNoise) * 10) / 10,
                bed: Math.round((printer.temperatures.targetBed + bedNoise) * 10) / 10,
                chamber: Math.round((printer.temperatures.targetChamber + chamberNoise) * 10) / 10
              },
              telemetry: {
                ...printer.telemetry,
                powerWatt: Math.max(120, Math.round(printer.telemetry.powerWatt + (Math.random() - 0.5) * 8)),
                humidityPercent: Math.max(10, Math.min(30, Math.round(printer.telemetry.humidityPercent + (Math.random() - 0.5) * 0.5)))
              }
            };
          } else if (printer.status === 'idle') {
            // Cool down slowly towards ambient
            return {
              ...printer,
              temperatures: {
                ...printer.temperatures,
                nozzle: Math.max(24, Math.round((printer.temperatures.nozzle * 0.98) * 10) / 10),
                bed: Math.max(22, Math.round((printer.temperatures.bed * 0.98) * 10) / 10)
              }
            };
          }
          return printer;
        });
      });
    }, 3000 / simulationSpeedMultiplier);

    return () => clearInterval(interval);
  }, [isSimulationLive, simulationSpeedMultiplier]);

  // Derived collections
  const activeJobs = jobs.filter(j => j.status === 'printing' || j.status === 'paused');
  const queuedJobs = jobs.filter(j => j.status === 'queued');
  const completedJobs = jobs.filter(j => j.status === 'completed');
  const unreadNotificationCount = notifications.filter(n => !n.read).length;

  // Global Keyboard shortcuts (⌘K / Ctrl+K, Esc, etc.)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
      if (e.key === 'Escape' && isCommandPaletteOpen) {
        setIsCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen]);

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        navigateTo,
        selectedPrinterId,
        setSelectedPrinterId,
        selectedJobId,
        setSelectedJobId,
        currentWorkspace,
        workspaces,
        workspaceLoading,
        createWorkspace,
        workspace,
        updateWorkspace,
        workspacesList,
        activeWorkspaceId,
        switchWorkspace,
        printers,
        printersLoading,
        loadWorkspacePrinters,
        getPrinterById,
        updatePrinter,
        addPrinter,
        pausePrinter,
        resumePrinter,
        stopPrinter,
        restartPrinter,
        homePrinter,
        preheatPrinter,
        coolDownPrinter,
        emergencyStopAll,
        togglePrinterLed,
        togglePrinterNightVision,
        jobs,
        jobsLoading,
        loadWorkspaceJobs,
        activeJobs,
        queuedJobs,
        completedJobs,
        createJob,
        cancelJob,
        reorderQueue,
        changeJobPriority,
        assignPrinterToJob,
        materials,
        materialsLoading,
        loadWorkspaceMaterials,
        addMaterial,
        updateMaterial,
        deleteMaterial,
        updateMaterialStock,
        restockMaterial,
        electricityCostPerKwh,
        updateElectricityCostPerKwh,
        maintenanceTasks,
        completeMaintenanceTask,
        createMaintenanceTask,
        teamMembers,
        inviteTeamMember,
        currentUser,
        activityLogs,
        addActivityLog,
        loadWorkspaceEvents,
        notifications,
        unreadNotificationCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearNotifications,
        loadWorkspaceNotifications,
        toasts,
        showToast,
        removeToast,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        isSimulationLive,
        setIsSimulationLive,
        simulationSpeedMultiplier,
        setSimulationSpeedMultiplier,
        triggerSimulatedAlert,
        triggerSimulatedJobComplete,
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebar,
        isHelpModalOpen,
        setIsHelpModalOpen,
        isAddPrinterModalOpen,
        setIsAddPrinterModalOpen,
        user,
        session,
        authLoading,
        authMode,
        setAuthMode,
        userProfile,
        signOut,
        isAuthenticated
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
