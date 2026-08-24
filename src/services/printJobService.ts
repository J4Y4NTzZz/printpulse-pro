import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DbPrintJob, Job, JobPriority, JobStatus } from '../types';

export const printJobService = {
  /**
   * Fetch all print jobs belonging to a given workspace from Supabase,
   * ordered by creation timestamp descending.
   */
  async getJobs(workspaceId: string): Promise<DbPrintJob[]> {
    if (!isSupabaseConfigured || !workspaceId) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('print_jobs')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading print jobs from Supabase:', error);
        throw error;
      }

      return data || [];
    } catch (err) {
      console.warn('printJobService.getJobs failed:', err);
      return [];
    }
  },

  /**
   * Fetch all print jobs assigned to a specific printer.
   */
  async getPrinterJobs(printerId: string): Promise<DbPrintJob[]> {
    if (!isSupabaseConfigured || !printerId) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('print_jobs')
        .select('*')
        .eq('printer_id', printerId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching jobs for printer:', error);
        return [];
      }

      return data || [];
    } catch (err) {
      console.warn('printJobService.getPrinterJobs failed:', err);
      return [];
    }
  },

  /**
   * Fetch all active jobs (printing or paused) in a workspace.
   */
  async getActiveJobs(workspaceId: string): Promise<DbPrintJob[]> {
    if (!isSupabaseConfigured || !workspaceId) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('print_jobs')
        .select('*')
        .eq('workspace_id', workspaceId)
        .in('status', ['printing', 'paused', 'heating'])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching active jobs:', error);
        return [];
      }

      return data || [];
    } catch (err) {
      console.warn('printJobService.getActiveJobs failed:', err);
      return [];
    }
  },

  /**
   * Fetch a single print job by ID.
   */
  async getJob(jobId: string): Promise<DbPrintJob | null> {
    if (!isSupabaseConfigured || !jobId) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('print_jobs')
        .select('*')
        .eq('id', jobId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching job by ID:', error);
        return null;
      }

      return data;
    } catch (err) {
      console.warn('printJobService.getJob failed:', err);
      return null;
    }
  },

  /**
   * Create a new print job in public.print_jobs.
   */
  async createJob(workspaceId: string, jobData: Partial<DbPrintJob>): Promise<DbPrintJob | null> {
    if (!isSupabaseConfigured || !workspaceId) {
      throw new Error('Supabase or workspace ID is missing');
    }

    try {
      const newRecord = {
        workspace_id: workspaceId,
        printer_id: jobData.printer_id || null,
        name: jobData.name || 'New Print Job',
        file_name: jobData.file_name || null,
        status: jobData.status || 'queued',
        progress: jobData.progress ?? 0,
        started_at: jobData.started_at || null,
        completed_at: jobData.completed_at || null,
        estimated_duration_seconds: jobData.estimated_duration_seconds ?? null,
        actual_duration_seconds: jobData.actual_duration_seconds ?? null,
        material_used_grams: jobData.material_used_grams ?? null,
        estimated_cost: jobData.estimated_cost ?? null,
        metadata: jobData.metadata || {}
      };

      const { data, error } = await supabase
        .from('print_jobs')
        .insert([newRecord])
        .select()
        .single();

      if (error) {
        console.error('Error inserting print job into Supabase:', error);
        throw error;
      }

      return data;
    } catch (err: any) {
      console.error('Failed to create print job:', err);
      throw new Error(err.message || 'Unable to create print job. Please try again.');
    }
  },

  /**
   * Update an existing print job record in public.print_jobs.
   */
  async updateJob(jobId: string, updates: Partial<DbPrintJob>): Promise<DbPrintJob | null> {
    if (!isSupabaseConfigured || !jobId) {
      return null;
    }

    try {
      const cleanUpdates: Partial<DbPrintJob> = { ...updates };
      // Prevent updating immutable id or workspace_id directly
      delete cleanUpdates.id;
      delete cleanUpdates.workspace_id;

      const { data, error } = await supabase
        .from('print_jobs')
        .update(cleanUpdates)
        .eq('id', jobId)
        .select()
        .single();

      if (error) {
        console.error('Error updating print job in Supabase:', error);
        return null;
      }

      return data;
    } catch (err) {
      console.error('Failed to update print job:', err);
      return null;
    }
  },

  /**
   * Cancel an active or queued print job.
   */
  async cancelJob(jobId: string): Promise<DbPrintJob | null> {
    if (!isSupabaseConfigured || !jobId) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('print_jobs')
        .update({
          status: 'cancelled',
          completed_at: new Date().toISOString()
        })
        .eq('id', jobId)
        .select()
        .single();

      if (error) {
        console.error('Error cancelling print job:', error);
        return null;
      }

      return data;
    } catch (err) {
      console.error('Failed to cancel print job:', err);
      return null;
    }
  },

  /**
   * Subscribe to real-time changes in print_jobs for a given workspace.
   */
  subscribeToWorkspaceJobs(
    workspaceId: string,
    onInsertOrUpdate: (job: DbPrintJob) => void,
    onDelete?: (jobId: string) => void
  ): () => void {
    if (!isSupabaseConfigured || !workspaceId) {
      return () => {};
    }

    const channel = supabase
      .channel(`workspace-jobs-${workspaceId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'print_jobs',
          filter: `workspace_id=eq.${workspaceId}`
        },
        payload => {
          if (payload.eventType === 'DELETE') {
            if (onDelete && payload.old?.id) {
              onDelete(payload.old.id);
            }
          } else if (payload.new) {
            onInsertOrUpdate(payload.new as DbPrintJob);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  /**
   * Transforms a Supabase DbPrintJob record into a full UI-ready Job model.
   */
  mapDbJobToUiJob(db: DbPrintJob, printerName?: string): Job {
    const meta = db.metadata || {};
    const shortCode = meta.code || (db.id.length > 8 ? `JOB-${db.id.substring(0, 8).toUpperCase()}` : `JOB-${db.id.toUpperCase()}`);

    const durationEstMinutes = db.estimated_duration_seconds
      ? Math.round(db.estimated_duration_seconds / 60)
      : (meta.durationEstimatedMinutes || 60);

    const durationActMinutes = db.actual_duration_seconds
      ? Math.round(db.actual_duration_seconds / 60)
      : (meta.durationActualMinutes !== undefined ? meta.durationActualMinutes : undefined);

    const totalLayers = meta.layerCountTotal || 120;
    const progressVal = typeof db.progress === 'number' ? Math.min(100, Math.max(0, Math.round(db.progress))) : 0;
    const currentLayer = meta.layerCurrent !== undefined ? meta.layerCurrent : Math.min(totalLayers, Math.floor((progressVal / 100) * totalLayers));

    return {
      id: db.id,
      code: shortCode,
      partName: db.name || 'Unnamed Part',
      projectName: meta.projectName || 'Additive Production Run',
      customerName: meta.customerName || 'Standard Production',
      printerId: db.printer_id || undefined,
      printerName: printerName || meta.printerName || undefined,
      operatorName: meta.operatorName || 'Fleet Operator',
      status: (db.status as JobStatus) || 'queued',
      priority: (meta.priority as JobPriority) || 'normal',
      progressPercent: progressVal,
      materialType: meta.materialType || 'PLA',
      materialColor: meta.materialColor || 'Default',
      materialColorHex: meta.materialColorHex || '#1e293b',
      weightGrams: typeof db.material_used_grams === 'number' ? db.material_used_grams : (meta.weightGrams ?? 0),
      layerCountTotal: totalLayers,
      layerCurrent: currentLayer,
      durationEstimatedMinutes: durationEstMinutes,
      durationActualMinutes: durationActMinutes,
      startedAt: db.started_at || undefined,
      completedAt: db.completed_at || undefined,
      costAud: typeof db.estimated_cost === 'number' ? db.estimated_cost : (meta.costAud ?? 0),
      notes: meta.notes,
      slicerProfile: meta.slicerProfile || 'PrintPulse Pro Standard 0.20mm',
      infillPercent: meta.infillPercent ?? 20,
      failureReason: meta.failureReason,
      fileName: db.file_name || meta.fileName || 'model.gcode'
    };
  },

  /**
   * Transforms a UI Job model into a DbPrintJob payload suitable for Supabase insertion/updating.
   */
  mapUiJobToDb(workspaceId: string, job: Partial<Job>): Partial<DbPrintJob> {
    return {
      workspace_id: workspaceId,
      printer_id: job.printerId || null,
      name: job.partName || 'Print Job',
      file_name: job.fileName || (job.partName ? `${job.partName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.gcode` : 'model.gcode'),
      status: job.status || 'queued',
      progress: job.progressPercent ?? 0,
      started_at: job.startedAt || null,
      completed_at: job.completedAt || null,
      estimated_duration_seconds: job.durationEstimatedMinutes ? job.durationEstimatedMinutes * 60 : null,
      actual_duration_seconds: job.durationActualMinutes ? job.durationActualMinutes * 60 : null,
      material_used_grams: job.weightGrams ?? null,
      estimated_cost: job.costAud ?? null,
      metadata: {
        code: job.code,
        projectName: job.projectName,
        customerName: job.customerName,
        operatorName: job.operatorName,
        printerName: job.printerName,
        priority: job.priority,
        materialType: job.materialType,
        materialColor: job.materialColor,
        materialColorHex: job.materialColorHex,
        layerCountTotal: job.layerCountTotal,
        layerCurrent: job.layerCurrent,
        slicerProfile: job.slicerProfile,
        infillPercent: job.infillPercent,
        notes: job.notes,
        failureReason: job.failureReason
      }
    };
  }
};
