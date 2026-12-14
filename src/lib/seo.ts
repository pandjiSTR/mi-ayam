import type { DayKey, StoreSettings } from '@/lib/schema';

const SCHEMA_DAY: Record<DayKey, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export function buildRestaurantJsonLd(params: {
  settings: StoreSettings;
  siteUrl: string;
  imageUrl: string;
}) {
  const { settings, siteUrl, imageUrl } = params;
  const openingHoursSpecification = (Object.keys(SCHEMA_DAY) as DayKey[])
    .filter((k) => !settings.openingHours.days[k].closed)
    .map((k) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: SCHEMA_DAY[k],
      opens: settings.openingHours.days[k].open,
      closes: settings.openingHours.days[k].close,
    }));

  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: settings.name,
    description: settings.tagline,
    url: siteUrl,
    image: imageUrl,
    telephone: `+${settings.whatsapp}`,
    servesCuisine: ['Indonesian', 'Mie Ayam', 'Bakso'],
    priceRange: 'Rp 4.000 - Rp 25.000',
    acceptsReservations: false,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      addressLocality: 'Wonogiri',
      addressRegion: 'Jawa Tengah',
      addressCountry: 'ID',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: settings.location.lat,
      longitude: settings.location.lng,
    },
    hasMap: settings.location.mapsUrl,
    openingHoursSpecification,
  };
}
