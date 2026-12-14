import { describe, expect, it } from 'vitest';
import {
  effectiveDistanceKm,
  haversineKm,
  parseCoordsFromInput,
  quoteDelivery,
} from '@/lib/delivery';

const storeLocation = { lat: -7.8147, lng: 110.9255 }; // Wonogiri area
const deliveryConfig = {
  maxRadiusKm: 10,
  correction: 1.3,
  tiers: [
    { upToKm: 3, price: 5000 },
    { upToKm: 6, price: 10000 },
    { upToKm: 10, price: 15000 },
  ],
};

describe('delivery', () => {
  it('calculates haversine and corrected distance rounded to 2 decimals', () => {
    const straight = haversineKm(-7.8147, 110.9255, -7.8247, 110.9255);
    expect(straight).toBeCloseTo(1.11, 1);
    expect(effectiveDistanceKm(straight, 1.3)).toBeCloseTo(1.45, 1);
  });

  it('quotes matching delivery tier within maxRadiusKm', () => {
    const q = quoteDelivery({
      storeLocation,
      customerLat: -7.8247,
      customerLng: 110.9255,
      deliveryConfig,
    });
    expect(q.available).toBe(true);
    if (q.available) {
      expect(q.price).toBe(5000);
      expect(q.distanceKm).toBeLessThanOrEqual(3);
    }
  });

  it('blocks delivery beyond maxRadiusKm', () => {
    const q = quoteDelivery({
      storeLocation,
      customerLat: -7.56, // ~28km away
      customerLng: 110.82,
      deliveryConfig,
    });
    expect(q).toEqual({
      available: false,
      reason: 'out_of_radius',
      distanceKm: expect.any(Number),
    });
  });

  it('parses Google Maps URLs and raw lat,lng strings', () => {
    expect(parseCoordsFromInput('https://www.google.com/maps/@-7.8147,110.9255,17z')).toEqual({
      lat: -7.8147,
      lng: 110.9255,
    });
    expect(parseCoordsFromInput('https://maps.google.com/?q=-7.8200,110.9300')).toEqual({
      lat: -7.82,
      lng: 110.93,
    });
    expect(parseCoordsFromInput('-7.815, 110.926')).toEqual({ lat: -7.815, lng: 110.926 });
    expect(parseCoordsFromInput('jalan mawar no 5')).toBeNull();
  });
});
