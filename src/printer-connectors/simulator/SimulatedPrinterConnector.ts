/**
 * SimulatedPrinterConnector
 * Realistic software simulation of a 3D printer hardware controller.
 * Emulates heating dynamics, G-code execution, layer progression,
 * sensor noise/fluctuation, bidirectional command dispatch, and lifecycle events.
 */

import {
  PrinterConnector,
  PrinterConnectionStatus,
  PrinterStatus,
  PrinterTelemetry,
  PrinterJob,
  PrinterCommand,
  PrinterCommandType,
  PrinterCommandResult,
  PrinterTelemetryUpdate,
  TelemetrySubscriptionCallback,
  PrinterEvent,
  PrinterEventType,
  PrinterEventCallback
} from '../types';

export interface SimulatorOptions {
  simulationSpeed?: number; // Multiplier for print progression (e.g. 10 = 10x real-time)
  ambientNozzleTemp?: number;
  ambientBedTemp?: number;
  ambientChamberTemp?: number;
  autoConnect?: boolean;
}

export const DEFAULT_BENCHY_JOB: PrinterJob = {
  id: 'job-sim-benchy',
  name: 'Calibration Benchy',
  fileName: 'calibration_benchy.gcode',
  estimatedDuration: 480, // 8 minutes (in nominal seconds)
  layerCount: 120,
  material: 'PLA',
  fileSize: 4820100
};

export class SimulatedPrinterConnector implements PrinterConnector {
  public readonly printerId: string;
  public readonly connectorType: string = 'simulated';

  private connectionStatus: PrinterConnectionStatus = 'connected';
  private status: PrinterStatus = 'idle';

  // Sensor Temperatures (°C)
  private nozzleTemp: number = 24.0;
  private nozzleTarget: number = 0;
  private bedTemp: number = 23.0;
  private bedTarget: number = 0;
  private chamberTemp: number = 22.0;

  // Ambient baselines
  private ambientNozzle: number = 24.0;
  private ambientBed: number = 23.0;
  private ambientChamber: number = 22.0;

  // Print execution state
  private currentJob: PrinterJob | null = null;
  private elapsedSeconds: number = 0;
  private totalSeconds: number = 480;
  private currentLayer: number = 0;
  private totalLayers: number = 0;
  private printSpeed: number = 100;
  private fanSpeed: number = 0;
  private filamentUsedGrams: number = 0;
  private powerState: 'on' | 'off' | 'standby' = 'on';

  // Homing simulation
  private isHoming: boolean = false;
  private homingTimeoutId: number | null = null;
  private cancellingCountdown: number = 0;

  // Simulation parameters
  private simulationSpeed: number = 10; // Default 10x real-time for dev
  private tickInterval: number | null = null;
  private tickCounter: number = 0;

  // Subscriber callbacks
  private telemetrySubscribers: Set<TelemetrySubscriptionCallback> = new Set();
  private eventSubscribers: Set<PrinterEventCallback> = new Set();

  constructor(printerId: string, options?: SimulatorOptions) {
    this.printerId = printerId;
    if (options?.simulationSpeed !== undefined) {
      this.simulationSpeed = Math.max(1, Math.min(60, options.simulationSpeed));
    }
    if (options?.ambientNozzleTemp !== undefined) {
      this.ambientNozzle = options.ambientNozzleTemp;
      this.nozzleTemp = options.ambientNozzleTemp;
    }
    if (options?.ambientBedTemp !== undefined) {
      this.ambientBed = options.ambientBedTemp;
      this.bedTemp = options.ambientBedTemp;
    }
    if (options?.ambientChamberTemp !== undefined) {
      this.ambientChamber = options.ambientChamberTemp;
      this.chamberTemp = options.ambientChamberTemp;
    }

    if (options?.autoConnect !== false) {
      this.startTickLoop();
    }
  }

  /**
   * Connect to the simulated printer controller
   */
  public async connect(): Promise<void> {
    if (this.connectionStatus === 'connected') return;

    this.connectionStatus = 'connecting';
    this.emitEvent('connected', { state: 'connecting' });
    this.notifySubscribers();

    // Small realistic async connection handshake
    await new Promise(resolve => setTimeout(resolve, 300));
    this.connectionStatus = 'connected';
    if (this.status === 'offline') {
      this.status = 'idle';
    }
    this.startTickLoop();
    this.emitEvent('connected', { state: 'connected' });
    this.notifySubscribers();
  }

  /**
   * Disconnect from the simulated controller
   */
  public async disconnect(): Promise<void> {
    if (this.connectionStatus === 'disconnected') return;

    this.connectionStatus = 'disconnected';
    this.stopTickLoop();
    this.emitEvent('disconnected');
    this.notifySubscribers();
  }

  public getConnectionStatus(): PrinterConnectionStatus {
    return this.connectionStatus;
  }

  public getStatus(): PrinterStatus {
    return this.status;
  }

  public getCurrentJob(): PrinterJob | null {
    return this.currentJob;
  }

  public setSimulationSpeed(speed: number): void {
    this.simulationSpeed = Math.max(1, Math.min(60, speed));
  }

  public getSimulationSpeed(): number {
    return this.simulationSpeed;
  }

  /**
   * Compile current telemetry snapshot
   */
  public getTelemetry(): PrinterTelemetry {
    let progress: number | null = null;
    let timeRemaining: number | null = null;

    if (this.currentJob && (this.status === 'printing' || this.status === 'paused' || this.status === 'heating')) {
      progress = Math.min(100, Math.max(0, Math.round((this.elapsedSeconds / this.totalSeconds) * 1000) / 10));
      const remainingSecs = Math.max(0, this.totalSeconds - this.elapsedSeconds);
      // Scaled by simulation speed so real remaining clock matches perceived simulation
      timeRemaining = Math.round(remainingSecs / this.simulationSpeed);
    } else if (this.status === 'complete') {
      progress = 100;
      timeRemaining = 0;
    }

    return {
      timestamp: new Date().toISOString(),
      nozzleTemperature: Math.round(this.nozzleTemp * 10) / 10,
      nozzleTargetTemperature: this.nozzleTarget > 0 ? this.nozzleTarget : null,
      bedTemperature: Math.round(this.bedTemp * 10) / 10,
      bedTargetTemperature: this.bedTarget > 0 ? this.bedTarget : null,
      chamberTemperature: Math.round(this.chamberTemp * 10) / 10,
      printProgress: progress,
      currentLayer: this.currentJob ? this.currentLayer : null,
      totalLayers: this.currentJob ? this.totalLayers : null,
      printSpeed: this.status === 'printing' ? Math.round(this.printSpeed) : 0,
      fanSpeed: Math.round(this.fanSpeed),
      estimatedTimeRemaining: timeRemaining,
      estimatedTotalTime: this.currentJob ? Math.round(this.totalSeconds / this.simulationSpeed) : null,
      filamentUsed: Math.round(this.filamentUsedGrams * 10) / 10,
      powerState: this.powerState
    };
  }

  /**
   * Execute normalized command
   */
  public async sendCommand(command: PrinterCommand): Promise<PrinterCommandResult> {
    const timestamp = new Date().toISOString();

    if (this.connectionStatus !== 'connected') {
      return {
        success: false,
        command: command.type,
        message: 'Cannot execute command: Printer is disconnected.',
        error: 'DISCONNECTED',
        timestamp
      };
    }

    switch (command.type) {
      case 'startPrint': {
        const job = (command.parameters?.job as PrinterJob) || DEFAULT_BENCHY_JOB;
        this.currentJob = {
          ...job,
          startTime: new Date().toISOString()
        };
        this.totalSeconds = job.estimatedDuration || 480;
        this.totalLayers = job.layerCount || 120;
        this.currentLayer = 0;
        this.elapsedSeconds = 0;
        this.filamentUsedGrams = 0;
        this.status = 'heating';
        this.nozzleTarget = 210;
        this.bedTarget = 60;
        this.fanSpeed = 0;
        this.emitEvent('jobStarted', { job: this.currentJob });
        this.notifySubscribers();
        return {
          success: true,
          command: 'startPrint',
          message: `Started print job: ${job.name}. Thermal preheating sequence engaged.`,
          data: { job: this.currentJob },
          timestamp
        };
      }

      case 'pause': {
        if (this.status === 'printing') {
          this.status = 'paused';
          this.emitEvent('jobPaused', { job: this.currentJob });
          this.notifySubscribers();
          return {
            success: true,
            command: 'pause',
            message: 'Print job paused successfully.',
            timestamp
          };
        }
        return {
          success: false,
          command: 'pause',
          message: `Cannot pause printer while in "${this.status}" state.`,
          error: 'INVALID_STATE',
          timestamp
        };
      }

      case 'resume': {
        if (this.status === 'paused') {
          this.status = 'printing';
          this.emitEvent('jobResumed', { job: this.currentJob });
          this.notifySubscribers();
          return {
            success: true,
            command: 'resume',
            message: 'Print job resumed.',
            timestamp
          };
        }
        return {
          success: false,
          command: 'resume',
          message: `Cannot resume printer while in "${this.status}" state.`,
          error: 'INVALID_STATE',
          timestamp
        };
      }

      case 'cancel': {
        if (this.status === 'printing' || this.status === 'paused' || this.status === 'heating') {
          this.status = 'cancelling';
          this.cancellingCountdown = 2; // 2 seconds cancelling sequence
          this.nozzleTarget = 0;
          this.bedTarget = 0;
          this.emitEvent('jobFailed', { reason: 'User cancelled' });
          this.notifySubscribers();
          return {
            success: true,
            command: 'cancel',
            message: 'Print cancellation sequence started.',
            timestamp
          };
        }
        return {
          success: false,
          command: 'cancel',
          message: 'No active job to cancel.',
          error: 'NO_ACTIVE_JOB',
          timestamp
        };
      }

      case 'home': {
        this.isHoming = true;
        const prevStatus = this.status;
        this.notifySubscribers();
        if (this.homingTimeoutId !== null) {
          window.clearTimeout(this.homingTimeoutId);
        }
        this.homingTimeoutId = window.setTimeout(() => {
          this.isHoming = false;
          this.homingTimeoutId = null;
          if (this.status !== 'error') {
            this.status = prevStatus === 'printing' ? 'printing' : 'idle';
          }
          this.notifySubscribers();
        }, 1500);
        return {
          success: true,
          command: 'home',
          message: 'G28 Homing routine executing on all axes (X, Y, Z).',
          timestamp
        };
      }

      case 'emergencyStop': {
        this.status = 'error';
        this.nozzleTarget = 0;
        this.bedTarget = 0;
        this.fanSpeed = 0;
        this.emitEvent('error', { code: 'M112_EMERGENCY_STOP' });
        this.notifySubscribers();
        return {
          success: true,
          command: 'emergencyStop',
          message: 'EMERGENCY STOP (M112) ACTIVATED: Steppers de-energized and thermal targets cleared.',
          timestamp
        };
      }

      case 'preheat': {
        const nozzle = (command.parameters?.nozzle as number) || 215;
        const bed = (command.parameters?.bed as number) || 60;
        this.nozzleTarget = nozzle;
        this.bedTarget = bed;
        if (this.status === 'idle') {
          this.status = 'heating';
        }
        this.notifySubscribers();
        return {
          success: true,
          command: 'preheat',
          message: `Preheating heaters to Nozzle ${nozzle}°C, Bed ${bed}°C.`,
          data: { nozzleTarget: nozzle, bedTarget: bed },
          timestamp
        };
      }

      case 'coolDown': {
        this.nozzleTarget = 0;
        this.bedTarget = 0;
        if (this.status === 'heating') {
          this.status = 'idle';
        }
        this.notifySubscribers();
        return {
          success: true,
          command: 'coolDown',
          message: 'Heater targets set to 0°C. Cooling down.',
          timestamp
        };
      }

      case 'setTemperature': {
        if (command.parameters?.nozzle !== undefined) {
          this.nozzleTarget = Math.max(0, Math.min(320, Number(command.parameters.nozzle)));
        }
        if (command.parameters?.bed !== undefined) {
          this.bedTarget = Math.max(0, Math.min(120, Number(command.parameters.bed)));
        }
        this.notifySubscribers();
        return {
          success: true,
          command: 'setTemperature',
          message: 'Thermal targets updated.',
          data: { nozzleTarget: this.nozzleTarget, bedTarget: this.bedTarget },
          timestamp
        };
      }

      case 'setSpeed': {
        const speed = Number(command.parameters?.speed ?? 100);
        this.printSpeed = Math.max(10, Math.min(300, speed));
        this.notifySubscribers();
        return {
          success: true,
          command: 'setSpeed',
          message: `Speed multiplier set to ${this.printSpeed}%.`,
          data: { speed: this.printSpeed },
          timestamp
        };
      }

      case 'setFan': {
        const fan = Number(command.parameters?.fan ?? 100);
        this.fanSpeed = Math.max(0, Math.min(100, fan));
        this.notifySubscribers();
        return {
          success: true,
          command: 'setFan',
          message: `Part cooling fan set to ${this.fanSpeed}%.`,
          data: { fan: this.fanSpeed },
          timestamp
        };
      }

      case 'reset': {
        this.status = 'idle';
        this.nozzleTarget = 0;
        this.bedTarget = 0;
        this.fanSpeed = 0;
        this.currentJob = null;
        this.elapsedSeconds = 0;
        this.currentLayer = 0;
        this.filamentUsedGrams = 0;
        this.notifySubscribers();
        return {
          success: true,
          command: 'reset',
          message: 'Simulator reset to default idle state.',
          timestamp
        };
      }

      case 'customGcode': {
        const gcode = String(command.parameters?.gcode || '').trim().toUpperCase();
        return await this.handleCustomGcode(gcode, timestamp);
      }

      default:
        return {
          success: false,
          command: (command as any).type,
          message: `Unsupported command type: ${(command as any).type}`,
          error: 'UNSUPPORTED_COMMAND',
          timestamp
        };
    }
  }

  private async handleCustomGcode(gcode: string, timestamp: string): Promise<PrinterCommandResult> {
    if (gcode.startsWith('M104') || gcode.startsWith('M109')) {
      const match = gcode.match(/S(\d+)/);
      if (match) {
        this.nozzleTarget = Number(match[1]);
        if (this.status === 'idle' && this.nozzleTarget > 40) this.status = 'heating';
      }
      return {
        success: true,
        command: 'customGcode',
        message: `ok T0:${this.nozzleTemp} /${this.nozzleTarget}`,
        timestamp
      };
    }
    if (gcode.startsWith('M140') || gcode.startsWith('M190')) {
      const match = gcode.match(/S(\d+)/);
      if (match) {
        this.bedTarget = Number(match[1]);
      }
      return {
        success: true,
        command: 'customGcode',
        message: `ok B:${this.bedTemp} /${this.bedTarget}`,
        timestamp
      };
    }
    if (gcode.startsWith('M106')) {
      const match = gcode.match(/S(\d+)/);
      if (match) {
        const val = Number(match[1]);
        this.fanSpeed = Math.round((val / 255) * 100);
      }
      return {
        success: true,
        command: 'customGcode',
        message: `ok Fan:${this.fanSpeed}%`,
        timestamp
      };
    }
    if (gcode.startsWith('M107')) {
      this.fanSpeed = 0;
      return {
        success: true,
        command: 'customGcode',
        message: 'ok Fan:0%',
        timestamp
      };
    }
    if (gcode.startsWith('M220')) {
      const match = gcode.match(/S(\d+)/);
      if (match) {
        this.printSpeed = Number(match[1]);
      }
      return {
        success: true,
        command: 'customGcode',
        message: `ok Speed:${this.printSpeed}%`,
        timestamp
      };
    }
    if (gcode.startsWith('G28')) {
      return await this.sendCommand({ type: 'home' });
    }
    if (gcode === 'M112') {
      return await this.sendCommand({ type: 'emergencyStop' });
    }
    return {
      success: true,
      command: 'customGcode',
      message: 'ok',
      timestamp
    };
  }

  /**
   * Subscribe to live 1-second telemetry updates
   */
  public subscribeToTelemetry(callback: TelemetrySubscriptionCallback): () => void {
    this.telemetrySubscribers.add(callback);

    // Immediately emit current state
    try {
      callback(this.createUpdatePayload());
    } catch (err) {
      console.error('Error emitting initial telemetry:', err);
    }

    return () => {
      this.telemetrySubscribers.delete(callback);
    };
  }

  /**
   * Subscribe to lifecycle events
   */
  public subscribeToEvents(callback: PrinterEventCallback): () => void {
    this.eventSubscribers.add(callback);
    return () => {
      this.eventSubscribers.delete(callback);
    };
  }

  /**
   * Clean up and dispose all timers and subscribers
   */
  public dispose(): void {
    this.stopTickLoop();
    if (this.homingTimeoutId !== null) {
      window.clearTimeout(this.homingTimeoutId);
      this.homingTimeoutId = null;
    }
    this.telemetrySubscribers.clear();
    this.eventSubscribers.clear();
  }

  // --- Internal Simulation Engine ---

  private startTickLoop(): void {
    if (this.tickInterval !== null) return;

    this.tickInterval = window.setInterval(() => {
      this.tick();
    }, 1000);
  }

  private stopTickLoop(): void {
    if (this.tickInterval !== null) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  private tick(): void {
    this.tickCounter++;

    if (this.connectionStatus !== 'connected') {
      return;
    }

    // 1. Simulating cancellation transition
    if (this.status === 'cancelling') {
      this.cancellingCountdown--;
      if (this.cancellingCountdown <= 0) {
        this.status = 'idle';
        this.currentJob = null;
        this.nozzleTarget = 0;
        this.bedTarget = 0;
      }
    }

    // 2. Thermal simulation physics
    this.updateThermalPhysics();

    // 3. Print progression physics
    if (this.status === 'heating') {
      // Check if targets reached
      const nozzleReady = this.nozzleTarget === 0 || this.nozzleTemp >= this.nozzleTarget - 2;
      const bedReady = this.bedTarget === 0 || this.bedTemp >= this.bedTarget - 2;

      if (nozzleReady && bedReady && this.currentJob) {
        this.status = 'printing';
        this.fanSpeed = 80;
      }
    } else if (this.status === 'printing') {
      // Progress step scaled by simulationSpeed
      const speedFactor = this.printSpeed / 100;
      const deltaSec = 1 * this.simulationSpeed * speedFactor;
      this.elapsedSeconds += deltaSec;

      const progressRatio = Math.min(1, this.elapsedSeconds / this.totalSeconds);
      this.currentLayer = Math.min(this.totalLayers, Math.floor(progressRatio * this.totalLayers) + 1);
      this.filamentUsedGrams = progressRatio * 18.2;

      // Realistic speed and fan oscillations
      const speedNoise = Math.sin(this.tickCounter * 0.2) * 3;
      this.printSpeed = Math.max(80, Math.min(120, 100 + speedNoise));

      if (this.elapsedSeconds >= this.totalSeconds) {
        this.status = 'complete';
        this.nozzleTarget = 0;
        this.bedTarget = 0;
        this.fanSpeed = 0;
        this.currentLayer = this.totalLayers;
        this.emitEvent('jobCompleted', { job: this.currentJob });
      }
    }

    this.notifySubscribers();
  }

  private updateThermalPhysics(): void {
    // Thermal rise rate scaled by simulationSpeed
    const heatMultiplier = Math.max(1, Math.min(10, this.simulationSpeed / 2));

    // Nozzle temperature physics
    if (this.nozzleTarget > 0) {
      if (this.nozzleTemp < this.nozzleTarget) {
        // Heating up: ~10°C/s * multiplier
        const rise = Math.min(this.nozzleTarget - this.nozzleTemp, (8.5 * heatMultiplier) + (Math.random() * 1.5));
        this.nozzleTemp += rise;
      } else {
        // Fluctuating around target with PID-like jitter (+/- 1.5°C)
        const jitter = (Math.sin(this.tickCounter * 0.4) * 1.2) + ((Math.random() - 0.5) * 0.8);
        this.nozzleTemp = this.nozzleTarget + jitter;
      }
    } else {
      // Cooling down toward ambient
      if (this.nozzleTemp > this.ambientNozzle) {
        this.nozzleTemp = Math.max(this.ambientNozzle, this.nozzleTemp - 1.5);
      }
    }

    // Bed temperature physics
    if (this.bedTarget > 0) {
      if (this.bedTemp < this.bedTarget) {
        // Heating up: ~3°C/s * multiplier
        const rise = Math.min(this.bedTarget - this.bedTemp, (3.2 * heatMultiplier) + (Math.random() * 0.8));
        this.bedTemp += rise;
      } else {
        // Fluctuating around target (+/- 0.8°C)
        const jitter = (Math.cos(this.tickCounter * 0.25) * 0.7) + ((Math.random() - 0.5) * 0.4);
        this.bedTemp = this.bedTarget + jitter;
      }
    } else {
      // Cooling down toward ambient
      if (this.bedTemp > this.ambientBed) {
        this.bedTemp = Math.max(this.ambientBed, this.bedTemp - 0.6);
      }
    }

    // Chamber temperature physics (heats passively from bed + nozzle)
    if (this.bedTarget > 50 && this.status === 'printing') {
      const targetChamber = 38.0;
      if (this.chamberTemp < targetChamber) {
        this.chamberTemp = Math.min(targetChamber, this.chamberTemp + 0.3);
      }
    } else if (this.chamberTemp > this.ambientChamber) {
      this.chamberTemp = Math.max(this.ambientChamber, this.chamberTemp - 0.2);
    }
  }

  private emitEvent(type: PrinterEventType, data?: unknown): void {
    if (this.eventSubscribers.size === 0) return;
    const event: PrinterEvent = {
      type,
      printerId: this.printerId,
      timestamp: new Date().toISOString(),
      data
    };
    this.eventSubscribers.forEach(cb => {
      try {
        cb(event);
      } catch (err) {
        console.error('Error in printer event subscriber:', err);
      }
    });
  }

  private createUpdatePayload(): PrinterTelemetryUpdate {
    return {
      timestamp: new Date().toISOString(),
      printerId: this.printerId,
      connectionStatus: this.connectionStatus,
      status: this.status,
      telemetry: this.getTelemetry(),
      currentJob: this.currentJob
    };
  }

  private notifySubscribers(): void {
    if (this.telemetrySubscribers.size === 0) return;
    const payload = this.createUpdatePayload();
    this.telemetrySubscribers.forEach(cb => {
      try {
        cb(payload);
      } catch (err) {
        console.error('Error in telemetry subscriber callback:', err);
      }
    });
  }
}
