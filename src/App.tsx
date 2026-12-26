import React, { useMemo, useState } from 'react';
import vehiclesData from './data/vehicles.json';
import { UserPreferences, Vehicle } from './types/vehicle';
import { recommendVehicles } from './lib/engine';
import { calculateTCO } from './lib/tco';
import { RecommendationCard } from './components/RecommendationCard';
import { Car, SlidersHorizontal, ArrowRightLeft, Info } from 'lucide-react';

const DEFAULT_PREFS: UserPreferences = {
  maxBudget: 35000,
  includeIncentives: true,
  annualKm: 15000,
  highwayPct: 50,
  minSeats: 5,
  minTrunk: 320,
  requiredBadge: 'ECO',
  preferredPowertrains: [],
  hasHomeCharging: true,
  weights: { tco: 8, reliability: 9, range: 7, dynamism: 5, comfort: 7, tech: 6, resale: 8 },
};

export function App() {
  const [tab, setTab] = useState<'wizard' | 'catalog' | 'compare'>('wizard');
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'on_sale' | 'expected_2027'>('all');

  const vehicles = vehiclesData as Vehicle[];
  const recommendations = useMemo(() => recommendVehicles(vehicles, prefs), [vehicles, prefs]);

  const filteredCatalog = useMemo(
    () =>
      statusFilter === 'all'
        ? recommendations
        : recommendations.filter((r) => r.vehicle.availability_status === statusFilter),
    [recommendations, statusFilter]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-xl tracking-tight">
            <Car className="w-6 h-6 text-indigo-600" />
            <span>Auto<span className="text-indigo-600">Brújula</span></span>
            <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 ml-1">
              España 2026–2027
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
        {tab === 'wizard' && (
          <div className="grid lg:grid-cols-12 gap-8">
            <aside className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 h-fit space-y-5">
              <h2 className="text-lg font-bold">Ajusta tus prioridades</h2>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">
                  Presupuesto máximo: {prefs.maxBudget.toLocaleString('es-ES')} €
                </label>
                <input
                  type="range"
                  min={15000}
                  max={75000}
                  step={1000}
                  value={prefs.maxBudget}
                  onChange={(e) => setPrefs({ ...prefs, maxBudget: Number(e.target.value) })}
                  className="w-full accent-indigo-600 mt-1"
                />
                <label className="flex items-center gap-2 text-xs text-slate-600 mt-2">
                  <input
                    type="checkbox"
                    checked={prefs.includeIncentives}
                    onChange={(e) => setPrefs({ ...prefs, includeIncentives: e.target.checked })}
                  />
                  Incluir ayudas públicas aplicables (etiqueta 0)
                </label>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">
                  Kilómetros al año: {prefs.annualKm.toLocaleString('es-ES')} km
                </label>
                <input
                  type="range"
                  min={5000}
                  max={40000}
                  step={1000}
                  value={prefs.annualKm}
                  onChange={(e) => setPrefs({ ...prefs, annualKm: Number(e.target.value) })}
                  className="w-full accent-indigo-600 mt-1"
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span>¿Carga doméstica?</span>
                <input
                  type="checkbox"
                  checked={prefs.hasHomeCharging}
                  onChange={(e) => setPrefs({ ...prefs, hasHomeCharging: e.target.checked })}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">Etiqueta mínima</label>
                <select
                  value={prefs.requiredBadge}
                  onChange={(e) => setPrefs({ ...prefs, requiredBadge: e.target.value as any })}
                  className="w-full mt-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="ANY">Indiferente</option>
                  <option value="C">C</option>
                  <option value="ECO">ECO</option>
                  <option value="0">0 Emisiones</option>
                </select>
              </div>
            </aside>

            <section className="lg:col-span-8 space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-extrabold">Tus mejores opciones</h1>
                <div className="flex gap-1 bg-white p-1 rounded-lg border border-slate-200 text-xs font-semibold">
                  {[
                    { id: 'all', label: 'Todos' },
                    { id: 'on_sale', label: 'A la venta' },
                    { id: 'expected_2027', label: '2027' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setStatusFilter(f.id as any)}
                      className={`px-2.5 py-1 rounded ${
                        statusFilter === f.id ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {filteredCatalog.map((res) => (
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

        {tab === 'catalog' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendations.map((res) => (
              <RecommendationCard
                key={res.vehicle.id}
                result={res}
                onSelect={() => setSelected(res.vehicle)}
                onCompare={() => toggleCompare(res.vehicle.id)}
                isCompared={compareIds.includes(res.vehicle.id)}
              />
            ))}
          </div>
        )}

        {tab === 'compare' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto p-6">
            {compareIds.length === 0 ? (
              <p className="text-slate-500 text-center py-12">
                Selecciona hasta 4 vehículos desde el recomendador o el catálogo para compararlos lado a lado.
              </p>
            ) : (
              <table className="w-full text-left text-sm min-w-[600px]">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 font-semibold text-slate-500">Característica</th>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return (
                        <th key={id} className="py-3 px-4 font-bold text-slate-900">
                          {v.brand} {v.model}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">Estado</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <td key={id} className="py-3 px-4">{v.availability_status}</td>;
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">Precio desde</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return (
                        <td key={id} className="py-3 px-4">
                          {v.price_range_eur.min?.toLocaleString('es-ES') ?? 'Por confirmar'} €
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">Etiqueta</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <td key={id} className="py-3 px-4 font-bold">{v.environmental_badge}</td>;
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">TCO 3 años est.</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      const tco = calculateTCO(v, 3, prefs.annualKm, prefs.hasHomeCharging);
                      return (
                        <td key={id} className="py-3 px-4 font-bold text-indigo-600">
                          {tco.total.toLocaleString('es-ES')} €
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-600">Maletero</td>
                    {compareIds.map((id) => {
                      const v = vehicles.find((x) => x.id === id)!;
                      return <td key={id} className="py-3 px-4">{v.trunk_liters} L</td>;
                    })}
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs font-bold uppercase text-indigo-600">{selected.brand}</p>
                <h2 className="text-2xl font-extrabold">{selected.model}</h2>
                <p className="text-xs text-slate-500">
                  Verificado el {selected.last_verified_at} · Confianza: {selected.confidence_level}
                </p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-800 font-bold">
                ✕
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl">
              <div><strong>Pros:</strong> {selected.pros.join('; ')}</div>
              <div><strong>Contras:</strong> {selected.cons.join('; ')}</div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Info className="w-4 h-4" />
              <span>
                Fuentes:{' '}
                {selected.source_urls.map((u, i) => (
                  <a key={i} href={u} target="_blank" rel="noreferrer" className="underline text-indigo-600 mr-2">
                    Fuente {i + 1}
                  </a>
                ))}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
