import { Job, Material } from '../types';

export const costService = {
  /**
   * Calculate material cost from grams used and cost per kilogram.
   * Formula: gramsUsed / 1000 * costPerKg
   * Returns a numeric cost rounded to 2 decimal places.
   */
  calculateMaterialCost(gramsUsed: number, costPerKg: number): number {
    if (!gramsUsed || isNaN(gramsUsed) || gramsUsed <= 0) return 0;
    if (!costPerKg || isNaN(costPerKg) || costPerKg <= 0) return 0;

    const rawCost = (gramsUsed / 1000) * costPerKg;
    return Number(rawCost.toFixed(2));
  },

  /**
   * Calculate energy cost from energy consumption in kilowatt-hours (kWh) and rate.
   * Formula: energyKwh * electricityCostPerKwh
   * Returns 0 if rate is 0 or unconfigured (default: 0).
   */
  calculateEnergyCost(energyKwh: number, electricityCostPerKwh: number = 0): number {
    if (!energyKwh || isNaN(energyKwh) || energyKwh <= 0) return 0;
    if (!electricityCostPerKwh || isNaN(electricityCostPerKwh) || electricityCostPerKwh <= 0) return 0;

    const rawCost = energyKwh * electricityCostPerKwh;
    return Number(rawCost.toFixed(3));
  },

  /**
   * Convert power in watts over a given duration in hours to energy (kWh).
   * Formula: (powerWatts * durationHours) / 1000
   */
  calculateEnergyKwhFromPower(powerWatts: number, durationHours: number): number {
    if (!powerWatts || isNaN(powerWatts) || powerWatts <= 0) return 0;
    if (!durationHours || isNaN(durationHours) || durationHours <= 0) return 0;

    return Number(((powerWatts * durationHours) / 1000).toFixed(4));
  },

  /**
   * Calculate total estimated job cost combining material cost and optional power cost.
   * Only calculates when sufficient data exists.
   */
  calculateJobTotalCost(params: {
    materialUsedGrams?: number;
    costPerKg?: number;
    powerWatts?: number;
    durationHours?: number;
    electricityCostPerKwh?: number;
    machineDepreciationPerHour?: number;
    operatorHourlyRate?: number;
    operatorMinutes?: number;
  }): {
    materialCost: number;
    energyCost: number;
    machineCost: number;
    laborCost: number;
    totalCost: number;
    hasSufficientData: boolean;
  } {
    const materialCost = (params.materialUsedGrams && params.costPerKg)
      ? this.calculateMaterialCost(params.materialUsedGrams, params.costPerKg)
      : 0;

    let energyCost = 0;
    if (params.powerWatts && params.durationHours && params.electricityCostPerKwh) {
      const kwh = this.calculateEnergyKwhFromPower(params.powerWatts, params.durationHours);
      energyCost = this.calculateEnergyCost(kwh, params.electricityCostPerKwh);
    }

    const machineCost = (params.durationHours && params.machineDepreciationPerHour)
      ? Number((params.durationHours * params.machineDepreciationPerHour).toFixed(2))
      : 0;

    const laborCost = (params.operatorMinutes && params.operatorHourlyRate)
      ? Number(((params.operatorMinutes / 60) * params.operatorHourlyRate).toFixed(2))
      : 0;

    const totalCost = Number((materialCost + energyCost + machineCost + laborCost).toFixed(2));
    const hasSufficientData = materialCost > 0 || energyCost > 0;

    return {
      materialCost,
      energyCost,
      machineCost,
      laborCost,
      totalCost,
      hasSufficientData
    };
  },

  /**
   * Aggregate fleet metrics across jobs and materials without fabricating numbers.
   */
  aggregateFleetCostMetrics(jobs: Job[], materials: Material[]): {
    totalMaterialUsedGrams: number;
    totalMaterialUsedKg: number;
    totalEstimatedMaterialCost: number;
    totalJobsWithCostCount: number;
    inventoryTotalKg: number;
    inventoryTotalValuation: number;
    hasMaterialData: boolean;
  } {
    let totalGrams = 0;
    let totalCost = 0;
    let countWithCost = 0;

    for (const job of jobs) {
      const grams = job.weightGrams || 0;
      if (grams > 0) {
        totalGrams += grams;
      }
      if (typeof job.costAud === 'number' && job.costAud > 0) {
        totalCost += job.costAud;
        countWithCost++;
      }
    }

    let inventoryGrams = 0;
    let inventoryValuation = 0;
    for (const mat of materials) {
      const rem = mat.remainingWeightGrams || 0;
      inventoryGrams += rem;
      if (rem > 0 && mat.costPerKg > 0) {
        inventoryValuation += (rem / 1000) * mat.costPerKg;
      }
    }

    return {
      totalMaterialUsedGrams: totalGrams,
      totalMaterialUsedKg: Number((totalGrams / 1000).toFixed(2)),
      totalEstimatedMaterialCost: Number(totalCost.toFixed(2)),
      totalJobsWithCostCount: countWithCost,
      inventoryTotalKg: Number((inventoryGrams / 1000).toFixed(2)),
      inventoryTotalValuation: Number(inventoryValuation.toFixed(2)),
      hasMaterialData: materials.length > 0 || totalGrams > 0
    };
  }
};
