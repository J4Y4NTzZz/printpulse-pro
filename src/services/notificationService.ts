import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DbNotification, EventSeverity, NotificationItem, SeverityType } from '../types';

// In-memory fallback notification store for local/offline resilience
const localNotificationStore = new Map<string, DbNotification[]>();

// Prevent duplicate Realtime subscriptions
const activeNotificationChannels = new Map<string, any>();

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

export const notificationService = {
  /**
   * Fetch all notifications for a given workspace and/or user.
   */
  async getNotifications(workspaceId?: string, userId?: string): Promise<DbNotification[]> {
    let dbNotifs: DbNotification[] = [];

    if (isSupabaseConfigured) {
      try {
        let query = supabase
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);

        if (workspaceId) {
          query = query.eq('workspace_id', workspaceId);
        }
        if (userId) {
          query = query.or(`user_id.eq.${userId},user_id.is.null`);
        }

        const { data, error } = await query;
        if (!error && data) {
          dbNotifs = data;
        } else if (error) {
          console.warn('Error fetching notifications from Supabase:', error.message);
        }
      } catch (err) {
        console.warn('notificationService.getNotifications failed:', err);
      }
    }

    // Merge with local notification store
    const localList: DbNotification[] = [];
    if (workspaceId) {
      const wsList = localNotificationStore.get(workspaceId) || [];
      localList.push(...wsList);
    } else {
      localNotificationStore.forEach(list => localList.push(...list));
    }

    const mergedMap = new Map<string, DbNotification>();
    localList.forEach(n => mergedMap.set(n.id, n));
    dbNotifs.forEach(n => mergedMap.set(n.id, n));

    return Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 100);
  },

  /**
   * Create a new alert notification in public.notifications
   */
  async createNotification(
    workspaceId: string,
    notifData: {
      userId?: string | null;
      type: string;
      title: string;
      message: string;
      severity?: EventSeverity;
      metadata?: Record<string, any>;
    }
  ): Promise<DbNotification | null> {
    if (!workspaceId) return null;

    const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newRecord: DbNotification = {
      id: notifId,
      workspace_id: workspaceId,
      user_id: notifData.userId || null,
      type: notifData.type,
      title: notifData.title,
      message: notifData.message,
      read: false,
      metadata: {
        ...(notifData.metadata || {}),
        severity: notifData.severity || 'info'
      },
      created_at: new Date().toISOString()
    };

    // Store locally
    const current = localNotificationStore.get(workspaceId) || [];
    localNotificationStore.set(workspaceId, [newRecord, ...current].slice(0, 200));

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('notifications')
          .insert({
            workspace_id: workspaceId,
            user_id: newRecord.user_id,
            type: newRecord.type,
            title: newRecord.title,
            message: newRecord.message,
            read: false,
            metadata: newRecord.metadata
          })
          .select()
          .single();

        if (!error && data) {
          return data;
        }
        if (error) {
          console.debug('Supabase notifications insert note:', error.message);
        }
      } catch (err) {
        console.warn('notificationService.createNotification exception:', err);
      }
    }

    return newRecord;
  },

  /**
   * Mark a single notification as read
   */
  async markNotificationRead(notificationId: string): Promise<boolean> {
    if (!notificationId) return false;

    // Update local cache
    localNotificationStore.forEach(list => {
      const target = list.find(n => n.id === notificationId);
      if (target) {
        target.read = true;
      }
    });

    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase
          .from('notifications')
          .update({ read: true })
          .eq('id', notificationId);

        if (error) {
          console.warn('Supabase markNotificationRead note:', error.message);
        }
      } catch (err) {
        console.warn('notificationService.markNotificationRead failed:', err);
      }
    }

    return true;
  },

  /**
   * Mark all notifications as read for a workspace and/or user
   */
  async markAllNotificationsRead(workspaceId?: string, userId?: string): Promise<boolean> {
    // Update local cache
    if (workspaceId) {
      const list = localNotificationStore.get(workspaceId) || [];
      list.forEach(n => { n.read = true; });
    } else {
      localNotificationStore.forEach(list => {
        list.forEach(n => { n.read = true; });
      });
    }

    if (isSupabaseConfigured) {
      try {
        let query = supabase
          .from('notifications')
          .update({ read: true })
          .eq('read', false);

        if (workspaceId) {
          query = query.eq('workspace_id', workspaceId);
        }
        if (userId) {
          query = query.or(`user_id.eq.${userId},user_id.is.null`);
        }

        const { error } = await query;
        if (error) {
          console.warn('Supabase markAllNotificationsRead note:', error.message);
        }
      } catch (err) {
        console.warn('notificationService.markAllNotificationsRead failed:', err);
      }
    }

    return true;
  },

  /**
   * Subscribe to Supabase Realtime channel for notifications.
   * Deduplicates active channels automatically.
   */
  subscribeToNotifications(
    workspaceId: string,
    onInsert: (notif: DbNotification) => void,
    onUpdate?: (notif: DbNotification) => void
  ): () => void {
    if (!isSupabaseConfigured || !workspaceId) {
      return () => {};
    }

    const channelKey = `workspace-notifications-${workspaceId}`;

    // Deduplicate subscriptions: remove existing channel if already created
    if (activeNotificationChannels.has(channelKey)) {
      const old = activeNotificationChannels.get(channelKey);
      supabase.removeChannel(old);
      activeNotificationChannels.delete(channelKey);
    }

    const channel = supabase
      .channel(channelKey)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `workspace_id=eq.${workspaceId}`
        },
        payload => {
          if (payload.new) {
            onInsert(payload.new as DbNotification);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `workspace_id=eq.${workspaceId}`
        },
        payload => {
          if (payload.new && onUpdate) {
            onUpdate(payload.new as DbNotification);
          }
        }
      )
      .subscribe((status, err) => {
        if (err) {
          console.warn(`Realtime subscription error on ${channelKey}:`, err);
        }
      });

    activeNotificationChannels.set(channelKey, channel);

    return () => {
      supabase.removeChannel(channel);
      activeNotificationChannels.delete(channelKey);
    };
  },

  /**
   * Map DbNotification to UI NotificationItem
   */
  mapDbNotificationToUi(dbNotif: DbNotification): NotificationItem {
    const rawType = dbNotif.type || 'alert';
    let uiType: NotificationItem['type'] = 'alert';

    if (rawType.includes('job') || rawType.includes('print')) uiType = 'job';
    else if (rawType.includes('maint')) uiType = 'maintenance';
    else if (rawType.includes('stock') || rawType.includes('material')) uiType = 'inventory';
    else if (rawType.includes('system') || rawType.includes('connect')) uiType = 'system';

    const severity = (dbNotif.metadata?.severity as SeverityType) || (rawType.includes('error') ? 'danger' : 'info');
    const createdAt = dbNotif.created_at || new Date().toISOString();

    return {
      id: dbNotif.id,
      title: dbNotif.title,
      message: dbNotif.message,
      type: uiType,
      severity,
      timestamp: new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      relativeTime: formatRelativeTime(createdAt),
      read: Boolean(dbNotif.read),
      linkRoute: dbNotif.metadata?.linkRoute || (dbNotif.metadata?.printer_id ? `/printers/${dbNotif.metadata.printer_id}` : undefined),
      printerId: dbNotif.metadata?.printer_id || undefined,
      actionRequired: Boolean(dbNotif.metadata?.actionRequired)
    };
  }
};
