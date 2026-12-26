import React, { useMemo, useState } from 'react';
import vehiclesData from './data/vehicles.json';
import { BodyType, PowertrainType, UserPreferences, Vehicle } from './types/vehicle';
import { recommendVehicles } from './lib/engine';
import { calculateTCO } from './lib/tco';
import { RecommendationCard } from './components/RecommendationCard';
import { VehicleVisual } from './components/VehicleVisual';
import { Car, SlidersHorizontal, ArrowRightLeft, Search, RotateCcw } from 'lucide-react';

const DEFAULT_PREFS: UserPreferences = {
  maxBudget: 110000,
  includeIncentives: false,
  annualKm: 15000,
  highwayPct: 50,
  minSeats: 4,
  minTrunk: 0,
  minHp: 0,
  minRangeKm: 0,
  brandFilter: 'ALL',
  bodyTypeFilter: 'ANY',
  requiredBadge: 'ANY',
  preferredPowertrains: [],
  hasHomeCharging: true,
  weights: { tco: 8, reliability: 9, range: 7, dynamism: 5, comfort: 7, tech: 6, resale: 8 },
};

const ALL_POWERTRAINS: PowertrainType[] = ['EV', 'PHEV', 'HEV', 'Gasolina', 'Diésel'];

export function App() {
  const [tab, setTab] = useState<'wizard' | 'catalog' | 'compare'>('wizard');
  const [minLengthM, setMinLengthM] = useState<number>(2.5);
  const [maxLengthM, setMaxLengthM] = useState<number>(6.0);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'price_asc' | 'hp_desc' | 'trunk_desc' | 'tco_asc'>('match');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'on_sale' | 'expected_2027'>('all');

  const vehicles = vehiclesData as Vehicle[];
  const brands = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.brand))).sort((a, b) => a.localeCompare(b, 'es')),
    [vehicles]
  );

  const recommendations = useMemo(() => recommendVehicles(vehicles, prefs), [vehicles, prefs]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = recommendations.filter((r) => {
      const len = r.vehicle?.specs?.length_mm;
      if (typeof len === "number" && (len < minLengthM * 1000 || len > maxLengthM * 1000)) return false;
      const v = r.vehicle;
      if (statusFilter !== 'all' && v.availability_status !== statusFilter) return false;
      if (prefs.brandFilter !== 'ALL' && v.brand !== prefs.brandFilter) return false;
      if (prefs.bodyTypeFilter !== 'ANY' && v.body_type !== prefs.bodyTypeFilter) return false;
      if (v.seats < prefs.minSeats) return false;
      if (v.trunk_liters < prefs.minTrunk) return false;
      if (v.power_hp_range[0] < prefs.minHp) return false;
      if (prefs.minRangeKm > 0 && (v.wRange_km ?? 0) < prefs.minRangeKm) return false;
      if (v.price_range_eur.min && v.price_range_eur.min > prefs.maxBudget) return false;
      if (prefs.preferredPowertrains.length > 0 && !v.powertrains.some((p) => prefs.preferredPowertrains.includes(p))) {
        return false;
      }
      if (q) {
        const hay = `${v.brand} ${v.model} ${v.specs?.powertrain_label ?? ''} ${v.body_type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return (a.vehicle.price_range_eur.min ?? 9e9) - (b.vehicle.price_range_eur.min ?? 9e9);
      if (sortBy === 'hp_desc') return b.vehicle.power_hp_range[0] - a.vehicle.power_hp_range[0];
      if (sortBy === 'trunk_desc') return b.vehicle.trunk_liters - a.vehicle.trunk_liters;
      return b.matchScore - a.matchScore;
    });
  }, [recommendations, statusFilter, prefs, searchQuery, sortBy, minLengthM, maxLengthM]);

  const togglePowertrain = (pt: PowertrainType) => {
    setPrefs((prev) => ({
      ...prev,
      preferredPowertrains: prev.preferredPowertrains.includes(pt)
        ? prev.preferredPowertrains.filter((x) => x !== pt)
        : [...prev.preferredPowertrains, pt],
    }));
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };


  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-xl tracking-tight">
            <Car className="w-6 h-6 text-indigo-600" />
            <span>Auto<span className="text-indigo-600">Brújula</span></span>
            <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 ml-1">
              {vehicles.length} versiones · ES 2026
            </span>
          </div>
          <nav className="flex items-center gap-1 sm:gap-2">
            {[
              { id: 'wizard', label: 'Recomendador', icon: SlidersHorizontal },
              { id: 'catalog', label: 'Catálogo', icon: Car },
              { id: 'compare', label: `Comparar (${compareIds.length}/4)`, icon: ArrowRightLeft },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id as any)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  tab === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {tab === 'compare' ? (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto p-6">
            {compareIds.length === 0 ? (
              <p className="text-slate-500 text-center py-12">
                Selecciona hasta 4 vehículos para compararlos lado a lado.
              </p>
            ) : (
              <table className="w-full text-left text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 font-semibold text-slate-500">Dato</th>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <th key={id} className="py-3 px-4 font-bold text-slate-900">{v.brand} {v.model}</th>;
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">PVP orientativo</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <td key={id} className="py-3 px-4">{v.price_range_eur.min?.toLocaleString('es-ES') ?? '—'} €</td>;
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">Potencia</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <td key={id} className="py-3 px-4">{v.power_hp_range[0]} CV</td>;
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">Maletero total / Plazas</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <td key={id} className="py-3 px-4">{v.trunk_liters} L · {v.seats} plazas</td>;
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">WLTP / Batería</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return (
                        <td key={id} className="py-3 px-4">
                          {v.wRange_km ? `${v.wRange_km} km` : '—'} · {v.specs?.battery_kwh ? `${v.specs.battery_kwh} kWh` : '—'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      const tco = calculateTCO(v, 3, prefs.annualKm, prefs.hasHomeCharging);
                      return <td key={id} className="py-3 px-4 font-bold text-indigo-600">{tco.total.toLocaleString('es-ES')} €</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-8">
            <aside className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 h-fit space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Filtros y prioridades</h2>
                <button
                  onClick={() => { setPrefs(DEFAULT_PREFS); setSearchQuery(''); setStatusFilter('all'); setMinLengthM(2.5); setMaxLengthM(6.0); }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar marca, modelo o versión..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Marca</label>
                  <select
                    value={prefs.brandFilter}
                    onChange={(e) => setPrefs({ ...prefs, brandFilter: e.target.value })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  >
                    <option value="ALL">Todas</option>
                    {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Carrocería</label>
                  <select
                    value={prefs.bodyTypeFilter}
                    onChange={(e) => setPrefs({ ...prefs, bodyTypeFilter: e.target.value as BodyType | 'ANY' })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  >
                    <option value="ANY">Todas</option>
                    <option value="SUV">SUV</option>
                    <option value="Compacto">Compacto</option>
                    <option value="Utilitario">Utilitario</option>
                    <option value="Berlina">Berlina</option>
                    <option value="Familiar">Familiar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">Motorización</label>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {ALL_POWERTRAINS.map((pt) => {
                    const active = prefs.preferredPowertrains.includes(pt);
                    return (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => togglePowertrain(pt)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                          active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {pt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <span>Longitud (m)</span>
                  <span className="tabular-nums text-slate-900">
                    {minLengthM.toFixed(2).replace('.', ',')} m – {maxLengthM.toFixed(2).replace('.', ',')} m
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-[11px] text-slate-600">
                    <span>Mínima</span>
                    <input
                      type="range" min={2.5} max={6.0} step={0.05} value={minLengthM}
                      onChange={(e) => setMinLengthM(Math.min(Number(e.target.value), maxLengthM))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] text-slate-600">
                    <span>Máxima</span>
                    <input
                      type="range" min={2.5} max={6.0} step={0.05} value={maxLengthM}
                      onChange={(e) => setMaxLengthM(Math.max(Number(e.target.value), minLengthM))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">
                  PVP MÁXIMO: {prefs.maxBudget.toLocaleString('es-ES')} €
                </label>
                <input
                  type="range" min={15000} max={110000} step={1000} value={prefs.maxBudget}
                  onChange={(e) => setPrefs({ ...prefs, maxBudget: Number(e.target.value) })}
                  className="w-full accent-indigo-600 mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Potencia mín. (CV)</label>
                  <input
                    type="number" min={0} max={600} step={10} value={prefs.minHp}
                    onChange={(e) => setPrefs({ ...prefs, minHp: Number(e.target.value) || 0 })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Maletero mín. (L)</label>
                  <input
                    type="number" min={0} max={1000} step={25} value={prefs.minTrunk}
                    onChange={(e) => setPrefs({ ...prefs, minTrunk: Number(e.target.value) || 0 })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">WLTP mín. (km)</label>
                  <input
                    type="number" min={0} max={800} step={25} value={prefs.minRangeKm}
                    onChange={(e) => setPrefs({ ...prefs, minRangeKm: Number(e.target.value) || 0 })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Plazas mín.</label>
                  <select
                    value={prefs.minSeats}
                    onChange={(e) => setPrefs({ ...prefs, minSeats: Number(e.target.value) })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  >
                    <option value={4}>4+</option>
                    <option value={5}>5+</option>
                    <option value={7}>7 plazas</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Etiqueta mín.</label>
                  <select
                    value={prefs.requiredBadge}
                    onChange={(e) => setPrefs({ ...prefs, requiredBadge: e.target.value as any })}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  >
                    <option value="ANY">Cualquiera</option>
                    <option value="C">C</option>
                    <option value="ECO">ECO</option>
                    <option value="0">0 Emisiones</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 uppercase">Ordenar por</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full mt-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  >
                    <option value="match">Match</option>
                    <option value="price_asc">PVP menor</option>
                    <option value="hp_desc">Más CV</option>
                    <option value="trunk_desc">Más maletero</option>
                  </select>
                </div>
              </div>
            </aside>

            <section className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-extrabold">
                  {filteredList.length} resultados
                </h1>
                <div className="flex gap-1 bg-white p-1 rounded-lg border border-slate-200 text-xs font-semibold">
                  {[
                    { id: 'all', label: 'Todos' },
                    { id: 'on_sale', label: 'A la venta' },
                    { id: 'expected_2027', label: '2027' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setStatusFilter(f.id as any)}
                      className={`px-2.5 py-1 rounded ${statusFilter === f.id ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {filteredList.map((res) => (
                  <RecommendationCard
                    key={res.vehicle.id}
                    result={res}
                    onSelect={() => setSelected(res.vehicle)}
                    onCompare={() => toggleCompare(res.vehicle.id)}
                    isCompared={compareIds.includes(res.vehicle.id)}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-indigo-600">
                  {selected.brand} · Etiqueta {selected.environmental_badge}
                </p>
                <h2 className="text-2xl font-extrabold">{selected.model}</h2>
                <p className="text-sm text-slate-600">
                  PVP orientativo: <strong>{selected.price_range_eur.min?.toLocaleString('es-ES') ?? '—'} €</strong>
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-800 font-bold text-lg">
                ✕
              </button>
            </div>

            <VehicleVisual vehicle={selected} className="h-36 rounded-xl" />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {[
                ['Motorización', selected.specs?.powertrain_label || selected.powertrains.join('/')],
                ['Potencia', `${selected.power_hp_range[0]} CV`],
                ['Plazas', `${selected.seats}`],
                ['Maletero total', `${selected.trunk_liters} L`],
                ['Maletero trasero', `${selected.specs?.trunk_rear_l ?? selected.trunk_liters} L`],
                ['Maletero delantero', `${selected.specs?.trunk_front_l ?? 0} L`],
                ['Dimensiones (L\u00d7A\u00d7H, m)', (() => { const sp = selected.specs; const vals = [sp?.length_mm, sp?.width_mm, sp?.height_mm]; if (!sp || !vals.every((v): v is number => typeof v === "number" && v > 0)) return "\u2014"; return vals.map((v) => (v / 1000).toFixed(2).replace(".", ",")).join(" \u00d7 ") + " m"; })()],
                ['Consumo WLTP', `${selected.tco_inputs.consumption_per_100km} ${selected.tco_inputs.energy_unit}/100km`],
                ['Autonomía WLTP', selected.wRange_km ? `${selected.wRange_km} km` : '—'],
                ['Autopista est.', selected.estimated_highway_range_km ? `${selected.estimated_highway_range_km} km` : '—'],
                ['Batería', selected.specs?.battery_kwh ? `${selected.specs.battery_kwh} kWh (${selected.specs.battery_type || '—'})` : '—'],
                ['Carga 10–80%', selected.specs?.charge_10_80_min ? `${selected.specs.charge_10_80_min} min` : '—'],
                ['Garantía', `${selected.specs?.warranty_years ?? '—'} años`],
              ].map(([label, val]) => (
                <div key={String(label)} className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[11px] uppercase font-semibold text-slate-500">{label}</div>
                  <div className="font-bold text-slate-900 mt-0.5">{val}</div>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl">
              <div><strong>Pros:</strong> {selected.pros.join('; ')}</div>
              <div><strong>Contras:</strong> {selected.cons.length ? selected.cons.join('; ') : 'Sin avisos registrados'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;