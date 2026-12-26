import React, { useState } from 'react';
import { Vehicle } from '../types/vehicle';

interface Props {
  vehicle: Vehicle;
  className?: string;
}

function BodySilhouette({ bodyType }: { bodyType: Vehicle['body_type'] }) {
  const isSuv = bodyType === 'SUV' || bodyType === 'Monovolumen';
  const isWagon = bodyType === 'Familiar';
  const roofY = isSuv ? 34 : isWagon ? 38 : 42;
  const roofStart = isSuv ? 56 : isWagon ? 52 : 62;
  const roofEnd = isWagon ? 176 : 162;

  return (
    <svg viewBox="0 0 240 96" className="w-44 h-20 text-slate-800/80" aria-hidden="true">
      <path
        d={`M26 68 L36 52 L${roofStart} ${roofY} L${roofEnd} ${roofY} L198 54 L214 58 L214 68 Z`}
        fill="currentColor"
        opacity="0.14"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="66" cy="70" r="12" fill="#ffffff" stroke="currentColor" strokeWidth="3" />
      <circle cx="176" cy="70" r="12" fill="#ffffff" stroke="currentColor" strokeWidth="3" />
      <line x1="18" y1="84" x2="222" y2="84" stroke="currentColor" strokeWidth="1.5" opacity="0.25" />
    </svg>
  );
}

export const VehicleVisual: React.FC<Props> = ({ vehicle, className = 'h-44' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hasCustomImage =
    Boolean(vehicle.image_url) &&
    !vehicle.image_url.includes('unsplash.com') &&
    !imgFailed;

  if (hasCustomImage) {
    return (
      <img
        src={vehicle.image_url}
        alt={`${vehicle.brand} ${vehicle.model}`}
        className={`w-full object-cover bg-slate-100 ${className}`}
        loading="lazy"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <div
      className={`w-full bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/70 flex flex-col items-center justify-center px-4 select-none ${className}`}
    >
      <BodySilhouette bodyType={vehicle.body_type} />
      <div className="text-[11px] font-semibold text-slate-500 tracking-wide">
        {vehicle.brand} · {vehicle.body_type}
      </div>
    </div>
  );
};