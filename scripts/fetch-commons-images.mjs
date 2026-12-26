import fs from 'node:fs';
import path from 'node:path';

const vehicles = JSON.parse(fs.readFileSync(path.resolve('src/data/vehicles.json'), 'utf-8'));
const outPath = path.resolve('src/data/image-overrides.json');
const overrides = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf-8')) : {};

const models = Array.from(new Set(vehicles.map((v) => `${v.brand} ${v.model.split(' (')[0]}`)));

for (const query of models) {
  const key = query.toLowerCase();
  if (overrides[key]) continue;

  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=1&gsrsearch=${encodeURIComponent(query + ' car')}&prop=imageinfo&iiprop=url`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'AutoBrujula/1.0' } });
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    const imgUrl = pages[0]?.imageinfo?.[0]?.url;
    if (imgUrl && /\.(jpe?g|png|webp)$/i.test(imgUrl)) {
      overrides[key] = imgUrl;
    }
  } catch {
    // Si falla una consulta, se deja sin entrada y usa la silueta
  }
}

fs.writeFileSync(outPath, JSON.stringify(overrides, null, 2), 'utf-8');
console.log(`Guardadas ${Object.keys(overrides).length} URLs en ${outPath}`);
