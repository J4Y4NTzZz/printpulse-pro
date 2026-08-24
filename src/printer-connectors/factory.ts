/**
 * PrintPulse Pro - Printer Connector Factory
 * Instantiates the appropriate hardware or simulation connector for a given printer identity.
 * Prepares the architecture for real protocols (Moonraker/Klipper, Bambu MQTT, OctoPrint REST, PrusaLink)
 * without requiring UI changes.
 */

import { PrinterConnector, PrinterDeviceIdentity } from './types';
import { SimulatedPrinterConnector, SimulatorOptions } from './simulator/SimulatedPrinterConnector';

export type ConnectorFactoryFunction = (
  identity: PrinterDeviceIdentity,
  options?: unknown
) => PrinterConnector;

// Registry for future real vendor connector adapters
const connectorRegistry: Map<string, ConnectorFactoryFunction> = new Map();

/**
 * Register a custom vendor connector adapter (e.g. 'moonraker', 'bambu', 'octoprint', 'prusalink')
 */
export function registerConnectorFactory(
  type: string,
  factory: ConnectorFactoryFunction
): void {
  connectorRegistry.set(type.toLowerCase().trim(), factory);
}

/**
 * Resolve and instantiate the appropriate PrinterConnector for a printer
 * If no real connector is supported or configured for this device, defaults to SimulatedPrinterConnector.
 */
export function createPrinterConnector(
  printer: PrinterDeviceIdentity | string,
  options?: unknown
): PrinterConnector {
  const identity: PrinterDeviceIdentity = typeof printer === 'string'
    ? { id: printer }
    : printer;

  // Determine requested connector type
  let requestedType = identity.connectorType?.toLowerCase().trim();

  // If connectorType wasn't explicitly provided, attempt heuristic based on manufacturer/model
  if (!requestedType && identity.manufacturer) {
    const mfg = identity.manufacturer.toLowerCase();
    if (mfg.includes('bambu')) requestedType = 'bambu';
    else if (mfg.includes('voron') || mfg.includes('klipper') || mfg.includes('ratrig')) requestedType = 'moonraker';
    else if (mfg.includes('prusa')) requestedType = 'prusalink';
    else if (mfg.includes('creality') || mfg.includes('ender')) requestedType = 'octoprint';
  }

  // Check if a registered factory exists for the target protocol
  if (requestedType && connectorRegistry.has(requestedType)) {
    const factory = connectorRegistry.get(requestedType)!;
    return factory(identity, options);
  }

  // Default fallback: Realistic Simulated Hardware Node
  return new SimulatedPrinterConnector(identity.id, options as SimulatorOptions);
}
