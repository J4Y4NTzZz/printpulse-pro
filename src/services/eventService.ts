import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DbPrinterEvent, EventSeverity, ActivityLogItem, SeverityType } from '../types';

// In-memory fallback event store for offline/local resilience
const localEventStore = new Map<string, DbPrinterEvent[]>();

// Keep track of active Realtime channels to prevent duplicate subscriptions
const activeChannels = new Map<string, any>();

function formatRelativeTime(dateString: string): string {
  try {
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
    if (diff < 10) return 'Just now';
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  } catch {
    return 'Recently';
  }
}

export const eventService = {
  /**
   * Create an operational printer event in public.printer_events
   */
  async createEvent(
    workspaceId: string,
    eventData: {
      printerId?: string | null;
      eventType: string;
      severity?: EventSeverity;
      title?: string;
      description?: string;
      metadata?: Record<string, any>;
    }
  ): Promise<DbPrinterEvent | null> {
    if (!workspaceId) {
      return null;
    }

    const eventId = `ev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newRecord: DbPrinterEvent = {
      id: eventId,
      workspace_id: workspaceId,
      printer_id: eventData.printerId || null,
      event_type: eventData.eventType,
      severity: eventData.severity || 'info',
      title: eventData.title || eventData.eventType.replace(/_/g, ' ').toUpperCase(),
      description: eventData.description || '',
      metadata: eventData.metadata || {},
      created_at: new Date().toISOString()
    };

    // Store in local workspace cache first
    const list = localEventStore.get(workspaceId) || [];
    localEventStore.set(workspaceId, [newRecord, ...list].slice(0, 500));

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('printer_events')
          .insert({
            workspace_id: workspaceId,
            printer_id: newRecord.printer_id,
            event_type: newRecord.event_type,
            severity: newRecord.severity,
            title: newRecord.title,
            description: newRecord.description,
            metadata: newRecord.metadata
          })
          .select()
          .single();

        if (!error && data) {
          return data;
        }
        if (error) {
          // Log note if RLS restricts client-side insert
          console.debug('Supabase printer_events insert note:', error.message);
        }
      } catch (err) {
        console.warn('eventService.createEvent exception:', err);
      }
    }

    return newRecord;
  },

  /**
   * Fetch all operational events belonging to a workspace from Supabase,
   * sorted newest first.
   */
  async getWorkspaceEvents(workspaceId: string, limit = 100): Promise<DbPrinterEvent[]> {
    if (!workspaceId) return [];

    let dbEvents: DbPrinterEvent[] = [];

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('printer_events')
          .select('*')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (!error && data) {
          dbEvents = data;
        } else if (error) {
          console.warn('Error fetching workspace events from Supabase:', error.message);
        }
      } catch (err) {
        console.warn('eventService.getWorkspaceEvents failed:', err);
      }
    }

    // Merge with any local in-memory events
    const local = localEventStore.get(workspaceId) || [];
    const mergedMap = new Map<string, DbPrinterEvent>();

    // Add local first
    local.forEach(e => mergedMap.set(e.id, e));
    // Add db events (overwrites local matching IDs)
    dbEvents.forEach(e => mergedMap.set(e.id, e));

    return Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, limit);
  },

  /**
   * Fetch operational events for a specific printer.
   */
  async getPrinterEvents(printerId: string, limit = 50): Promise<DbPrinterEvent[]> {
    if (!printerId) return [];

    let dbEvents: DbPrinterEvent[] = [];

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('printer_events')
          .select('*')
          .eq('printer_id', printerId)
          .order('created_at', { ascending: false })
          .limit(limit);

        if (!error && data) {
          dbEvents = data;
        } else if (error) {
          console.warn('Error fetching printer events from Supabase:', error.message);
        }
      } catch (err) {
        console.warn('eventService.getPrinterEvents failed:', err);
      }
    }

    // Check all local caches
    const localMatches: DbPrinterEvent[] = [];
    localEventStore.forEach(list => {
      list.forEach(e => {
        if (e.printer_id === printerId) {
          localMatches.push(e);
        }
      });
    });

    const mergedMap = new Map<string, DbPrinterEvent>();
    localMatches.forEach(e => mergedMap.set(e.id, e));
    dbEvents.forEach(e => mergedMap.set(e.id, e));

    return Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, limit);
  },

  /**
   * Subscribe to Supabase Realtime channel for workspace printer events.
   * Deduplicates active channels automatically.
   */
  subscribeToWorkspaceEvents(
    workspaceId: string,
    onEvent: (event: DbPrinterEvent) => void
  ): () => void {
    if (!isSupabaseConfigured || !workspaceId) {
      return () => {};
    }

    const channelKey = `workspace-events-${workspaceId}`;

    // Clean up existing channel for this workspace if already open to prevent duplicate subscriptions
    if (activeChannels.has(channelKey)) {
      const oldChannel = activeChannels.get(channelKey);
      supabase.removeChannel(oldChannel);
      activeChannels.delete(channelKey);
    }

    const channel = supabase
      .channel(channelKey)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'printer_events',
          filter: `workspace_id=eq.${workspaceId}`
        },
        payload => {
          if (payload.new) {
            onEvent(payload.new as DbPrinterEvent);
          }
        }
      )
      .subscribe((status, err) => {
        if (err) {
          console.warn(`Realtime subscription error on ${channelKey}:`, err);
        }
      });

    activeChannels.set(channelKey, channel);

    return () => {
      supabase.removeChannel(channel);
      activeChannels.delete(channelKey);
    };
  },

  /**
   * Map DbPrinterEvent to UI ActivityLogItem for timeline presentation
   */
  mapDbEventToActivity(
    dbEvent: DbPrinterEvent,
    printerName?: string,
    userName = 'System'
  ): ActivityLogItem {
    const rawType = dbEvent.event_type || 'status_change';
    let activityType: ActivityLogItem['type'] = 'printer_alert';

    if (rawType.includes('start')) activityType = 'print_start';
    else if (rawType.includes('complete')) activityType = 'print_complete';
    else if (rawType.includes('pause')) activityType = 'print_paused';
    else if (rawType.includes('fail') || rawType.includes('cancel')) activityType = 'print_failed';
    else if (rawType.includes('maint')) activityType = 'maintenance';
    else if (rawType.includes('material')) activityType = 'material_load';
    else if (rawType.includes('command') || rawType.includes('connect')) activityType = 'command_sent';

    const severity = (dbEvent.severity as SeverityType) || 'info';
    const createdAt = dbEvent.created_at || new Date().toISOString();

    return {
      id: dbEvent.id,
      timestamp: new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      relativeTime: formatRelativeTime(createdAt),
      type: activityType,
      severity,
      userName: dbEvent.metadata?.user_name || userName,
      printerId: dbEvent.printer_id || undefined,
      printerName: printerName || dbEvent.metadata?.printer_name || undefined,
      jobId: dbEvent.metadata?.job_id || undefined,
      jobName: dbEvent.metadata?.job_name || undefined,
      message: dbEvent.title || dbEvent.description || rawType.replace(/_/g, ' ').toUpperCase(),
      details: dbEvent.description || dbEvent.metadata?.details || ''
    };
  }
};
