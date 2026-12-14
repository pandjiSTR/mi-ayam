import type { DeliveryConfig } from '@/lib/schema';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isValidIndonesiaCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -11.5 &&
    lat <= 6.5 &&
    lng >= 94 &&
    lng <= 141.5
  );
}

export function effectiveDistanceKm(straightKm: number, correction: number): number {
  return Math.round(straightKm * correction * 100) / 100;
}

export function parseCoordsFromInput(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match @lat,lng or q=lat,lng or ll=lat,lng or bare "lat, lng"
  const match = trimmed.match(/(?:@|[?&](?:q|ll|query)=|^|\s)(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  if (!match) return null;

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  return isValidIndonesiaCoord(lat, lng) ? { lat, lng } : null;
}

export type DeliveryQuote =
  | { available: true; price: number; distanceKm: number; tierUpToKm: number }
  | { available: false; reason: 'invalid' | 'out_of_radius'; distanceKm?: number };

export function quoteDelivery(params: {
  storeLocation: { lat: number; lng: number };
  customerLat: unknown;
  customerLng: unknown;
  deliveryConfig: DeliveryConfig;
}): DeliveryQuote {
  const { storeLocation, customerLat, customerLng, deliveryConfig } = params;
  if (
    typeof customerLat !== 'number' ||
    typeof customerLng !== 'number' ||
    !isValidIndonesiaCoord(customerLat, customerLng)
  ) {
    return { available: false, reason: 'invalid' };
  }

  const straight = haversineKm(storeLocation.lat, storeLocation.lng, customerLat, customerLng);
  const distanceKm = effectiveDistanceKm(straight, deliveryConfig.correction);
  if (distanceKm > deliveryConfig.maxRadiusKm) {
    return { available: false, reason: 'out_of_radius', distanceKm };
  }

  const sortedTiers = [...deliveryConfig.tiers].sort((a, b) => a.upToKm - b.upToKm);
  const hit = sortedTiers.find((t) => distanceKm <= t.upToKm);
  if (!hit) {
    return { available: false, reason: 'out_of_radius', distanceKm };
  }

  return {
    available: true,
    price: hit.price,
    distanceKm,
    tierUpToKm: hit.upToKm,
  };
}
