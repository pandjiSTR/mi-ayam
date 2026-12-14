import { describe, expect, it } from 'vitest';
import { menuData } from '@/lib/menu';
import { buildRestaurantJsonLd } from '@/lib/seo';

describe('buildRestaurantJsonLd', () => {
  it('generates valid Restaurant schema with coordinates and opening hours', () => {
    const ld = buildRestaurantJsonLd({
      settings: menuData.settings,
      siteUrl: 'https://mie-ayam-wonogiri.example/',
      imageUrl: 'https://mie-ayam-wonogiri.example/og-preview.png',
    });

    expect(ld['@type']).toBe('Restaurant');
    expect(ld.name).toBe(menuData.settings.name);
    expect(ld.telephone).toBe(`+${menuData.settings.whatsapp}`);
    expect(ld.geo.latitude).toBe(menuData.settings.location.lat);
    expect(ld.geo.longitude).toBe(menuData.settings.location.lng);
    expect(ld.openingHoursSpecification).toHaveLength(7);
    expect(ld.openingHoursSpecification[0]).toMatchObject({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: 'Monday',
      opens: '09:00',
      closes: '21:00',
    });
  });
});
