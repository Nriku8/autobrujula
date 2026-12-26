import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';

const inputPath = path.resolve(process.argv[2] || 'catalogo_coches_espana_2026-v3.xlsx');
const outPath = path.resolve('src/data/vehicles.json');
const overridesPath = path.resolve('src/data/image-overrides.json');

const overrides = fs.existsSync(overridesPath)
  ? JSON.parse(fs.readFileSync(overridesPath, 'utf-8'))
  : {};

const wb = XLSX.readFile(inputPath);
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: null });

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const getField = (row, ...candidates) => {
  const keys = Object.keys(row);
  for (const c of candidates) {
    if (c in row && row[c] !== null && row[c] !== '') return row[c];
    const target = c.toLowerCase().trim();
    const match = keys.find((k) => k.toLowerCase().trim() === target);
    if (match && row[match] !== null && row[match] !== '') return row[match];
  }
  return null;
};

const numOrNull = (val) => {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(',', '.').replace(/[^\d.-]/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
};

function mapMotor(raw) {
  const t = String(raw || '').toLowerCase();
  if (t.includes('eléctrico') || t.includes('electrico')) return { powertrains: ['EV'], badge: '0', unit: 'kWh' };
  if (t.includes('enchufable') || t.includes('phev')) return { powertrains: ['PHEV'], badge: '0', unit: 'L' };
  if (t.includes('híbrido') || t.includes('hibrido') || t.includes('hev')) return { powertrains: ['HEV'], badge: 'ECO', unit: 'L' };
  if (t.includes('diésel') || t.includes('diesel')) return { powertrains: ['Diésel'], badge: 'C', unit: 'L' };
  return { powertrains: ['Gasolina'], badge: 'C', unit: 'L' };
}

function mapSegment(lengthMm, heightMm) {
  const l = Number(lengthMm) || 4300;
  const h = Number(heightMm) || 1500;
  const suv = h >= 1530;
  if (l < 4050) return { segment: suv ? 'B-SUV' : 'B', body_type: suv ? 'SUV' : 'Utilitario' };
  if (l < 4450) return { segment: suv ? 'B-SUV' : 'C', body_type: suv ? 'SUV' : 'Compacto' };
  if (l < 4700) return { segment: suv ? 'C-SUV' : 'D', body_type: suv ? 'SUV' : 'Berlina' };
  return { segment: suv ? 'D-SUV' : 'Familiar', body_type: suv ? 'SUV' : 'Familiar' };
}

const seen = new Map();
const vehicles = rows.map((r) => {
  const brand = String(getField(r, 'Marca') || '').trim();
  const modelBase = String(getField(r, 'Modelo') || '').trim();
  const version = String(getField(r, 'Versión', 'Version') || '').trim();
  const motorLabel = String(getField(r, 'Tipo de Motorización', 'Motorización') || '').trim();

  const baseId = slugify(`${brand}-${modelBase}-${version}`) || 'vehiculo';
  const count = (seen.get(baseId) || 0) + 1;
  seen.set(baseId, count);
  const id = count > 1 ? `${baseId}-${count}` : baseId;

  const { powertrains, badge, unit } = mapMotor(motorLabel);
  const lengthMm = numOrNull(getField(r, 'Longitud (mm)'));
  const widthMm = numOrNull(getField(r, 'Ancho (mm)'));
  const heightMm = numOrNull(getField(r, 'Altura (mm)'));
  const { segment, body_type } = mapSegment(lengthMm, heightMm);

  const rawPrice = numOrNull(getField(r, 'Precio Orientativo PVP (€)', 'Precio (€)'));
  const price = rawPrice && rawPrice > 0 ? Math.round(rawPrice) : null;

  const hp = numOrNull(getField(r, 'Potencia (CV)')) ?? 130;
  const trunkRear = numOrNull(getField(r, 'Maletero Trasero (L)')) ?? 0;
  const trunkFront = numOrNull(getField(r, 'Maletero Delantero (L)')) ?? 0;
  const wRange = numOrNull(getField(r, 'Autonomía WLTP (km)', 'Autonomia WLTP (km)'));
  const cons = numOrNull(getField(r, 'Consumo WLTP (L/100km o kWh/100km)')) ?? (unit === 'kWh' ? 16 : 5.8);
  const warranty = numOrNull(getField(r, 'Años Garantía Vehículo', 'Anos Garantia Vehiculo')) ?? 3;
  const batteryKwh = numOrNull(getField(r, 'Capacidad Batería (kWh)', 'Capacidad Bateria (kWh)'));
  const chargeMin = numOrNull(getField(r, 'Tiempo Carga 10-80% (min)'));
  const batteryTypeRaw = getField(r, 'Tipo Batería', 'Tipo Bateria');
  const batteryType = batteryTypeRaw ? String(batteryTypeRaw).trim() : null;
  const isEv = powertrains.includes('EV');

  const localImg = `images/cars/${id}.jpg`;
  const imageUrl = overrides[id] || (fs.existsSync(path.resolve('public', localImg)) ? `./${localImg}` : '');

  return {
    id,
    brand,
    model: version ? `${modelBase} (${version})` : modelBase,
    generation: '2026',
    segment,
    body_type,
    availability_status: 'on_sale',
    expected_release_window: null,
    confidence_level: 'confirmed',
    replaces_model_id: null,
    environmental_badge: badge,
    powertrains,
    price_range_eur: { min: price, max: price },
    seats: numOrNull(getField(r, 'Nº Plazas', 'Plazas')) ?? 5,
    trunk_liters: trunkRear + trunkFront,
    power_hp_range: [hp, hp],
    wRange_km: wRange,
    estimated_highway_range_km: isEv && wRange ? Math.round(wRange * 0.68) : isEv ? null : 650,
    tco_inputs: {
      consumption_per_100km: cons,
      energy_unit: unit,
      annual_insurance_est_eur: Math.round(500 + Math.max(0, hp - 120) * 2 + (isEv ? 120 : 0)),
      annual_maintenance_est_eur: isEv ? 190 : powertrains.includes('PHEV') ? 330 : 270,
      annual_tires_wear_est_eur: Math.round(200 + Math.max(0, hp - 130) * 1.1),
      depreciation_3yr_pct: isEv ? 38 : 32,
      depreciation_5yr_pct: isEv ? 54 : 47,
    },
    specs: {
      powertrain_label: motorLabel,
      length_mm: lengthMm,
      width_mm: widthMm,
      height_mm: heightMm,
      trunk_front_l: trunkFront,
      trunk_rear_l: trunkRear,
      battery_kwh: batteryKwh,
      charge_10_80_min: chargeMin,
      battery_type: batteryType,
      warranty_years: warranty,
    },
    scores: {
      reliability: warranty >= 7 ? 9 : warranty >= 4 ? 8 : 7,
      dynamism: Math.min(10, Math.max(5, Math.round(hp / 35))),
      comfort: ['SUV', 'Berlina', 'Familiar'].includes(body_type) ? 8 : 7,
      tech: 8,
      resale_value: isEv ? 7 : 8,
    },
    pros: [
      `${motorLabel} · ${hp} CV`,
      `Maletero ${trunkRear + trunkFront} L${trunkFront > 0 ? ` (${trunkFront} L delantero)` : ''}`,
      `${warranty} años de garantía`,
    ],
    cons: [
      ...(price ? [] : ['Precio oficial pendiente de incorporar']),
      isEv ? 'Autonomía autopista estimada' : 'Consumo según uso real',
    ],
    image_url: imageUrl,
    source_urls: ['https://www.km77.com/'],
    last_verified_at: new Date().toISOString().slice(0, 10),
  };
});

fs.writeFileSync(outPath, JSON.stringify(vehicles, null, 2), 'utf-8');
const withFrunk = vehicles.filter((v) => (v.specs?.trunk_front_l ?? 0) > 0).length;
console.log(`✅ Importados ${vehicles.length} vehículos (${withFrunk} con maletero delantero > 0 L).`);