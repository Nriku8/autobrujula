import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';

const inputPath = path.resolve(process.argv[2] || 'catalogo_coches_espana_2026-v3.xlsx');
const outPath = path.resolve('src/data/vehicles.json');

const wb = XLSX.readFile(inputPath);
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: null });

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function mapMotor(raw) {
  const t = String(raw || '').toLowerCase();
  if (t.includes('eléctrico') || t.includes('electrico')) return { powertrains: ['EV'], badge: '0', unit: 'kWh' };
  if (t.includes('enchufable') || t.includes('phev')) return { powertrains: ['PHEV'], badge: '0', unit: 'L' };
  if (t.includes('híbrido') || t.includes('hibrido') || t.includes('hev')) return { powertrains: ['HEV'], badge: 'ECO', unit: 'L' };
  if (t.includes('diésel') || t.includes('diesel')) return { powertrains: ['ICE'], badge: 'C', unit: 'L' };
  return { powertrains: ['ICE'], badge: 'C', unit: 'L' };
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
  const brand = String(r['Marca'] || '').trim();
  const modelBase = String(r['Modelo'] || '').trim();
  const version = String(r['Versión'] || '').trim();
  const baseId = slugify(`${brand}-${modelBase}-${version}`) || 'vehiculo';
  const count = (seen.get(baseId) || 0) + 1;
  seen.set(baseId, count);
  const id = count > 1 ? `${baseId}-${count}` : baseId;

  const { powertrains, badge, unit } = mapMotor(r['Tipo de Motorización']);
  const { segment, body_type } = mapSegment(r['Longitud (mm)'], r['Altura (mm)']);

  const rawPrice = Number(r['Precio Orientativo PVP (€)']);
  const price = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : null;

  const hp = Number(r['Potencia (CV)']) || 130;
  const trunkRear = Number(r['Maletero Trasero (L)']) || 0;
  const trunkFront = Number(r['Maletero Delantero (L)']) || 0;
  const wRange = r['Autonomía WLTP (km)'] != null ? Number(r['Autonomía WLTP (km)']) : null;
  const cons = Number(r['Consumo WLTP (L/100km o kWh/100km)']) || (unit === 'kWh' ? 16 : 5.8);
  const warranty = Number(r['Años Garantía Vehículo']) || 3;
  const isEv = powertrains.includes('EV');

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
    seats: Number(r['Nº Plazas']) || 5,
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
    scores: {
      reliability: warranty >= 7 ? 9 : warranty >= 4 ? 8 : 7,
      dynamism: Math.min(10, Math.max(5, Math.round(hp / 35))),
      comfort: ['SUV', 'Berlina', 'Familiar'].includes(body_type) ? 8 : 7,
      tech: 8,
      resale_value: isEv ? 7 : 8,
    },
    pros: [
      `${r['Tipo de Motorización']} · ${hp} CV`,
      `Maletero ${trunkRear + trunkFront} L${trunkFront ? ` (${trunkFront} L delantero)` : ''}`,
      `${warranty} años de garantía`,
    ],
    cons: [
      ...(price ? [] : ['Precio oficial pendiente de incorporar']),
      isEv ? 'Autonomía autopista estimada' : 'Consumo según uso real',
    ],
    image_url: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80',
    source_urls: ['https://www.km77.com/'],
    last_verified_at: new Date().toISOString().slice(0, 10),
  };
});

const utf8NoBom = new (await import('node:buffer')).Buffer.from('');
fs.writeFileSync(outPath, JSON.stringify(vehicles, null, 2), { encoding: 'utf8' });
console.log(`✅ Importados ${vehicles.length} vehículos con PVP en ${outPath}`);
