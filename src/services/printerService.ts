import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DbPrinter, Printer, PrinterStatus } from '../types';

export const printerService = {
  /**
   * Fetch all printers belonging to a given workspace from Supabase.
   */
  async getPrinters(workspaceId: string): Promise<DbPrinter[]> {
    if (!isSupabaseConfigured || !workspaceId) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('printers')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading printers from Supabase:', error);
        throw error;
      }

      return data || [];
    } catch (err) {
      console.warn('printerService.getPrinters failed:', err);
      throw new Error('Unable to load your printer fleet.');
    }
  },

  /**
   * Fetch a single printer by its ID from Supabase.
   */
  async getPrinter(printerId: string): Promise<DbPrinter | null> {
    if (!isSupabaseConfigured || !printerId) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('printers')
        .select('*')
        .eq('id', printerId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching printer by ID:', error);
        return null;
      }

      return data;
    } catch (err) {
      console.warn('printerService.getPrinter failed:', err);
      return null;
    }
  },

  /**
   * Create a new printer record in public.printers.
   */
  async createPrinter(workspaceId: string, printerData: Partial<DbPrinter>): Promise<DbPrinter | null> {
    if (!isSupabaseConfigured || !workspaceId) {
      throw new Error('Supabase or workspace ID is missing');
    }

    try {
      const newRecord = {
        workspace_id: workspaceId,
        name: printerData.name || 'New Printer',
        manufacturer: printerData.manufacturer || 'Bambu Lab',
        model: printerData.model || 'X1-Carbon',
        serial_number: printerData.serial_number || '',
        ip_address: printerData.ip_address || '',
        firmware_version: printerData.firmware_version || 'v1.0.0',
        status: printerData.status || 'offline',
        connection_status: printerData.connection_status || 'disconnected',
        capabilities: printerData.capabilities || {}
      };

      const { data, error } = await supabase
        .from('printers')
        .insert([newRecord])
        .select()
        .single();

      if (error) {
        console.error('Error inserting printer into Supabase:', error);
        throw error;
      }

      return data;
    } catch (err: any) {
      console.error('Failed to create printer:', err);
      throw new Error(err.message || 'Unable to add this printer. Please try again.');
    }
  },

  /**
   * Update an existing printer record.
   */
  async updatePrinter(printerId: string, updates: Partial<DbPrinter>): Promise<DbPrinter | null> {
    if (!isSupabaseConfigured || !printerId) {
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('printers')
        .update(updates)
        .eq('id', printerId)
        .select()
        .single();

      if (error) {
        console.error('Error updating printer:', error);
        throw error;
      }

      return data;
    } catch (err) {
      console.error('Failed to update printer:', err);
      return null;
    }
  },

  /**
   * Transforms a Supabase DbPrinter record into a full UI-ready Printer model.
   */
  mapDbPrinterToUiPrinter(db: DbPrinter): Printer {
    const shortId = db.id.length > 8 ? db.id.substring(0, 4).toUpperCase() : db.id.toUpperCase();
    const brandPrefix = (db.manufacturer || 'PRN').substring(0, 3).toUpperCase();
    const code = `${brandPrefix}-NODE-${shortId}`;
    const status: PrinterStatus = (db.status as PrinterStatus) || 'offline';
    const isConnected = db.connection_status === 'connected';

    return {
      id: db.id,
      code,
      name: db.name,
      model: db.model || 'Production 3D System',
      manufacturer: (db.manufacturer as any) || 'Bambu Lab',
      ipAddress: db.ip_address || '—',
      macAddress: '3C:06:30:E8:44:FF',
      serialNumber: db.serial_number || 'SN-PENDING',
      firmwareVersion: db.firmware_version || 'v1.0.0',
      status: status,
      statusMessage: isConnected
        ? 'Connected and synchronized.'
        : 'Not Connected — Physical integration pending.',
      healthScore: isConnected ? 98 : 100,
      totalPrintHours: 0,
      location: 'Primary Production Bay',
      buildVolume: '256 x 256 x 256 mm',
      nozzleSize: '0.4mm Hardened Steel',
      progressPercent: 0,
      layerCurrent: 0,
      layerTotal: 0,
      etaMinutesRemaining: 0,
      temperatures: {
        nozzle: 22,
        targetNozzle: 0,
        bed: 21,
        targetBed: 0,
        chamber: 22,
        targetChamber: 0
      },
      telemetry: {
        printSpeed: 0,
        fanSpeed: 0,
        humidityPercent: 18,
        flowRateMultiplier: 1.0,
        powerWatt: 0
      },
      materialLoaded: {
        id: 'mat-pending',
        name: 'No Spool Loaded',
        type: 'PLA',
        color: 'Onyx Black',
        colorHex: '#1E232A',
        spoolWeightRemainingGrams: 0
      },
      cameraFeed: {
        id: `cam-${db.id}`,
        label: `CAM — ${db.name}`,
        fps: 30,
        resolution: '1080p @ 30fps',
        isNightVision: false,
        isLedOn: false,
        isSpaghettiDetected: false
      },
      lastMaintenanceDate: new Date().toISOString().split('T')[0],
      hoursUntilMaintenance: 150
    };
  }
};
