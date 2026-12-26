import { Vehicle } from '../types/vehicle';

export interface TcoBreakdown {
  energy: number;
  insurance: number;
  maintenance: number;
  tires: number;
  depreciation: number;
  total: number;
  monthlyEquivalent: number;
}

const ENERGY_PRICES_EUR = {
  L: 1.55,
  kWh: 0.16,
  kg: 0.95,
};

export function calculateTCO(
  vehicle: Vehicle,
  years: 3 | 5,
  annualKm: number,
  hasHomeCharging: boolean = true
): TcoBreakdown {
  const { tco_inputs, price_range_eur } = vehicle;
  const avgPrice = ((price_range_eur.min ?? 25000) + (price_range_eur.max ?? 30000)) / 2;

  let unitPrice = ENERGY_PRICES_EUR[tco_inputs.energy_unit];
  if (tco_inputs.energy_unit === 'kWh' && !hasHomeCharging) {
    unitPrice = 0.42;
  }

  const totalKm = annualKm * years;
  const energy = (totalKm / 100) * tco_inputs.consumption_per_100km * unitPrice;
  const insurance = tco_inputs.annual_insurance_est_eur * years;
  const maintenance = tco_inputs.annual_maintenance_est_eur * years;
  const tires = tco_inputs.annual_tires_wear_est_eur * years;

  const depPct = years === 3 ? tco_inputs.depreciation_3yr_pct : tco_inputs.depreciation_5yr_pct;
  const depreciation = avgPrice * (depPct / 100);

  const total = Math.round(energy + insurance + maintenance + tires + depreciation);

  return {
    energy: Math.round(energy),
    insurance: Math.round(insurance),
    maintenance: Math.round(maintenance),
    tires: Math.round(tires),
    depreciation: Math.round(depreciation),
    total,
    monthlyEquivalent: Math.round(total / (years * 12)),
  };
}
