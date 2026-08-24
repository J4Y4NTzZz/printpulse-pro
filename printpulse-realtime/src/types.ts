/**
 * PrintPulse Pro - Realtime Cloudflare Worker Type Definitions
 * Unified types for HTTP endpoints, WebSocket sessions, and Durable Objects.
 */

// Ambient Cloudflare Worker & Durable Object types for standalone verification
declare global {
  class WebSocketPair {
    0: WebSocket;
    1: WebSocket;
  }
}

export interface DurableObjectId {
  toString(): string;
}

export interface DurableObjectStub {
  id: DurableObjectId;
  name?: string;
  fetch(request: Request | string, init?: RequestInit): Promise<Response>;
}

export interface DurableObjectNamespace {
  idFromName(name: string): DurableObjectId;
  idFromString(id: string): DurableObjectId;
  newUniqueId(): DurableObjectId;
  get(id: DurableObjectId): DurableObjectStub;
}

export interface DurableObjectStorage {
  get<T = unknown>(key: string): Promise<T | undefined>;
  put<T = unknown>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean>;
  deleteAll(): Promise<void>;
  list<T = unknown>(options?: { prefix?: string; limit?: number }): Promise<Map<string, T>>;
}

export interface DurableObjectState {
  id: DurableObjectId;
  storage: DurableObjectStorage;
  blockConcurrencyWhile<T>(callback: () => Promise<T>): Promise<T>;
  waitUntil(promise: Promise<unknown>): void;
}

export interface DurableObject {
  fetch(request: Request): Promise<Response>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  // Durable Object Namespace
  PRINTER_SESSION: DurableObjectNamespace;

  // Environment variables
  ENVIRONMENT?: string;
  SERVICE_NAME?: string;
  API_VERSION?: string;

  // Cloud secrets (injected via Cloudflare secrets)
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  CONNECTOR_AUTH_SECRET?: string;
}

// Normalized connection states between PrintPulse host and the printer/controller
export type PrinterConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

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

// Canonical telemetry schema matching frontend and simulator contracts
export interface NormalizedPrinterTelemetry {
  timestamp: string; // ISO 8601 string
  status?: PrinterStatus;
  nozzleTemperature: number | null;
  nozzleTargetTemperature?: number | null;
  bedTemperature: number | null;
  bedTargetTemperature?: number | null;
  chamberTemperature: number | null;
  printProgress: number | null; // 0 to 100 percentage
  currentLayer: number | null;
  totalLayers: number | null;
  printSpeed: number | null; // percentage or mm/s
  fanSpeed: number | null; // 0 to 100 percentage
  estimatedTimeRemaining: number | null; // in seconds
  estimatedTotalTime?: number | null; // in seconds
  filamentUsed?: number | null; // in grams
  powerState?: 'on' | 'off' | 'standby' | null;
}

// Connect request payload from local connector or simulator
export interface PrinterConnectPayload {
  connectorType?: 'simulated' | 'moonraker' | 'bambu' | 'octoprint' | 'prusalink' | string;
  connectorVersion?: string;
  firmwareVersion?: string;
  deviceInfo?: {
    model?: string;
    manufacturer?: string;
    serialNumber?: string;
    hostname?: string;
  };
}

// Supported remote commands
export type PrinterCommandType =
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

export interface PrinterCommandPayload {
  command: PrinterCommandType;
  parameters?: Record<string, unknown>;
  issuedAt?: string;
}

// Standard API response envelopes
export interface ApiResponse<T = unknown> {
  success: boolean;
  service: string;
  timestamp: string;
  data?: T;
  error?: string;
  details?: unknown;
}

// WebSocket message wire protocol
export type WsMessageType =
  | 'auth'
  | 'auth_ack'
  | 'telemetry'
  | 'telemetry_ack'
  | 'command'
  | 'command_ack'
  | 'event'
  | 'ping'
  | 'pong';

export interface WsMessage<T = unknown> {
  type: WsMessageType;
  printerId?: string;
  timestamp: string;
  payload: T;
}
