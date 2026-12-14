import { describe, expect, it } from 'vitest';
import {
  calcLineUnitPrice,
  calcLineTotal,
  calcSubtotal,
  formatRupiah,
  validateSelectedOptions,
} from '@/lib/pricing';
import type { MenuItem } from '@/lib/schema';

const sampleItem: MenuItem = {
  id: 'mie-ayam-bakso',
  slug: 'mie-ayam-bakso',
  name: 'Mie Ayam Bakso',
  description: 'Mie ayam dengan bakso sapi.',
  price: 15000,
  category: 'mie-ayam',
  image: 'mie-ayam-bakso',
  available: true,
  featured: true,
  optionGroups: [
    {
      id: 'porsi',
      name: 'Porsi',
      type: 'single',
      required: true,
      options: [
        { id: 'biasa', name: 'Biasa', priceDelta: 0 },
        { id: 'jumbo', name: 'Jumbo', priceDelta: 5000 },
      ],
    },
    {
      id: 'topping',
      name: 'Topping',
      type: 'multi',
      required: false,
      options: [
        { id: 'pangsit', name: 'Pangsit Goreng', priceDelta: 3000 },
        { id: 'ceker', name: 'Ceker', priceDelta: 4000 },
      ],
    },
  ],
};

describe('pricing', () => {
  it('formats integer rupiah with Rp prefix and dot separator', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(15000)).toBe('Rp 15.000');
    expect(formatRupiah(125000)).toBe('Rp 125.000');
  });

  it('rejects non-integer rupiah prices', () => {
    expect(() => formatRupiah(15000.5)).toThrow();
  });

  it('validates required single option group and rejects multiple selections on single group', () => {
    expect(validateSelectedOptions(sampleItem, []).ok).toBe(false);
    expect(validateSelectedOptions(sampleItem, ['biasa', 'jumbo']).ok).toBe(false);
    expect(validateSelectedOptions(sampleItem, ['jumbo', 'pangsit']).ok).toBe(true);
  });

  it('computes integer unit price, line total, and subtotal', () => {
    const unit = calcLineUnitPrice(sampleItem, ['jumbo', 'pangsit', 'ceker']);
    expect(unit).toBe(27000);
    expect(calcLineTotal(sampleItem, ['jumbo', 'pangsit'], 2)).toBe(46000);
    expect(calcSubtotal([46000, 15000])).toBe(61000);
  });
});
