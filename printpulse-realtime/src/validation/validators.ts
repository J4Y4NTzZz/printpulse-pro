/**
 * PrintPulse Pro - Request Validation Suite
 * Robust payload sanitization and boundary checking.
 */

import {
  NormalizedPrinterTelemetry,
  PrinterCommandPayload,
  PrinterCommandType,
  PrinterConnectPayload,
  PrinterStatus
} from '../types';

export interface ValidationResult<T> {
  isValid: boolean;
  data?: T;
  errors: string[];
}

const VALID_STATUSES: PrinterStatus[] = [
  'offline',
  'idle',
  'heating',
  'printing',
  'paused',
  'cancelling',
  'complete',
  'error'
];

const VALID_COMMANDS: PrinterCommandType[] = [
  'pause',
  'resume',
  'cancel',
  'home',
  'emergencyStop',
  'preheat',
  'coolDown',
  'setTemperature',
  'setSpeed',
  'setFan',
  'customGcode',
  'reset'
];

/**
 * Validate printer ID format
 */
export function validatePrinterId(printerId: unknown): ValidationResult<string> {
  const errors: string[] = [];

  if (typeof printerId !== 'string' || !printerId.trim()) {
    return { isValid: false, errors: ['Printer ID is required and must be a non-empty string.'] };
  }

  const cleanId = printerId.trim();
  if (cleanId.length > 128) {
    errors.push('Printer ID must not exceed 128 characters.');
  }

  // Allow standard UUIDs, slug IDs, alphanumeric + dashes/underscores
  const idRegex = /^[a-zA-Z0-9_-]+$/;
  if (!idRegex.test(cleanId)) {
    errors.push('Printer ID contains invalid characters. Only alphanumeric, underscores, and hyphens are allowed.');
  }

  return {
    isValid: errors.length === 0,
    data: cleanId,
    errors
  };
}

/**
 * Validate and sanitize telemetry payload
 */
export function validateTelemetryPayload(raw: unknown): ValidationResult<NormalizedPrinterTelemetry> {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      isValid: false,
      errors: ['Telemetry payload must be a non-empty JSON object.']
    };
  }

  const payload = raw as Record<string, unknown>;

  // 1. Timestamp validation
  let timestamp = payload.timestamp;
  if (typeof timestamp !== 'string' || isNaN(Date.parse(timestamp))) {
    timestamp = new Date().toISOString();
  }

  // 2. Status validation (optional)
  let status: PrinterStatus | undefined;
  if (payload.status !== undefined && payload.status !== null) {
    if (typeof payload.status === 'string' && VALID_STATUSES.includes(payload.status as PrinterStatus)) {
      status = payload.status as PrinterStatus;
    } else {
      errors.push(`Invalid status value "${payload.status}". Must be one of: ${VALID_STATUSES.join(', ')}`);
    }
  }

  // Helper for nullable numeric ranges
  const checkNumeric = (
    field: string,
    val: unknown,
    min: number,
    max: number,
    required: boolean = false
  ): number | null => {
    if (val === null || val === undefined) {
      if (required) {
        errors.push(`Field "${field}" is required.`);
      }
      return null;
    }
    if (typeof val !== 'number' || isNaN(val)) {
      errors.push(`Field "${field}" must be a valid number or null.`);
      return null;
    }
    if (val < min || val > max) {
      errors.push(`Field "${field}" value (${val}) is out of allowed range [${min}, ${max}].`);
      return null;
    }
    return val;
  };

  const nozzleTemperature = checkNumeric('nozzleTemperature', payload.nozzleTemperature, -50, 600);
  const nozzleTargetTemperature = checkNumeric('nozzleTargetTemperature', payload.nozzleTargetTemperature, 0, 600);
  const bedTemperature = checkNumeric('bedTemperature', payload.bedTemperature, -50, 200);
  const bedTargetTemperature = checkNumeric('bedTargetTemperature', payload.bedTargetTemperature, 0, 200);
  const chamberTemperature = checkNumeric('chamberTemperature', payload.chamberTemperature, -50, 150);
  const printProgress = checkNumeric('printProgress', payload.printProgress, 0, 100);
  const currentLayer = checkNumeric('currentLayer', payload.currentLayer, 0, 100000);
  const totalLayers = checkNumeric('totalLayers', payload.totalLayers, 0, 100000);
  const printSpeed = checkNumeric('printSpeed', payload.printSpeed, 0, 2000);
  const fanSpeed = checkNumeric('fanSpeed', payload.fanSpeed, 0, 100);
  const estimatedTimeRemaining = checkNumeric('estimatedTimeRemaining', payload.estimatedTimeRemaining, 0, 10000000);
  const estimatedTotalTime = checkNumeric('estimatedTotalTime', payload.estimatedTotalTime, 0, 10000000);
  const filamentUsed = checkNumeric('filamentUsed', payload.filamentUsed, 0, 1000000);

  let powerState: 'on' | 'off' | 'standby' | null = null;
  if (payload.powerState !== undefined && payload.powerState !== null) {
    if (['on', 'off', 'standby'].includes(String(payload.powerState))) {
      powerState = payload.powerState as 'on' | 'off' | 'standby';
    } else {
      errors.push('Field "powerState" must be "on", "off", "standby", or null.');
    }
  }

  const sanitized: NormalizedPrinterTelemetry = {
    timestamp: timestamp as string,
    status,
    nozzleTemperature,
    nozzleTargetTemperature,
    bedTemperature,
    bedTargetTemperature,
    chamberTemperature,
    printProgress,
    currentLayer,
    totalLayers,
    printSpeed,
    fanSpeed,
    estimatedTimeRemaining,
    estimatedTotalTime,
    filamentUsed,
    powerState
  };

  return {
    isValid: errors.length === 0,
    data: sanitized,
    errors
  };
}

/**
 * Validate command request payload
 */
export function validateCommandPayload(raw: unknown): ValidationResult<PrinterCommandPayload> {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      isValid: false,
      errors: ['Command payload must be a non-empty JSON object.']
    };
  }

  const payload = raw as Record<string, unknown>;

  // Allow "command" or "type" to support flexible connector payloads
  const rawCommand = payload.command || payload.type;
  if (typeof rawCommand !== 'string' || !VALID_COMMANDS.includes(rawCommand as PrinterCommandType)) {
    errors.push(`Invalid or missing command. Allowed commands: ${VALID_COMMANDS.join(', ')}`);
  }

  let parameters: Record<string, unknown> | undefined;
  if (payload.parameters !== undefined) {
    if (typeof payload.parameters !== 'object' || payload.parameters === null || Array.isArray(payload.parameters)) {
      errors.push('Field "parameters" must be an object if provided.');
    } else {
      parameters = payload.parameters as Record<string, unknown>;
    }
  }

  const sanitized: PrinterCommandPayload = {
    command: rawCommand as PrinterCommandType,
    parameters,
    issuedAt: typeof payload.issuedAt === 'string' ? payload.issuedAt : new Date().toISOString()
  };

  return {
    isValid: errors.length === 0,
    data: sanitized,
    errors
  };
}

/**
 * Validate connect request payload
 */
export function validateConnectPayload(raw: unknown): ValidationResult<PrinterConnectPayload> {
  const errors: string[] = [];

  if (raw === null || raw === undefined) {
    // Connect payload can be empty for initial handshakes
    return { isValid: true, data: {}, errors: [] };
  }

  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      isValid: false,
      errors: ['Connect payload must be an object if provided.']
    };
  }

  const payload = raw as Record<string, unknown>;

  const sanitized: PrinterConnectPayload = {
    connectorType: typeof payload.connectorType === 'string' ? payload.connectorType : undefined,
    connectorVersion: typeof payload.connectorVersion === 'string' ? payload.connectorVersion : undefined,
    firmwareVersion: typeof payload.firmwareVersion === 'string' ? payload.firmwareVersion : undefined,
    deviceInfo: typeof payload.deviceInfo === 'object' && payload.deviceInfo !== null
      ? (payload.deviceInfo as PrinterConnectPayload['deviceInfo'])
      : undefined
  };

  return {
    isValid: true,
    data: sanitized,
    errors: []
  };
}
