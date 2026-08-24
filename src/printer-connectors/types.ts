/**
 * PrintPulse Pro - Printer Adapter Interface Types
 * Canonical, normalized types for multi-vendor 3D printer hardware connectors.
 * Standardizes Moonraker/Klipper, Bambu Lab MQTT, OctoPrint REST, PrusaLink, and Software Simulation.
 */

// Normalized connection states between PrintPulse host and the printer/controller
export type PrinterConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
export type ConnectionStatus = PrinterConnectionStatus;

// Normalized operational states of the physical or virtual printer
export type PrinterStatus =
  | 'offline'
  | 'idle'
  | 'heating'
  | 'printing'
  | 'paused'
  | 'cancelling'
  | 'complete'
  | 'error';

// Normalized live sensor telemetry snapshot
export interface PrinterTelemetry {
  timestamp: string; // ISO 8601 string
  nozzleTemperature: number | null;
  nozzleTargetTemperature: number | null;
  bedTemperature: number | null;
  bedTargetTemperature: number | null;
  chamberTemperature: number | null;
  printProgress: number | null; // 0 to 100 percentage
  currentLayer: number | null;
  totalLayers: number | null;
  printSpeed: number | null; // Current speed multiplier percentage or mm/s
  fanSpeed: number | null; // 0 to 100 percentage
  estimatedTimeRemaining: number | null; // in seconds
  estimatedTotalTime: number | null; // in seconds
  filamentUsed: number | null; // in grams or mm
  powerState: 'on' | 'off' | 'standby' | null;
}

// Normalized print job metadata
export interface PrinterJob {
  id: string;
  name: string;
  fileName: string;
  estimatedDuration: number; // in seconds
  layerCount: number;
  material: string;
  startTime?: string;
  fileSize?: number;
}

// Standard normalized printer command types
export type PrinterCommandType =
  | 'startPrint'
  | 'pause'
  | 'resume'
  | 'cancel'
  | 'home'
  | 'emergencyStop'
  | 'preheat'
  | 'coolDown'
  | 'setTemperature'
  | 'setSpeed'
  | 'setFan'
  | 'customGcode'
  | 'reset';

export interface PrinterCommand {
  type: PrinterCommandType;
  parameters?: Record<string, unknown>;
}

// Normalized command execution outcome
export interface PrinterCommandResult {
  success: boolean;
  command?: PrinterCommandType;
  message: string;
  timestamp: string;
  data?: unknown;
  error?: string;
}

// Full telemetry broadcast payload
export interface PrinterTelemetryUpdate {
  timestamp: string;
  printerId: string;
  connectionStatus: PrinterConnectionStatus;
  status: PrinterStatus;
  telemetry: PrinterTelemetry;
  currentJob: PrinterJob | null;
}

export type TelemetrySubscriptionCallback = (update: PrinterTelemetryUpdate) => void;

// Normalized event model
export type PrinterEventType =
  | 'connected'
  | 'disconnected'
  | 'error'
  | 'telemetry'
  | 'jobStarted'
  | 'jobCompleted'
  | 'jobFailed'
  | 'jobPaused'
  | 'jobResumed';

export interface PrinterEvent {
  type: PrinterEventType;
  printerId: string;
  timestamp: string;
  data?: unknown;
}

export type PrinterEventCallback = (event: PrinterEvent) => void;

// Identity contract for printer hardware resolution in factory
export interface PrinterDeviceIdentity {
  id: string;
  name?: string;
  manufacturer?: string;
  model?: string;
  ipAddress?: string;
  serialNumber?: string;
  firmwareVersion?: string;
  connectorType?: string;
}

/**
 * Common Connector Interface
 * All hardware and software adapters (Simulated, Moonraker, Bambu, OctoPrint, Prusa)
 * implement this contract.
 */
export interface PrinterConnector {
  readonly printerId: string;
  readonly connectorType: string;

  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getConnectionStatus(): PrinterConnectionStatus;
  getStatus(): PrinterStatus;
  getTelemetry(): PrinterTelemetry;
  getCurrentJob(): PrinterJob | null;
  sendCommand(command: PrinterCommand): Promise<PrinterCommandResult>;
  subscribeToTelemetry(callback: TelemetrySubscriptionCallback): () => void;
  subscribeToEvents?(callback: PrinterEventCallback): () => void;
  dispose(): void;
}
