import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { costService } from '../../services/costService';
import { 
  UploadCloud, 
  FileCode, 
  Layers, 
  Box, 
  Clock, 
  DollarSign, 
  CheckCircle2, 
  Sparkles,
  Sliders
} from 'lucide-react';

interface NewJobModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewJobModal: React.FC<NewJobModalProps> = ({ isOpen, onClose }) => {
  const { createJob, printers, materials, electricityCostPerKwh } = useApp();

  const [partName, setPartName] = useState('');
  const [customerName, setCustomerName] = useState('Standard Production');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [customMaterialType, setCustomMaterialType] = useState('PLA');
  const [customCostPerKg, setCustomCostPerKg] = useState(25.00);
  const [filamentWeightGrams, setFilamentWeightGrams] = useState(150);
  const [estimatedHours, setEstimatedHours] = useState(3);
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [selectedPrinterId, setSelectedPrinterId] = useState<string>('auto');
  const [isSlicing, setIsSlicing] = useState(false);
  const [slicingDone, setSlicingDone] = useState(false);

  // Set default selected material when materials load
  useEffect(() => {
    if (materials.length > 0 && !selectedMaterialId) {
      setSelectedMaterialId(materials[0].id);
    }
  }, [materials, selectedMaterialId]);

  const activeMaterial = materials.find(m => m.id === selectedMaterialId);
  const effectiveCostPerKg = activeMaterial ? activeMaterial.costPerKg : customCostPerKg;
  const effectiveMaterialType = activeMaterial ? `${activeMaterial.name} (${activeMaterial.type})` : customMaterialType;
  const effectiveColor = activeMaterial ? activeMaterial.color : 'Default';
  const effectiveColorHex = activeMaterial?.colorHex || '#1e293b';

  const totalMinutes = estimatedHours * 60 + estimatedMinutes;
  
  // Calculate cost using real costService formula: (grams / 1000) * costPerKg
  const estimatedMaterialCost = costService.calculateMaterialCost(filamentWeightGrams, effectiveCostPerKg);

  const handleSimulatedFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPartName(file.name.replace(/\.[^/.]+$/, ""));
      setIsSlicing(true);
      setTimeout(() => {
        setIsSlicing(false);
        setSlicingDone(true);
        setFilamentWeightGrams(Math.floor(Math.random() * 200 + 80));
        setEstimatedHours(Math.floor(Math.random() * 4 + 1));
        setEstimatedMinutes(Math.floor(Math.random() * 59));
      }, 1000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partName.trim()) return;

    const assignedPrinter = selectedPrinterId === 'auto' ? undefined : selectedPrinterId;
    const assignedPrinterName = printers.find(p => p.id === assignedPrinter)?.name;

    createJob({
      partName: partName.trim(),
      customerName: customerName.trim(),
      projectName: 'Additive Production Run',
      operatorName: 'Alex Morgan',
      priority,
      materialId: activeMaterial?.id,
      materialType: effectiveMaterialType,
      materialColor: effectiveColor,
      materialColorHex: effectiveColorHex,
      weightGrams: Number(filamentWeightGrams),
      durationEstimatedMinutes: totalMinutes,
      durationActualMinutes: 0,
      printerId: assignedPrinter,
      printerName: assignedPrinterName,
      status: assignedPrinter ? 'printing' : 'queued',
      progressPercent: 0,
      layerCurrent: 0,
      layerCountTotal: Math.floor(filamentWeightGrams * 4.2),
      costAud: Number(estimatedMaterialCost),
      slicerProfile: '0.20mm Standard (0.4 nozzle)',
      infillPercent: 20,
      startedAt: assignedPrinter ? new Date().toISOString() : undefined
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Production Job"
      subtitle="Upload model file or configure print specifications, material mass, and pricing"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Upload Dropzone */}
        <div className="relative border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl p-6 text-center bg-slate-950/60 transition-colors group cursor-pointer">
          <input
            type="file"
            accept=".gcode,.3mf,.stl,.obj,.step"
            onChange={handleSimulatedFileUpload}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <UploadCloud className="w-8 h-8 text-slate-500 group-hover:text-emerald-400 mx-auto mb-2 transition-colors" />
          <div className="text-xs font-semibold text-slate-200">
            {partName ? `File Loaded: ${partName}` : 'Drop G-code, 3MF, or STL model here'}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Automatic slicer parsing estimates layer count, filament mass, and time
          </p>

          {isSlicing && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs font-mono text-emerald-400">
              <span className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
              <span>Analyzing toolpaths & geometric volume...</span>
            </div>
          )}
        </div>

        {/* Form Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Part / Assembly Name:</label>
            <input
              type="text"
              required
              value={partName}
              onChange={e => setPartName(e.target.value)}
              placeholder="e.g., Drone Gantry Arm V4"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Customer / Project Tag:</label>
            <input
              type="text"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
              placeholder="e.g., Internal Fab, Batch #102"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Select Spool / Material:</label>
            {materials.length > 0 ? (
              <select
                value={selectedMaterialId}
                onChange={e => setSelectedMaterialId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                {materials.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.type} • {m.color}) — ${(m.costPerKg || 0).toFixed(2)}/kg
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customMaterialType}
                  onChange={e => setCustomMaterialType(e.target.value)}
                  placeholder="e.g. PLA, PETG"
                  className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  step="1"
                  value={customCostPerKg}
                  onChange={e => setCustomCostPerKg(Number(e.target.value))}
                  placeholder="Cost $/kg"
                  title="Cost per kg"
                  className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Production Priority:</label>
            <select
              value={priority}
              onChange={e => setPriority(e.target.value as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="low">Low Priority</option>
              <option value="normal">Normal Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">URGENT (Jump Queue)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Material Used (Grams):</label>
            <input
              type="number"
              min="1"
              required
              value={filamentWeightGrams}
              onChange={e => setFilamentWeightGrams(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Estimated Print Time:</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                value={estimatedHours}
                onChange={e => setEstimatedHours(Number(e.target.value))}
                placeholder="Hours"
                className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono"
              />
              <input
                type="number"
                min="0"
                max="59"
                value={estimatedMinutes}
                onChange={e => setEstimatedMinutes(Number(e.target.value))}
                placeholder="Mins"
                className="w-1/2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Machine Dispatch Target */}
        <div>
          <label className="block text-[11px] font-mono text-slate-400 mb-1">Assign Machine / Dispatch Rule:</label>
          <select
            value={selectedPrinterId}
            onChange={e => setSelectedPrinterId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="auto">⚡ Automatic Queue Scheduler (Fastest Available Compatible Machine)</option>
            {printers.map(p => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.model} • {p.status.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        {/* Cost Intelligence Calculation Breakdown */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2 font-mono">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Material Mass:</span>
            <span className="text-slate-200">{filamentWeightGrams} g ({(filamentWeightGrams / 1000).toFixed(3)} kg)</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Unit Cost Rate:</span>
            <span className="text-slate-200">${effectiveCostPerKg.toFixed(2)} / kg</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
            <span className="text-slate-300 font-semibold">Estimated Material Cost:</span>
            <span className="text-base font-bold text-emerald-400">${estimatedMaterialCost.toFixed(2)} USD</span>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Create &amp; Enqueue Job
          </Button>
        </div>
      </form>
    </Modal>
  );
};
