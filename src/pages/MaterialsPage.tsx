import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/Badge';
import { Material } from '../types';
import { 
  Box, 
  Plus, 
  Search, 
  AlertTriangle, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Layers, 
  DollarSign, 
  Scale, 
  Warehouse,
  Sparkles,
  PackageOpen
} from 'lucide-react';

export const MaterialsPage: React.FC = () => {
  const { materials, materialsLoading, addMaterial, updateMaterial, deleteMaterial, showToast } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [type, setType] = useState('PLA');
  const [color, setColor] = useState('Black');
  const [totalWeightGrams, setTotalWeightGrams] = useState(1000);
  const [remainingWeightGrams, setRemainingWeightGrams] = useState(1000);
  const [costPerKg, setCostPerKg] = useState(25.00);

  const resetForm = () => {
    setName('');
    setManufacturer('');
    setType('PLA');
    setColor('Black');
    setTotalWeightGrams(1000);
    setRemainingWeightGrams(1000);
    setCostPerKg(25.00);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (mat: Material) => {
    setEditingMaterial(mat);
    setName(mat.name);
    setManufacturer(mat.manufacturer || '');
    setType(mat.type || 'PLA');
    setColor(mat.color || 'Black');
    setTotalWeightGrams(mat.totalWeightGrams || 1000);
    setRemainingWeightGrams(mat.remainingWeightGrams || 1000);
    setCostPerKg(mat.costPerKg || 25.00);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      if (editingMaterial) {
        await updateMaterial(editingMaterial.id, {
          name: name.trim(),
          manufacturer: manufacturer.trim() || 'Generic',
          type,
          color: color.trim() || 'Default',
          totalWeightGrams: Number(totalWeightGrams),
          remainingWeightGrams: Number(remainingWeightGrams),
          costPerKg: Number(costPerKg)
        });
        setEditingMaterial(null);
      } else {
        await addMaterial({
          name: name.trim(),
          manufacturer: manufacturer.trim() || 'Generic',
          type,
          color: color.trim() || 'Default',
          totalWeightGrams: Number(totalWeightGrams),
          remainingWeightGrams: Number(remainingWeightGrams),
          costPerKg: Number(costPerKg)
        });
        setIsAddModalOpen(false);
      }
      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string, matName: string) => {
    if (window.confirm(`Delete spool "${matName}" from inventory?`)) {
      await deleteMaterial(id);
    }
  };

  const filteredMaterials = materials.filter(m => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.manufacturer?.toLowerCase().includes(q) ||
      m.type?.toLowerCase().includes(q) ||
      m.color?.toLowerCase().includes(q)
    );
  });

  const totalRemainingKg = materials.reduce((acc, m) => acc + (m.remainingWeightGrams || 0) / 1000, 0);
  const totalValuation = materials.reduce((acc, m) => {
    const remGrams = m.remainingWeightGrams || 0;
    const costKg = m.costPerKg || 0;
    return acc + (remGrams / 1000) * costKg;
  }, 0);
  const lowStockCount = materials.filter(m => {
    const rem = m.remainingWeightGrams || 0;
    const total = m.totalWeightGrams || 1000;
    return total > 0 && rem / total <= 0.25;
  }).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Materials & Spool Inventory
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Material management, stock weight tracking, and unit cost registry.
          </p>
        </div>

        <Button
          variant="primary"
          icon={Plus}
          onClick={handleOpenAddModal}
        >
          Add Material Spool
        </Button>
      </div>

      {/* KPI Row (only show metrics if materials exist) */}
      {materials.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider block">
              Remaining Stock Mass
            </span>
            <div className="text-2xl font-bold font-mono text-slate-100 mt-1">
              {totalRemainingKg.toFixed(2)} <span className="text-xs text-slate-500 font-normal">kg</span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              {materials.length} spools registered in workspace
            </p>
          </Card>

          <Card className="p-4">
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider block">
              Inventory Valuation
            </span>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
              ${totalValuation.toFixed(2)} <span className="text-xs text-slate-500 font-normal">USD</span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              Calculated from current remaining mass
            </p>
          </Card>

          <Card className="p-4">
            <span className="text-slate-400 text-xs font-mono uppercase tracking-wider block">
              Low Stock Alerts
            </span>
            <div className={`text-2xl font-bold font-mono mt-1 ${lowStockCount > 0 ? 'text-amber-400' : 'text-slate-100'}`}>
              {lowStockCount} <span className="text-xs text-slate-500 font-normal">spools &le; 25%</span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              {lowStockCount > 0 ? 'Reorder recommended soon' : 'All stock levels optimal'}
            </p>
          </Card>
        </div>
      )}

      {/* Search Bar */}
      {materials.length > 0 && (
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search material, manufacturer, polymer type, color..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      )}

      {/* Loading state */}
      {materialsLoading && materials.length === 0 && (
        <div className="p-12 text-center text-slate-400 font-mono text-xs">
          Loading workspace materials...
        </div>
      )}

      {/* Empty State */}
      {!materialsLoading && materials.length === 0 && (
        <Card className="p-12 text-center border-dashed border-slate-800 bg-slate-900/40">
          <PackageOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No materials registered</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            Your workspace does not have any material spools logged yet. Register your first filament spool to track stock weight and automate job cost calculations.
          </p>
          <div className="mt-5">
            <Button variant="primary" icon={Plus} onClick={handleOpenAddModal}>
              Add Your First Material Spool
            </Button>
          </div>
        </Card>
      )}

      {/* Materials List / Grid */}
      {filteredMaterials.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMaterials.map(m => {
            const totalGrams = m.totalWeightGrams || 1000;
            const remainingGrams = m.remainingWeightGrams ?? totalGrams;
            const percentRemaining = totalGrams > 0 ? Math.round((remainingGrams / totalGrams) * 100) : 0;
            const isLow = percentRemaining <= 25;

            return (
              <Card key={m.id} className="p-4 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl border border-slate-700 shadow-inner flex items-center justify-center shrink-0"
                      style={{ backgroundColor: m.colorHex || '#334155' }}
                    >
                      <Box className="w-5 h-5 text-white/80" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-100 truncate max-w-[180px]">
                        {m.name}
                      </h3>
                      <div className="text-[11px] font-mono text-slate-400">
                        {m.manufacturer} • {m.type}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(m)}
                      className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
                      title="Edit spool"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(m.id, m.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                      title="Delete spool"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Specs breakdown */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 font-mono">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Color:</span>
                    <span className="text-slate-200 font-semibold">{m.color}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Cost / kg:</span>
                    <span className="text-emerald-400 font-bold">${(m.costPerKg || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Total Weight:</span>
                    <span className="text-slate-300">{totalGrams}g ({ (totalGrams / 1000).toFixed(2) }kg)</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Remaining:</span>
                    <span className={isLow ? 'text-amber-400 font-bold' : 'text-slate-200 font-bold'}>
                      {remainingGrams}g ({ (remainingGrams / 1000).toFixed(2) }kg)
                    </span>
                  </div>
                </div>

                {/* Remaining Mass Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Remaining Capacity:</span>
                    <span className={isLow ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {percentRemaining}% {isLow && '(Low Stock)'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${isLow ? 'bg-amber-400' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, Math.max(0, percentRemaining))}%` }}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Material Modal */}
      <Modal
        isOpen={isAddModalOpen || editingMaterial !== null}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingMaterial(null);
          resetForm();
        }}
        title={editingMaterial ? 'Edit Material Spool' : 'Register New Material Spool'}
        subtitle="Configure material specifications, weight, and pricing in the workspace registry."
        maxWidth="md"
      >
        <form onSubmit={handleSaveMaterial} className="space-y-3">
          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Material Name:</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g., PolyLite PLA Pro Black"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Manufacturer:</label>
              <input
                type="text"
                value={manufacturer}
                onChange={e => setManufacturer(e.target.value)}
                placeholder="e.g., Polymaker, Prusament"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Material Type:</label>
              <select
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="PLA">PLA</option>
                <option value="PLA+">PLA+</option>
                <option value="PETG">PETG</option>
                <option value="ABS">ABS</option>
                <option value="ASA">ASA</option>
                <option value="PA-CF">PA-CF (Nylon Carbon)</option>
                <option value="TPU">TPU (Flexible)</option>
                <option value="PC">PC (Polycarbonate)</option>
                <option value="Resin">Standard Resin</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Color:</label>
              <input
                type="text"
                value={color}
                onChange={e => setColor(e.target.value)}
                placeholder="e.g. Signal Red, Galaxy Black"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Cost Per kg ($ USD):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={costPerKg}
                onChange={e => setCostPerKg(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Total Weight (grams):</label>
              <input
                type="number"
                step="10"
                min="10"
                required
                value={totalWeightGrams}
                onChange={e => setTotalWeightGrams(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-slate-400 mb-1">Remaining Weight (grams):</label>
              <input
                type="number"
                step="10"
                min="0"
                required
                value={remainingWeightGrams}
                onChange={e => setRemainingWeightGrams(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800">
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setEditingMaterial(null);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              {editingMaterial ? 'Save Changes' : 'Register Spool'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
