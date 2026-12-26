import React from 'react';
import { RecommendationResult } from '../types/vehicle';
import { ArrowRightLeft, Bell, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

interface Props {
  result: RecommendationResult;
  onSelect: () => void;
  onCompare: () => void;
  isCompared: boolean;
}

export const RecommendationCard: React.FC<Props> = ({
  result,
  onSelect,
  onCompare,
  isCompared,
}) => {
  const { vehicle, matchScore, reasons, tradeoffs, successor2027, estimatedTco3Yr } = result;
  const alertsUrl = import.meta.env.VITE_ALERTS_FORM_URL || '#';

  const statusBadge = {
    on_sale: { label: 'A la venta', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    imminent: { label: 'Inminente', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    expected_2027: {
      label: `Previsto ${vehicle.expected_release_window || '2027'}`,
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
  }[vehicle.availability_status];

  return (
    <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <div className="relative h-44 bg-slate-100">
        <img
          src={vehicle.image_url}
          alt={`${vehicle.brand} ${vehicle.model}`}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex gap-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${statusBadge.cls}`}>
            {statusBadge.label}
          </span>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-900 text-white">
            Etiqueta {vehicle.environmental_badge}
          </span>
        </div>
        <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm text-center">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Match</div>
          <div className="text-lg font-extrabold text-slate-900 leading-none">{matchScore}%</div>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col gap-3">
        <div>
          <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
            {vehicle.brand} · {vehicle.segment}
          </p>
          <h3 className="text-lg font-bold text-slate-900">{vehicle.model}</h3>
          <p className="text-sm text-slate-600">
            {vehicle.price_range_eur.min
              ? `Desde ${vehicle.price_range_eur.min.toLocaleString('es-ES')} €`
              : 'Precio por confirmar'}
            {' · '}TCO 3 años est.: <strong>{estimatedTco3Yr.toLocaleString('es-ES')} €</strong>
          </p>
        </div>

        <ul className="space-y-1.5 text-sm">
          {reasons.map((r, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{r}</span>
            </li>
          ))}
          {tradeoffs.map((t, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-500">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{t}</span>
            </li>
          ))}
        </ul>

        {successor2027 && (
          <div className="mt-1 p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900 flex gap-2 items-start">
            <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <strong>¿Comprar hoy o esperar a 2027?</strong> En{' '}
              {successor2027.expected_release_window} está previsto el{' '}
              <span className="font-semibold">
                {successor2027.brand} {successor2027.model}
              </span>{' '}
              ({successor2027.powertrains.join('/')}). Sujeto a cambios.
            </div>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            onClick={onSelect}
            className="text-sm font-semibold text-slate-900 hover:text-indigo-600 transition-colors"
          >
            Ver ficha completa
          </button>

          <div className="flex items-center gap-2">
            {vehicle.availability_status === 'expected_2027' && (
              <a
                href={`${alertsUrl}?model=${encodeURIComponent(vehicle.id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              >
                <Bell className="w-3.5 h-3.5" /> Avísame
              </a>
            )}
            <button
              onClick={onCompare}
              className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors ${
                isCompared
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" /> {isCompared ? 'Añadido' : 'Comparar'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
