import { RecommendationResult, UserPreferences, Vehicle } from '../types/vehicle';
import { calculateTCO } from './tco';

export function recommendVehicles(
  vehicles: Vehicle[],
  prefs: UserPreferences
): RecommendationResult[] {
  const successorMap = new Map<string, Vehicle>();
  vehicles.forEach((v) => {
    if (v.replaces_model_id && v.availability_status === 'expected_2027') {
      successorMap.set(v.replaces_model_id, v);
    }
  });

  const incentiveAmount = prefs.includeIncentives ? 4500 : 0;

  return vehicles
    .map((vehicle) => {
      let score = 50;
      const reasons: string[] = [];
      const tradeoffs: string[] = [];

      const baseMinPrice = vehicle.price_range_eur.min ?? 99999;
      const effectiveMinPrice =
        vehicle.environmental_badge === '0' ? Math.max(0, baseMinPrice - incentiveAmount) : baseMinPrice;

      if (effectiveMinPrice <= prefs.maxBudget) {
        score += 15;
        reasons.push(
          `Encaja en tu presupuesto (${effectiveMinPrice.toLocaleString('es-ES')} €${
            prefs.includeIncentives && vehicle.environmental_badge === '0' ? ' con ayudas' : ''
          }).`
        );
      } else if (effectiveMinPrice <= prefs.maxBudget * 1.15) {
        score -= 5;
        tradeoffs.push('Ligeramente por encima de tu presupuesto objetivo.');
      } else {
        score -= 35;
        tradeoffs.push('Excede significativamente tu presupuesto máximo.');
      }

      if (prefs.requiredBadge !== 'ANY') {
        const badgeOrder = { B: 1, C: 2, ECO: 3, '0': 4 };
        if (badgeOrder[vehicle.environmental_badge] >= badgeOrder[prefs.requiredBadge]) {
          score += 10;
          reasons.push(`Cumple con la etiqueta ${vehicle.environmental_badge} requerida.`);
        } else {
          score -= 25;
          tradeoffs.push(`Su etiqueta (${vehicle.environmental_badge}) es inferior a la solicitada.`);
        }
      }

      const matchesPowertrain =
        prefs.preferredPowertrains.length === 0 ||
        vehicle.powertrains.some((p) => prefs.preferredPowertrains.includes(p));

      if (matchesPowertrain) {
        score += 10;
      } else {
        score -= 12;
        tradeoffs.push(`Propulsión (${vehicle.powertrains.join('/')}) distinta a tu preferencia inicial.`);
      }

      if (vehicle.powertrains.includes('EV') && !prefs.hasHomeCharging && prefs.annualKm > 15000) {
        score -= 12;
        tradeoffs.push('Sin carga doméstica, un EV encarece tu coste/km y exige planificar paradas.');
      }

      if (vehicle.seats >= prefs.minSeats && vehicle.trunk_liters >= prefs.minTrunk) {
        score += 8;
      } else {
        score -= 15;
        if (vehicle.trunk_liters < prefs.minTrunk) {
          tradeoffs.push(`Maletero (${vehicle.trunk_liters} L) inferior a los ${prefs.minTrunk} L buscados.`);
        }
      }

      const tco3Yr = calculateTCO(vehicle, 3, prefs.annualKm, prefs.hasHomeCharging).total;
      const tcoBonus = Math.max(0, 10 - tco3Yr / 3000);
      const rangeScore = vehicle.estimated_highway_range_km
        ? Math.min(10, vehicle.estimated_highway_range_km / 60)
        : 7;

      const weightedSum =
        tcoBonus * prefs.weights.tco +
        vehicle.scores.reliability * prefs.weights.reliability +
        rangeScore * prefs.weights.range +
        vehicle.scores.dynamism * prefs.weights.dynamism +
        vehicle.scores.comfort * prefs.weights.comfort +
        vehicle.scores.tech * prefs.weights.tech +
        vehicle.scores.resale_value * prefs.weights.resale;

      const totalWeight = Object.values(prefs.weights).reduce((a, b) => a + b, 0) || 1;
      score += (weightedSum / (totalWeight * 10)) * 22;

      const matchScore = Math.max(0, Math.min(99, Math.round(score)));

      return {
        vehicle,
        matchScore,
        reasons: reasons.slice(0, 3),
        tradeoffs: tradeoffs.slice(0, 2),
        successor2027: successorMap.get(vehicle.id),
        estimatedTco3Yr: tco3Yr,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}
