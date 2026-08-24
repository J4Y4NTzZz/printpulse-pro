export type PrinterStatus = 'printing' | 'idle' | 'paused' | 'attention' | 'offline' | 'maintenance' | 'error' | 'heating' | 'cancelling';

export type JobStatus = 'printing' | 'queued' | 'completed' | 'failed' | 'cancelled' | 'paused';

export type JobPriority = 'urgent' | 'high' | 'normal' | 'low';

export type MaintenanceCategory = 'nozzle' | 'bed_level' | 'lubrication' | 'filter' | 'firmware' | 'cleaning';

export type SeverityType = 'info' | 'success' | 'warning' | 'danger' | 'error' | 'critical';
export type EventSeverity = 'info' | 'success' | 'warning' | 'error' | 'critical';

export interface TelemetryPoint {
  time: string;
  nozzleTemp: number;
  targetNozzleTemp: number;
  bedTemp: number;
  targetBedTemp: number;
  chamberTemp: number;
  targetChamberTemp: number;
  speedMmS: number;
  fanSpeedPercent: number;
  powerWatt: number;
  layerHeight: number;
}

export interface Printer {
  id: string;
  code: string;
  name: string;
  model: string;
  manufacturer: 'Bambu Lab' | 'Prusa Research' | 'Voron Design' | 'Ultimaker' | 'Creality' | 'Formlabs';
  ipAddress: string;
  macAddress: string;
  serialNumber: string;
  firmwareVersion: string;
  status: PrinterStatus;
  statusMessage?: string;
  healthScore: number; // 0 - 100
  totalPrintHours: number;
  location: string;
  buildVolume: string; // e.g. "256 x 256 x 256 mm"
  nozzleSize: string; // e.g. "0.4mm Hardened Steel"
  currentJobId?: string;
  currentJobName?: string;
  currentJobCustomer?: string;
  progressPercent: number;
  layerCurrent: number;
  layerTotal: number;
  etaMinutesRemaining: number;
  startedAt?: string;
  temperatures: {
    nozzle: number;
    targetNozzle: number;
    bed: number;
    targetBed: number;
    chamber: number;
    targetChamber: number;
  };
  telemetry: {
    printSpeed: number; // mm/s
    fanSpeed: number; // %
    humidityPercent: number;
    flowRateMultiplier: number;
    powerWatt: number;
  };
  materialLoaded: {
    id: string;
    name: string;
    type: string;
    color: string;
    colorHex: string;
    spoolWeightRemainingGrams: number;
  };
  cameraFeed: {
    id: string;
    label: string;
    fps: number;
    resolution: string;
    isNightVision: boolean;
    isLedOn: boolean;
    isSpaghettiDetected: boolean;
    snapshotUrl?: string;
  };
  lastMaintenanceDate: string;
  hoursUntilMaintenance: number;
}

export interface Job {
  id: string;
  code: string;
  partName: string;
  projectName: string;
  customerName: string;
  printerId?: string;
  printerName?: string;
  operatorName: string;
  status: JobStatus;
  priority: JobPriority;
  progressPercent: number;
  materialType: string;
  materialColor: string;
  materialColorHex: string;
  weightGrams: number;
  layerCountTotal: number;
  layerCurrent: number;
  durationEstimatedMinutes: number;
  durationActualMinutes?: number;
  startedAt?: string;
  completedAt?: string;
  costAud: number;
  notes?: string;
  slicerProfile: string;
  infillPercent: number;
  failureReason?: string;
  fileName?: string;
}

export interface DbPrintJob {
  id: string;
  workspace_id: string;
  printer_id?: string | null;
  name: string;
  file_name?: string | null;
  status: string;
  progress: number;
  started_at?: string | null;
  completed_at?: string | null;
  estimated_duration_seconds?: number | null;
  actual_duration_seconds?: number | null;
  material_used_grams?: number | null;
  estimated_cost?: number | null;
  metadata?: Record<string, any> | null;
  created_at?: string;
  updated_at?: string;
}

export interface DbMaterial {
  id: string;
  workspace_id: string;
  name: string;
  manufacturer?: string | null;
  material_type?: string | null;
  colour?: string | null;
  total_weight_grams?: number | null;
  remaining_weight_grams?: number | null;
  cost_per_kg?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface Material {
  id: string;
  workspaceId: string;
  name: string;
  manufacturer: string;
  type: string; // PLA, PETG, ABS, TPU, PC, PA-CF, etc.
  color: string;
  colorHex?: string;
  totalWeightGrams: number;
  remainingWeightGrams: number;
  costPerKg: number;
  costPerKgAud?: number; // UI backwards-compatibility alias
  stockKg?: number; // UI backwards-compatibility alias (remainingWeightGrams / 1000)
  initialStockKg?: number; // UI backwards-compatibility alias (totalWeightGrams / 1000)
  supplier?: string;
  sku?: string;
  storageLocation?: string;
  densityGPerCm3?: number;
  recommendedNozzleTemp?: string;
  recommendedBedTemp?: string;
  assignedPrintersCount?: number;
  status?: 'optimal' | 'low_stock' | 'critical';
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMaterialInput {
  name: string;
  manufacturer?: string;
  type?: string;
  color?: string;
  totalWeightGrams?: number;
  remainingWeightGrams?: number;
  costPerKg?: number;
  colorHex?: string;
  storageLocation?: string;
}

export interface UpdateMaterialInput {
  name?: string;
  manufacturer?: string;
  type?: string;
  color?: string;
  totalWeightGrams?: number;
  remainingWeightGrams?: number;
  costPerKg?: number;
  colorHex?: string;
  storageLocation?: string;
}

export type MaterialItem = Material;

export interface MaintenanceTask {
  id: string;
  printerId: string;
  printerName: string;
  title: string;
  category: MaintenanceCategory;
  dueDate: string;
  status: 'due' | 'upcoming' | 'completed' | 'overdue';
  estimatedDurationMins: number;
  hoursRemaining: number;
  healthImpactPercent: number;
  assignedTo: string;
  instructions: string;
  lastPerformed?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Operations Manager' | 'Lead Technician' | 'Operator' | 'Viewer';
  avatarColor: string;
  status: 'active' | 'invited' | 'away';
  activeJobsCount: number;
  lastActive: string;
  department: string;
}

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  relativeTime: string;
  type: 'print_start' | 'print_complete' | 'print_paused' | 'print_failed' | 'printer_alert' | 'maintenance' | 'material_load' | 'command_sent';
  severity: SeverityType;
  userName: string;
  printerId?: string;
  printerName?: string;
  jobId?: string;
  jobName?: string;
  message: string;
  details?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'alert' | 'job' | 'maintenance' | 'inventory' | 'system';
  severity: SeverityType;
  timestamp: string;
  relativeTime: string;
  read: boolean;
  linkRoute?: string;
  printerId?: string;
  actionRequired?: boolean;
}

export interface UserProfile {
  id: string;
  email?: string;
  fullName?: string;
  role?: string;
  organization?: string;
  avatarUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Workspace {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
  owner_id?: string;
  role?: string;
  printersCount?: number;
  electricity_cost_per_kwh?: number;
  electricityCostPerKwh?: number;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  created_at?: string;
}

export interface DbPrinter {
  id: string;
  workspace_id: string;
  name: string;
  manufacturer: string;
  model: string;
  serial_number?: string;
  ip_address?: string;
  firmware_version?: string;
  status?: string;
  connection_status?: string;
  capabilities?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
}

export interface WorkspaceConfig {
  id: string;
  name: string;
  companyName: string;
  industry: string;
  tier: 'PRO' | 'ENTERPRISE';
  location: string;
  timezone: string;
  currency: string;
  electricityCostPerKwh: number;
  operatorHourlyRateAud: number;
  machineDepreciationHourlyRateAud: number;
  autoQueueDispatch: boolean;
  spaghettiVisionEnabled: boolean;
  alertEmail: string;
}

export interface DbPrinterTelemetry {
  id?: string;
  printer_id: string;
  workspace_id?: string;
  nozzle_temperature?: number | null;
  nozzle_target_temperature?: number | null;
  bed_temperature?: number | null;
  bed_target_temperature?: number | null;
  chamber_temperature?: number | null;
  print_progress?: number | null;
  current_layer?: number | null;
  total_layers?: number | null;
  print_speed?: number | null;
  fan_speed?: number | null;
  estimated_time_remaining?: number | null;
  power_state?: string | null;
  status?: string | null;
  connection_status?: string | null;
  raw_payload?: Record<string, any> | null;
  recorded_at?: string;
}

export interface DbPrinterEvent {
  id: string;
  workspace_id: string;
  printer_id?: string | null;
  event_type: string;
  severity: EventSeverity | string;
  title?: string | null;
  description?: string | null;
  metadata?: Record<string, any> | null;
  created_at?: string;
}

export interface DbNotification {
  id: string;
  workspace_id: string;
  user_id?: string | null;
  type: string;
  title: string;
  message: string;
  read: boolean;
  metadata?: Record<string, any> | null;
  created_at?: string;
}

export interface FleetStats {
  totalPrinters: number;
  onlineCount: number;
  printingCount: number;
  idleCount: number;
  pausedCount: number;
  offlineCount: number;
  errorCount: number;
  utilizationRate: number;
  averageHealth: number;
}

export type FleetHealthStatus = 'healthy' | 'attention' | 'critical';

export interface FleetHealth {
  status: FleetHealthStatus;
  headline: string;
  score: number;
  details: string;
  healthyCount: number;
  attentionCount: number;
  criticalCount: number;
}
