import React, { useState } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { useApp } from '../context/AppContext';
import { 
  DollarSign, 
  Calculator, 
  Layers, 
  Zap, 
  Clock, 
  Wrench, 
  Sparkles, 
  FileText, 
  TrendingUp 
} from 'lucide-react';

export const CostsPage: React.FC = () => {
  const { showToast } = useApp();

  // Interactive inputs
  const [partName, setPartName] = useState('High-Pressure Intake Manifold');
  const [filamentWeightGrams, setFilamentWeightGrams] = useState(250);
  const [filamentCostPerKg, setFilamentCostPerKg] = useState(48); // $48/kg
  const [printHours, setPrintHours] = useState(6.5);
  const [machineRatePerHour, setMachineRatePerHour] = useState(3.50); // $3.50/hr depreciation
  const [powerKwRate, setPowerKwRate] = useState(0.16); // $0.16/kWh
  const [avgWattage, setAvgWattage] = useState(180); // 180 Watts
  const [laborMinutes, setLaborMinutes] = useState(20); // 20 min post-processing
  const [laborHourlyRate, setLaborHourlyRate] = useState(35.00); // $35/hr operator rate
  const [failureBufferPercent, setFailureBufferPercent] = useState(5); // 5%
  const [targetMarginPercent, setTargetMarginPercent] = useState(40); // 40% margin

  // Calculations
  const rawMaterialCost = (filamentWeightGrams / 1000) * filamentCostPerKg;
  const machineDepreciationCost = printHours * machineRatePerHour;
  const electricityCost = (printHours * (avgWattage / 1000)) * powerKwRate;
  const laborCost = (laborMinutes / 60) * laborHourlyRate;

  const directBaseCost = rawMaterialCost + machineDepreciationCost + electricityCost + laborCost;
  const failureBufferCost = directBaseCost * (failureBufferPercent / 100);
  const totalInternalCost = directBaseCost + failureBufferCost;

  // Margin calculation: Price = Cost / (1 - Margin%)
  const clientQuotePrice = totalInternalCost / (1 - targetMarginPercent / 100);
  const netProfit = clientQuotePrice - totalInternalCost;

  const handleCopyQuote = () => {
    showToast({
      title: 'Quote Summary Copied',
      message: `Commercial quote for "${partName}" at $${clientQuotePrice.toFixed(2)} USD ready.`,
      type: 'success'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 backdrop-blur-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
            Job Costing & Profit Margin Engine
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Calculate true manufacturing cost factoring filament mass, machine depreciation, electricity, labor, and defect risk.
          </p>
        </div>

        <Button variant="primary" icon={FileText} onClick={handleCopyQuote}>
          Generate Commercial Quote
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Calculator className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-100">
                Manufacturing Cost Inputs
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Part / Project Name:</label>
                <input
                  type="text"
                  value={partName}
                  onChange={e => setPartName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Filament Mass (Grams):</label>
                <input
                  type="number"
                  value={filamentWeightGrams}
                  onChange={e => setFilamentWeightGrams(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Filament Cost ($/kg):</label>
                <input
                  type="number"
                  value={filamentCostPerKg}
                  onChange={e => setFilamentCostPerKg(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Print Duration (Hours):</label>
                <input
                  type="number"
                  step="0.1"
                  value={printHours}
                  onChange={e => setPrintHours(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Machine Rate ($/hour):</label>
                <input
                  type="number"
                  step="0.5"
                  value={machineRatePerHour}
                  onChange={e => setMachineRatePerHour(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Operator Labor (Minutes):</label>
                <input
                  type="number"
                  value={laborMinutes}
                  onChange={e => setLaborMinutes(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Defect Risk Buffer (%):</label>
                <input
                  type="number"
                  value={failureBufferPercent}
                  onChange={e => setFailureBufferPercent(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono text-slate-400 mb-1">Target Profit Margin (%):</label>
                <input
                  type="number"
                  value={targetMarginPercent}
                  onChange={e => setTargetMarginPercent(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Summary & Quote Breakdown (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 space-y-4 bg-slate-900 border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Quotation Breakdown
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-bold">
                {targetMarginPercent}% Margin
              </span>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between items-center text-slate-300">
                <span>Raw Polymer ({filamentWeightGrams}g):</span>
                <span>${rawMaterialCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Machine Wear ({printHours}h):</span>
                <span>${machineDepreciationCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Electricity ({avgWattage}W):</span>
                <span>${electricityCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span>Operator Labor ({laborMinutes}m):</span>
                <span>${laborCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-400 pt-1 border-t border-slate-800">
                <span>Defect Buffer ({failureBufferPercent}%):</span>
                <span>${failureBufferCost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-200 font-bold pt-1 border-t border-slate-800">
                <span>Total Unit COGS:</span>
                <span>${totalInternalCost.toFixed(2)}</span>
              </div>
            </div>

            {/* Big Quote Box */}
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-1 text-center">
              <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                Recommended Client Price
              </span>
              <div className="text-3xl font-extrabold font-mono text-slate-100">
                ${clientQuotePrice.toFixed(2)} <span className="text-sm font-normal text-slate-400">USD</span>
              </div>
              <div className="text-xs font-mono text-emerald-400 pt-1">
                Net Profit: +${netProfit.toFixed(2)} ({targetMarginPercent}%)
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
