import fs from 'node:fs';
import path from 'node:path';

const dataPath = path.resolve('src/data/vehicles.json');
const vehicles = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

const ids = new Set();
let errors = 0;

for (const v of vehicles) {
  if (!v.id || ids.has(v.id)) {
    console.error(`❌ ID duplicado o ausente: ${v.id}`);
    errors++;
  }
  ids.add(v.id);

  if (!['on_sale', 'imminent', 'expected_2027'].includes(v.availability_status)) {
    console.error(`❌ Estado inválido en ${v.id}: ${v.availability_status}`);
    errors++;
  }

  if (!Array.isArray(v.source_urls) || v.source_urls.length === 0) {
    console.error(`❌ Faltan source_urls en ${v.id}`);
    errors++;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.last_verified_at)) {
    console.error(`❌ Fecha last_verified_at inválida en ${v.id}: ${v.last_verified_at}`);
    errors++;
  }

  if (v.price_range_eur.min !== null && v.price_range_eur.max !== null) {
    if (v.price_range_eur.min > v.price_range_eur.max) {
      console.error(`❌ Rango de precios invertido en ${v.id}`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`\nValidación fallida con ${errors} error(es).`);
  process.exit(1);
}

console.log(`✅ Catálogo válido: ${vehicles.length} vehículos verificados.`);
