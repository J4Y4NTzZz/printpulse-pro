/**
 * PrintPulse Pro - Fleet Telemetry Service
 * Manages normalized telemetry ingestion, 5-second persistence throttling,
 * historical querying, Supabase Realtime subscriptions, event auditing, and fleet metrics.
 */

import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  DbPrinterTelemetry,
  DbPrinterEvent,
  FleetStats,
  FleetHealth,
  Printer
} from '../types';
import {
  PrinterTelemetryUpdate,
  PrinterTelemetry
} from '../printer-connectors/types';
import { eventService } from './eventService';

const PERSISTENCE_THROTTLE_MS = 5000; // 5-second database persistence throttle
const MAX_LOCAL_HISTORY_POINTS = 300; // In-memory ring buffer per printer
const EVENT_DEDUP_WINDOW_MS = 5000; // 5-second event deduplication window

class TelemetryService {
  private static instance: TelemetryService | null = null;

  // Last persisted timestamp map: printerId -> epoch ms
  private lastPersistTimestamp: Map<string, number> = new Map();

  // In-memory latest telemetry snapshot: printerId -> DbPrinterTelemetry
  private latestTelemetryCache: Map<string, DbPrinterTelemetry> = new Map();

  // In-memory historical ring buffer: printerId -> DbPrinterTelemetry[]
  private historyRingBuffer: Map<string, DbPrinterTelemetry[]> = new Map();

  // In-memory event buffer: printerId -> DbPrinterEvent[]
  private eventRingBuffer: Map<string, DbPrinterEvent[]> = new Map();

  // Last recorded event timestamps for deduplication: `${printerId}:${eventType}` -> epoch ms
  private lastEventTimestamps: Map<string, number> = new Map();

  // Active Realtime listeners / subscribers
  private localTelemetryListeners: Map<string, Set<(t: DbPrinterTelemetry) => void>> = new Map();

  private constructor() {}

  public static getInstance(): TelemetryService {
    if (!TelemetryService.instance) {
      TelemetryService.instance = new TelemetryService();
    }
    return TelemetryService.instance;
  }

  /**
   * Transforms a live PrinterTelemetryUpdate into normalized DbPrinterTelemetry.
   */
  public mapUpdateToDbTelemetry(
    update: PrinterTelemetryUpdate,
    workspaceId?: string
  ): DbPrinterTelemetry {
    const t = update.telemetry;
    return {
      printer_id: update.printerId,
      workspace_id: workspaceId,
      nozzle_temperature: t.nozzleTemperature !== null ? Math.round(t.nozzleTemperature * 10) / 10 : null,
      nozzle_target_temperature: t.nozzleTargetTemperature !== null ? Math.round(t.nozzleTargetTemperature * 10) / 10 : null,
      bed_temperature: t.bedTemperature !== null ? Math.round(t.bedTemperature * 10) / 10 : null,
      bed_target_temperature: t.bedTargetTemperature !== null ? Math.round(t.bedTargetTemperature * 10) / 10 : null,
      chamber_temperature: t.chamberTemperature !== null ? Math.round(t.chamberTemperature * 10) / 10 : null,
      print_progress: t.printProgress !== null ? Math.round(t.printProgress * 10) / 10 : null,
      current_layer: t.currentLayer,
      total_layers: t.totalLayers,
      print_speed: t.printSpeed,
      fan_speed: t.fanSpeed,
      estimated_time_remaining: t.estimatedTimeRemaining,
      power_state: t.powerState || 'on',
      status: update.status,
      connection_status: update.connectionStatus,
      recorded_at: update.timestamp || new Date().toISOString(),
      raw_payload: update.currentJob ? { job: update.currentJob } : null
    };
  }

  /**
   * Receive live telemetry update from a connector or worker stream.
   * Updates in-memory buffers immediately and throttles database persistence to 5s.
   */
  public async recordTelemetry(
    update: PrinterTelemetryUpdate,
    workspaceId?: string
  ): Promise<void> {
    const printerId = update.printerId;
    const dbTelemetry = this.mapUpdateToDbTelemetry(update, workspaceId);

    // 1. Update in-memory latest cache
    this.latestTelemetryCache.set(printerId, dbTelemetry);

    // 2. Append to local ring buffer for instant UI responsiveness and offline fallback
    let buffer = this.historyRingBuffer.get(printerId);
    if (!buffer) {
      buffer = [];
      this.historyRingBuffer.set(printerId, buffer);
    }
    buffer.push(dbTelemetry);
    if (buffer.length > MAX_LOCAL_HISTORY_POINTS) {
      buffer.shift();
    }

    // 3. Notify local listeners (components subscribed directly to this printer)
    const listeners = this.localTelemetryListeners.get(printerId);
    if (listeners && listeners.size > 0) {
      listeners.forEach(cb => {
        try {
          cb(dbTelemetry);
        } catch (err) {
          console.error(`Telemetry listener error for ${printerId}:`, err);
        }
      });
    }

    // 4. Check 5-second persistence throttling
    const now = Date.now();
    const lastPersist = this.lastPersistTimestamp.get(printerId) || 0;

    if (now - lastPersist >= PERSISTENCE_THROTTLE_MS) {
      this.lastPersistTimestamp.set(printerId, now);
      await this.persistTelemetryToDatabase(dbTelemetry);
    }
  }

  /**
   * Persist a single throttled telemetry snapshot into Supabase table public.printer_telemetry
   */
  private async persistTelemetryToDatabase(record: DbPrinterTelemetry): Promise<void> {
    if (!isSupabaseConfigured || !record.printer_id) return;

    try {
      const payload: Record<string, any> = {
        printer_id: record.printer_id,
        nozzle_temperature: record.nozzle_temperature,
        nozzle_target_temperature: record.nozzle_target_temperature,
        bed_temperature: record.bed_temperature,
        bed_target_temperature: record.bed_target_temperature,
        chamber_temperature: record.chamber_temperature,
        print_progress: record.print_progress,
        current_layer: record.current_layer,
        total_layers: record.total_layers,
        print_speed: record.print_speed,
        fan_speed: record.fan_speed,
        estimated_time_remaining: record.estimated_time_remaining,
        power_state: record.power_state,
        status: record.status,
        connection_status: record.connection_status,
        recorded_at: record.recorded_at || new Date().toISOString()
      };

      if (record.workspace_id) {
        payload.workspace_id = record.workspace_id;
      }
      if (record.raw_payload) {
        payload.raw_payload = record.raw_payload;
      }

      const { error } = await supabase
        .from('printer_telemetry')
        .insert([payload]);

      if (error) {
        // Suppress benign missing table warnings in non-migrated preview environments
        if (error.code !== '42P01') {
          console.warn('Telemetry persistence notice:', error.message);
        }
      }
    } catch (err) {
      // Non-blocking catch to ensure telemetry stream continues undisturbed
      console.warn('Telemetry persistence caught:', err);
    }
  }

  /**
   * Retrieve historical telemetry for a printer.
   * Queries Supabase first; falls back to in-memory historical ring buffer.
   */
  public async getTelemetryHistory(
    printerId: string,
    options?: {
      startTime?: string | Date;
      endTime?: string | Date;
      limit?: number;
    }
  ): Promise<DbPrinterTelemetry[]> {
    const limit = options?.limit || 100;

    if (isSupabaseConfigured && printerId) {
      try {
        let query = supabase
          .from('printer_telemetry')
          .select('*')
          .eq('printer_id', printerId)
          .order('recorded_at', { ascending: true })
          .limit(limit);

        if (options?.startTime) {
          const iso = typeof options.startTime === 'string' ? options.startTime : options.startTime.toISOString();
          query = query.gte('recorded_at', iso);
        }

        if (options?.endTime) {
          const iso = typeof options.endTime === 'string' ? options.endTime : options.endTime.toISOString();
          query = query.lte('recorded_at', iso);
        }

        const { data, error } = await query;

        if (!error && data && data.length > 0) {
          return data as DbPrinterTelemetry[];
        }
      } catch (err) {
        console.warn('Supabase getTelemetryHistory fallback to memory:', err);
      }
    }

    // Fallback: return in-memory ring buffer
    const local = this.historyRingBuffer.get(printerId) || [];
    if (local.length > 0) {
      return [...local];
    }

    // Default baseline initial snapshot if nothing recorded yet
    const now = new Date();
    return [
      {
        printer_id: printerId,
        nozzle_temperature: 24.0,
        nozzle_target_temperature: 0,
        bed_temperature: 23.0,
        bed_target_temperature: 0,
        chamber_temperature: 22.0,
        print_progress: 0,
        current_layer: 0,
        total_layers: 0,
        print_speed: 100,
        fan_speed: 0,
        status: 'idle',
        connection_status: 'connected',
        recorded_at: now.toISOString()
      }
    ];
  }

  /**
   * Retrieve latest telemetry snapshot for a printer.
   */
  public async getLatestTelemetry(printerId: string): Promise<DbPrinterTelemetry | null> {
    const cached = this.latestTelemetryCache.get(printerId);
    if (cached) {
      return cached;
    }

    if (isSupabaseConfigured && printerId) {
      try {
        const { data, error } = await supabase
          .from('printer_telemetry')
          .select('*')
          .eq('printer_id', printerId)
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          this.latestTelemetryCache.set(printerId, data as DbPrinterTelemetry);
          return data as DbPrinterTelemetry;
        }
      } catch (err) {
        console.warn('Supabase getLatestTelemetry notice:', err);
      }
    }

    return null;
  }

  /**
   * Record a printer lifecycle event (connected, print_started, error, etc.) with deduplication.
   */
  public async recordPrinterEvent(event: {
    printerId: string;
    workspaceId?: string;
    type: string;
    message?: string;
    data?: Record<string, any>;
  }): Promise<void> {
    const dedupKey = `${event.printerId}:${event.type}`;
    const now = Date.now();
    const lastTime = this.lastEventTimestamps.get(dedupKey) || 0;

    // Deduplicate identical events within window
    if (now - lastTime < EVENT_DEDUP_WINDOW_MS) {
      return;
    }
    this.lastEventTimestamps.set(dedupKey, now);

    const severity = event.type.includes('error') ? 'critical' : event.type.includes('pause') ? 'warning' : event.type.includes('complete') ? 'success' : 'info';
    await eventService.createEvent(event.workspaceId || 'default-workspace', {
      printerId: event.printerId,
      eventType: event.type,
      severity,
      title: event.message || event.type.replace(/_/g, ' ').toUpperCase(),
      description: event.message || '',
      metadata: event.data
    });
  }

  /**
   * Retrieve recent printer events.
   */
  public async getPrinterEvents(printerId: string, limit: number = 30): Promise<DbPrinterEvent[]> {
    return await eventService.getPrinterEvents(printerId, limit);
  }

  /**
   * Subscribe to live telemetry updates for a specific printer.
   * Connects both Supabase Realtime channel and local connector events.
   */
  public subscribeToPrinterTelemetry(
    printerId: string,
    callback: (telemetry: DbPrinterTelemetry) => void
  ): () => void {
    // 1. Register in local listener set
    let listeners = this.localTelemetryListeners.get(printerId);
    if (!listeners) {
      listeners = new Set();
      this.localTelemetryListeners.set(printerId, listeners);
    }
    listeners.add(callback);

    // 2. Register Supabase Realtime channel if configured
    let channel: any = null;
    if (isSupabaseConfigured && printerId) {
      try {
        const channelName = `realtime-printer-telemetry-${printerId}-${Date.now()}`;
        channel = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'printer_telemetry',
              filter: `printer_id=eq.${printerId}`
            },
            payload => {
              if (payload.new) {
                callback(payload.new as DbPrinterTelemetry);
              }
            }
          )
          .subscribe();
      } catch (err) {
        console.warn('Supabase Realtime subscription notice:', err);
      }
    }

    // Return cleanup function
    return () => {
      const currentListeners = this.localTelemetryListeners.get(printerId);
      if (currentListeners) {
        currentListeners.delete(callback);
        if (currentListeners.size === 0) {
          this.localTelemetryListeners.delete(printerId);
        }
      }

      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (err) {
          console.warn('Error removing Realtime channel:', err);
        }
      }
    };
  }

  /**
   * Subscribe to live telemetry updates across an entire workspace.
   */
  public subscribeToWorkspaceTelemetry(
    workspaceId: string,
    callback: (telemetry: DbPrinterTelemetry) => void
  ): () => void {
    if (!isSupabaseConfigured || !workspaceId) {
      return () => {};
    }

    let channel: any = null;
    try {
      const channelName = `realtime-ws-telemetry-${workspaceId}-${Date.now()}`;
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'printer_telemetry',
            filter: `workspace_id=eq.${workspaceId}`
          },
          payload => {
            if (payload.new) {
              callback(payload.new as DbPrinterTelemetry);
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.warn('Workspace realtime subscription notice:', err);
    }

    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (err) {
          console.warn('Error removing workspace Realtime channel:', err);
        }
      }
    };
  }

  /**
   * Calculate real-time fleet operations statistics from the active printer fleet.
   */
  public calculateFleetStats(printers: Printer[]): FleetStats {
    const totalPrinters = printers.length;
    if (totalPrinters === 0) {
      return {
        totalPrinters: 0,
        onlineCount: 0,
        printingCount: 0,
        idleCount: 0,
        pausedCount: 0,
        offlineCount: 0,
        errorCount: 0,
        utilizationRate: 0,
        averageHealth: 100
      };
    }

    const printingCount = printers.filter(p => p.status === 'printing').length;
    const idleCount = printers.filter(p => p.status === 'idle').length;
    const pausedCount = printers.filter(p => p.status === 'paused').length;
    const offlineCount = printers.filter(p => p.status === 'offline').length;
    const errorCount = printers.filter(p => p.status === 'error' || p.status === 'attention').length;
    const onlineCount = printers.filter(p => p.status !== 'offline').length;

    const utilizationRate = Math.round((printingCount / totalPrinters) * 100);
    const averageHealth = Math.round(
      printers.reduce((acc, p) => acc + (p.healthScore ?? 100), 0) / totalPrinters
    );

    return {
      totalPrinters,
      onlineCount,
      printingCount,
      idleCount,
      pausedCount,
      offlineCount,
      errorCount,
      utilizationRate,
      averageHealth
    };
  }

  /**
   * Calculate fleet health diagnosis and status pills.
   */
  public calculateFleetHealth(printers: Printer[]): FleetHealth {
    const total = printers.length;
    if (total === 0) {
      return {
        status: 'healthy',
        headline: 'No Active Machines Enrolled',
        score: 100,
        details: 'Fleet is ready for machine onboarding.',
        healthyCount: 0,
        attentionCount: 0,
        criticalCount: 0
      };
    }

    const criticalPrinters = printers.filter(
      p => p.status === 'error' || (p.healthScore !== undefined && p.healthScore < 60)
    );
    const attentionPrinters = printers.filter(
      p =>
        p.status === 'attention' ||
        p.status === 'paused' ||
        p.status === 'offline' ||
        (p.healthScore !== undefined && p.healthScore >= 60 && p.healthScore < 85)
    );

    const criticalCount = criticalPrinters.length;
    const attentionCount = attentionPrinters.length;
    const healthyCount = total - criticalCount - attentionCount;

    const avgScore = Math.round(
      printers.reduce((acc, p) => acc + (p.healthScore ?? 100), 0) / total
    );

    if (criticalCount > 0) {
      return {
        status: 'critical',
        headline: `${criticalCount} Critical ${criticalCount === 1 ? 'Alert' : 'Alerts'} Detected`,
        score: avgScore,
        details: `Hardware faults or thermal exceptions require immediate supervisor intervention.`,
        healthyCount,
        attentionCount,
        criticalCount
      };
    }

    if (attentionCount > 0) {
      return {
        status: 'attention',
        headline: `${attentionCount} ${attentionCount === 1 ? 'Node' : 'Nodes'} Requiring Attention`,
        score: avgScore,
        details: `Machines are paused, offline, or approaching maintenance intervals.`,
        healthyCount,
        attentionCount,
        criticalCount
      };
    }

    return {
      status: 'healthy',
      headline: 'All Fleet Nodes Operational',
      score: avgScore,
      details: '100% telemetry nominal across all connected manufacturing cells.',
      healthyCount,
      attentionCount,
      criticalCount
    };
  }
}

export const telemetryService = TelemetryService.getInstance();
