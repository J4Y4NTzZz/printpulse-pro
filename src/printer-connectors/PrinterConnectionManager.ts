/**
 * PrintPulse Pro - Printer Connection Manager
 * Hardware-agnostic connection broker and telemetry router for the printer fleet.
 * Decouples the UI layer from vendor protocols (Moonraker/Klipper, Bambu Lab, OctoPrint, Prusa, Simulator).
 */

import {
  PrinterConnector,
  PrinterConnectionStatus,
  PrinterStatus,
  PrinterTelemetry,
  PrinterJob,
  PrinterCommand,
  PrinterCommandResult,
  PrinterDeviceIdentity,
  TelemetrySubscriptionCallback,
  PrinterEventCallback,
  PrinterTelemetryUpdate
} from './types';
import { createPrinterConnector, registerConnectorFactory, ConnectorFactoryFunction } from './factory';
import { SimulatedPrinterConnector, DEFAULT_BENCHY_JOB } from './simulator/SimulatedPrinterConnector';
import { telemetryService } from '../services/telemetryService';

export class PrinterConnectionManager {
  private static instance: PrinterConnectionManager | null = null;
  private connectors: Map<string, PrinterConnector> = new Map();
  private connectionInFlight: Map<string, Promise<void>> = new Map();

  private constructor() {}

  public static getInstance(): PrinterConnectionManager {
    if (!PrinterConnectionManager.instance) {
      PrinterConnectionManager.instance = new PrinterConnectionManager();
    }
    return PrinterConnectionManager.instance;
  }

  /**
   * Register a custom vendor connector factory (e.g. 'moonraker', 'bambu', 'octoprint', 'prusalink')
   */
  public registerConnectorFactory(type: string, factory: ConnectorFactoryFunction): void {
    registerConnectorFactory(type, factory);
  }

  /**
   * Resolve an existing connector or instantiate a new one via the connector factory
   * Protects against duplicate instances for the same physical or virtual printer.
   */
  public getOrCreateConnector(
    printer: PrinterDeviceIdentity | string,
    options?: unknown
  ): PrinterConnector {
    const id = typeof printer === 'string' ? printer : printer.id;

    const existing = this.connectors.get(id);
    if (existing) {
      return existing;
    }

    const newConnector = createPrinterConnector(printer, options);
    this.connectors.set(id, newConnector);

    // Automatically route live connector telemetry into telemetryService (with 5s DB persistence throttle)
    newConnector.subscribeToTelemetry(update => {
      telemetryService.recordTelemetry(update).catch(err => {
        console.warn(`Telemetry routing error for ${update.printerId}:`, err);
      });
    });

    // Automatically route connector lifecycle events into telemetryService
    if (newConnector.subscribeToEvents) {
      newConnector.subscribeToEvents(event => {
        telemetryService.recordPrinterEvent({
          printerId: event.printerId,
          type: event.type,
          data: event.data as Record<string, any>
        }).catch(err => {
          console.warn(`Event routing error for ${event.printerId}:`, err);
        });
      });
    }

    return newConnector;
  }

  /**
   * Retrieve active connector for a printer if already created
   */
  public getConnector(printerId: string): PrinterConnector | undefined {
    return this.connectors.get(printerId);
  }

  /**
   * Connect to a specific printer with duplicate in-flight connection deduplication
   */
  public async connectPrinter(
    printer: PrinterDeviceIdentity | string,
    options?: unknown
  ): Promise<void> {
    const id = typeof printer === 'string' ? printer : printer.id;
    const connector = this.getOrCreateConnector(printer, options);

    // If already connected, no-op
    if (connector.getConnectionStatus() === 'connected') {
      return;
    }

    // If a connection handshake is already in flight, await the existing promise
    const existingFlight = this.connectionInFlight.get(id);
    if (existingFlight) {
      return await existingFlight;
    }

    const connectPromise = (async () => {
      try {
        await connector.connect();
      } finally {
        this.connectionInFlight.delete(id);
      }
    })();

    this.connectionInFlight.set(id, connectPromise);
    await connectPromise;
  }

  /**
   * Disconnect from a specific printer
   */
  public async disconnectPrinter(printerId: string): Promise<void> {
    const connector = this.connectors.get(printerId);
    if (connector) {
      await connector.disconnect();
    }
  }

  /**
   * Retrieve current connection status
   */
  public getConnectionStatus(printerId: string): PrinterConnectionStatus {
    const connector = this.connectors.get(printerId);
    return connector ? connector.getConnectionStatus() : 'disconnected';
  }

  /**
   * Check if a printer is actively connected
   */
  public isPrinterConnected(printerId: string): boolean {
    return this.getConnectionStatus(printerId) === 'connected';
  }

  /**
   * Retrieve current operational status
   */
  public getStatus(printerId: string): PrinterStatus {
    const connector = this.connectors.get(printerId);
    return connector ? connector.getStatus() : 'offline';
  }

  public getPrinterStatus(printerId: string): PrinterStatus {
    return this.getStatus(printerId);
  }

  /**
   * Retrieve current telemetry snapshot
   */
  public getTelemetry(printerId: string): PrinterTelemetry | null {
    const connector = this.connectors.get(printerId);
    return connector ? connector.getTelemetry() : null;
  }

  /**
   * Retrieve active job metadata
   */
  public getCurrentJob(printerId: string): PrinterJob | null {
    const connector = this.connectors.get(printerId);
    return connector ? connector.getCurrentJob() : null;
  }

  /**
   * Retrieve connector type (e.g. 'simulated', 'moonraker', 'bambu')
   */
  public getConnectorType(printerId: string): string {
    const connector = this.connectors.get(printerId);
    return connector ? connector.connectorType : 'unknown';
  }

  /**
   * Send a normalized command to the printer
   */
  public async sendCommand(
    printer: PrinterDeviceIdentity | string,
    command: PrinterCommand
  ): Promise<PrinterCommandResult> {
    const id = typeof printer === 'string' ? printer : printer.id;
    const connector = this.getOrCreateConnector(printer);
    return await connector.sendCommand(command);
  }

  /**
   * Subscribe to live 1-second telemetry broadcasts for a specific printer
   * Returns a cleanup unsubscribe function.
   */
  public subscribeToTelemetry(
    printer: PrinterDeviceIdentity | string,
    callback: TelemetrySubscriptionCallback
  ): () => void {
    const connector = this.getOrCreateConnector(printer);
    return connector.subscribeToTelemetry(callback);
  }

  /**
   * Subscribe to printer lifecycle events
   * Returns a cleanup unsubscribe function.
   */
  public subscribeToEvents(
    printer: PrinterDeviceIdentity | string,
    callback: PrinterEventCallback
  ): () => void {
    const connector = this.getOrCreateConnector(printer);
    if (connector.subscribeToEvents) {
      return connector.subscribeToEvents(callback);
    }
    return () => {};
  }

  /**
   * High-level helper: Start simulation / benchmark job
   */
  public async startSimulation(
    printer: PrinterDeviceIdentity | string,
    job?: PrinterJob
  ): Promise<PrinterCommandResult> {
    return await this.sendCommand(printer, {
      type: 'startPrint',
      parameters: { job: job || DEFAULT_BENCHY_JOB }
    });
  }

  /**
   * High-level helper: Stop simulation / cancel print
   */
  public async stopSimulation(
    printer: PrinterDeviceIdentity | string
  ): Promise<PrinterCommandResult> {
    return await this.sendCommand(printer, {
      type: 'cancel'
    });
  }

  /**
   * High-level helper: Set simulation progression speed multiplier
   */
  public setSimulationSpeed(printerId: string, speed: number): void {
    const connector = this.connectors.get(printerId);
    if (connector instanceof SimulatedPrinterConnector) {
      connector.setSimulationSpeed(speed);
    }
  }

  /**
   * High-level helper: Get simulation progression speed multiplier
   */
  public getSimulationSpeed(printerId: string): number {
    const connector = this.connectors.get(printerId);
    if (connector instanceof SimulatedPrinterConnector) {
      return connector.getSimulationSpeed();
    }
    return 1;
  }

  /**
   * Clean up and dispose a specific connector
   */
  public dispose(printerId: string): void {
    const connector = this.connectors.get(printerId);
    if (connector) {
      connector.dispose();
      this.connectors.delete(printerId);
    }
    this.connectionInFlight.delete(printerId);
  }

  /**
   * Disconnect a list of printers (e.g. belonging to a switched workspace)
   */
  public async disconnectWorkspacePrinters(printerIds: string[]): Promise<void> {
    const promises = printerIds.map(id => this.disconnectPrinter(id));
    await Promise.allSettled(promises);
  }

  /**
   * Dispose and clean up all active connectors (e.g. on user sign-out or workspace switch)
   */
  public disposeAll(): void {
    this.connectors.forEach(connector => {
      try {
        connector.dispose();
      } catch (err) {
        console.error(`Error disposing connector ${connector.printerId}:`, err);
      }
    });
    this.connectors.clear();
    this.connectionInFlight.clear();
  }

  /**
   * Gracefully disconnect all printers
   */
  public async disconnectAll(): Promise<void> {
    const promises = Array.from(this.connectors.values()).map(c => c.disconnect());
    await Promise.allSettled(promises);
  }
}

// Export singleton instance
export const printerConnectionManager = PrinterConnectionManager.getInstance();
