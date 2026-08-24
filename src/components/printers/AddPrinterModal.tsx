import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { 
  Printer, 
  CheckCircle2, 
  Radio, 
  Cpu, 
  ArrowRight,
  Loader2,
  ShieldCheck,
  Zap,
  Sliders,
  Check,
  Server
} from 'lucide-react';

export const AddPrinterModal: React.FC = () => {
  const { 
    isAddPrinterModalOpen, 
    setIsAddPrinterModalOpen, 
    addPrinter, 
    setSelectedPrinterId, 
    navigateTo,
    currentWorkspace,
    printers 
  } = useApp();

  const [name, setName] = useState('');
  const [manufacturer, setManufacturer] = useState('Bambu Lab');
  const [model, setModel] = useState('X1-Carbon Combo');
  const [serialNumber, setSerialNumber] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [firmwareVersion, setFirmwareVersion] = useState('v01.07.02.00');
  
  // Optional capabilities
  const [hasAms, setHasAms] = useState(true);
  const [hasCamera, setHasCamera] = useState(true);
  const [hasHeatedChamber, setHasHeatedChamber] = useState(false);
  const [hasHighTempNozzle, setHasHighTempNozzle] = useState(true);
  const [hasAutoBedLeveling, setHasAutoBedLeveling] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const brandPresets: Record<string, { model: string; firmware: string; ams: boolean; chamber: boolean }> = {
    'Bambu Lab': { model: 'X1-Carbon Combo', firmware: 'v01.07.02.00', ams: true, chamber: true },
    'Prusa Research': { model: 'Original Prusa MK4', firmware: 'v5.1.2-klipper', ams: false, chamber: false },
    'Voron Design': { model: 'Voron 2.4r2 350mm', firmware: 'Klipper v0.12.0-184', ams: false, chamber: true },
    'Creality': { model: 'K1 Max Production', firmware: 'v1.3.3.5', ams: false, chamber: true },
    'Ultimaker': { model: 'S7 Pro Bundle', firmware: 'v8.2.1', ams: true, chamber: true },
    'Formlabs': { model: 'Form 4 Industrial', firmware: 'v2.4.0', ams: false, chamber: true },
    'Custom': { model: 'CoreXY Custom Build', firmware: 'Marlin 2.1.2.1', ams: false, chamber: false },
  };

  const handleSelectManufacturer = (brand: string) => {
    setManufacturer(brand);
    const preset = brandPresets[brand];
    if (preset) {
      setModel(preset.model);
      setFirmwareVersion(preset.firmware);
      setHasAms(preset.ams);
      setHasHeatedChamber(preset.chamber);
      if (!name || Object.keys(brandPresets).some(b => name.startsWith(b))) {
        const nextNum = (printers.length + 1).toString().padStart(2, '0');
        setName(`${brand} Node #${nextNum}`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Please specify a printer name.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const capabilities = {
        multi_material_ams: hasAms,
        camera_feed: hasCamera,
        heated_chamber: hasHeatedChamber,
        high_temp_hotend: hasHighTempNozzle,
        auto_bed_leveling: hasAutoBedLeveling
      };

      const newId = await addPrinter({
        name: name.trim(),
        manufacturer: manufacturer,
        model: model.trim() || 'Industrial 3D System',
        serial_number: serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
        ip_address: ipAddress.trim() || '192.168.1.50',
        firmware_version: firmwareVersion.trim() || 'v1.0.0',
        status: 'offline',
        connection_status: 'disconnected',
        capabilities
      });

      setIsAddPrinterModalOpen(false);
      // Reset form
      setName('');
      setSerialNumber('');
      setIpAddress('');
      if (newId) {
        setSelectedPrinterId(newId);
        navigateTo(`/printers/${newId}`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save printer record. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsAddPrinterModalOpen(false);
    setErrorMsg(null);
  };

  return (
    <Modal
      isOpen={isAddPrinterModalOpen}
      onClose={handleClose}
      title="Add Production Printer"
      subtitle={`Register a physical 3D fabrication node in ${currentWorkspace?.name || 'your workspace'}`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Error notification */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Manufacturer Selector */}
        <div className="space-y-1.5">
          <label className="block text-xs font-mono font-medium text-slate-300">
            Select Manufacturer
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.keys(brandPresets).map(brand => (
              <button
                key={brand}
                type="button"
                onClick={() => handleSelectManufacturer(brand)}
                className={`px-3 py-2 rounded-xl text-xs font-mono text-left transition-all border ${
                  manufacturer === brand
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-bold shadow-sm'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="truncate">{brand}</div>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Core Identity Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-medium text-slate-300">
              Printer Name <span className="text-emerald-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Bambu X1-Carbon #01"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-sans"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-medium text-slate-300">
              Hardware Model
            </label>
            <input
              type="text"
              required
              value={model}
              onChange={e => setModel(e.target.value)}
              placeholder="e.g. X1-Carbon Combo or MK4"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-sans"
            />
          </div>
        </div>

        {/* 3. Networking & Firmware Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-medium text-slate-300">
              Serial Number
            </label>
            <input
              type="text"
              value={serialNumber}
              onChange={e => setSerialNumber(e.target.value)}
              placeholder="e.g. 01P00A1938482"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-medium text-slate-300">
              LAN IP Address
            </label>
            <input
              type="text"
              value={ipAddress}
              onChange={e => setIpAddress(e.target.value)}
              placeholder="e.g. 192.168.1.120"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-medium text-slate-300">
              Firmware Version
            </label>
            <input
              type="text"
              value={firmwareVersion}
              onChange={e => setFirmwareVersion(e.target.value)}
              placeholder="e.g. v01.07.02.00"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>
        </div>

        {/* 4. Capabilities (Optional) */}
        <div className="space-y-2">
          <label className="block text-xs font-mono font-medium text-slate-300">
            Hardware Capabilities (Optional)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100">
              <input
                type="checkbox"
                checked={hasAms}
                onChange={e => setHasAms(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
              />
              <span>Multi-Material / AMS</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100">
              <input
                type="checkbox"
                checked={hasCamera}
                onChange={e => setHasCamera(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
              />
              <span>HD Camera Stream</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100">
              <input
                type="checkbox"
                checked={hasHeatedChamber}
                onChange={e => setHasHeatedChamber(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
              />
              <span>Heated Chamber</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100">
              <input
                type="checkbox"
                checked={hasHighTempNozzle}
                onChange={e => setHasHighTempNozzle(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
              />
              <span>High-Temp (300°C+)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-slate-100">
              <input
                type="checkbox"
                checked={hasAutoBedLeveling}
                onChange={e => setHasAutoBedLeveling(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
              />
              <span>Auto Bed Leveling</span>
            </label>
          </div>
        </div>

        {/* Initial Status Info Banner */}
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-slate-500" />
            <span>Initial State: <strong>Offline</strong> • Physical link pending</span>
          </div>
          <span className="text-emerald-400 font-semibold">Workspace: {currentWorkspace?.name}</span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            icon={isSubmitting ? Loader2 : ArrowRight}
            iconPosition="right"
          >
            {isSubmitting ? 'Saving to Fleet...' : 'Save Printer to Workspace'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
