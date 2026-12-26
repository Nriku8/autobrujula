export type AvailabilityStatus = 'on_sale' | 'imminent' | 'expected_2027';
export type ConfidenceLevel = 'confirmed' | 'estimated' | 'rumor';
export type EnvironmentalBadge = '0' | 'ECO' | 'C' | 'B';
export type PowertrainType = 'Gasolina' | 'Diésel' | 'ICE' | 'MHEV' | 'HEV' | 'PHEV' | 'EV' | 'GLP';
export type Segment = 'A' | 'B' | 'C' | 'D' | 'B-SUV' | 'C-SUV' | 'D-SUV' | 'MPV';
export type BodyType = 'Utilitario' | 'Compacto' | 'Berlina' | 'Familiar' | 'SUV' | 'Monovolumen';

export interface TcoInputs {
  consumption_per_100km: number;
  energy_unit: 'L' | 'kWh' | 'kg';
  annual_insurance_est_eur: number;
  annual_maintenance_est_eur: number;
  annual_tires_wear_est_eur: number;
  depreciation_3yr_pct: number;
  depreciation_5yr_pct: number;
}

export interface TechnicalSpecs {
  powertrain_label?: string;
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  trunk_front_l?: number;
  trunk_rear_l?: number;
  battery_kwh?: number | null;
  charge_10_80_min?: number | null;
  battery_type?: string | null;
  warranty_years?: number | null;
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  generation: string;
  segment: Segment;
  body_type: BodyType;
  availability_status: AvailabilityStatus;
  expected_release_window: string | null;
  confidence_level: ConfidenceLevel;
  replaces_model_id: string | null;
  environmental_badge: EnvironmentalBadge;
  powertrains: PowertrainType[];
  price_range_eur: {
    min: number | null;
    max: number | null;
  };
  seats: number;
  trunk_liters: number;
  power_hp_range: [number, number];
  wRange_km: number | null;
  estimated_highway_range_km: number | null;
  tco_inputs: TcoInputs;
  specs?: TechnicalSpecs;
  scores: {
    reliability: number;
    dynamism: number;
    comfort: number;
    tech: number;
    resale_value: number;
  };
  pros: string[];
  cons: string[];
  release_notes?: string;
  image_url: string;
  source_urls: string[];
  last_verified_at: string;
}

export interface UserPreferences {
  maxBudget: number;
  includeIncentives: boolean;
  annualKm: number;
  highwayPct: number;
  minSeats: number;
  minTrunk: number;
  minHp: number;
  minRangeKm: number;
  brandFilter: string;
  bodyTypeFilter: BodyType | 'ANY';
  requiredBadge: EnvironmentalBadge | 'ANY';
  preferredPowertrains: PowertrainType[];
  hasHomeCharging: boolean;
  weights: {
    tco: number;
    reliability: number;
    range: number;
    dynamism: number;
    comfort: number;
    tech: number;
    resale: number;
  };
}

export interface RecommendationResult {
  vehicle: Vehicle;
  matchScore: number;
  reasons: string[];
  tradeoffs: string[];
  successor2027?: Vehicle;
  estimatedTco3Yr: number;
}