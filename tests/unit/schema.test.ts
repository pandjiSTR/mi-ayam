import { describe, expect, it } from 'vitest';
import rawMenu from '@/data/menu.json';
import { menuDataSchema, parseMenuData } from '@/lib/schema';

describe('menu schema', () => {
  it('validates src/data/menu.json cleanly', () => {
    const parsed = parseMenuData(rawMenu);
    expect(parsed.items.length).toBeGreaterThanOrEqual(6);
    expect(parsed.categories.length).toBeGreaterThanOrEqual(2);
    expect(parsed.settings.openingHours.timezone).toBe('Asia/Jakarta');
  });

  it('rejects non-integer item price', () => {
    const invalid = structuredClone(rawMenu);
    invalid.items[0].price = 12500.5;
    expect(menuDataSchema.safeParse(invalid).success).toBe(false);
  });

  it('rejects invalid WhatsApp number format', () => {
    const invalid = structuredClone(rawMenu);
    invalid.settings.whatsapp = '+628123456';
    expect(menuDataSchema.safeParse(invalid).success).toBe(false);
  });
});
