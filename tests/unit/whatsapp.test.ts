import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, formatOrderMessage, generateOrderNumber } from '@/lib/whatsapp';

describe('whatsapp', () => {
  it('generates MAW-YYMMDD-XXX order numbers in WIB', () => {
    // 2026-12-14 23:30 UTC = 2026-12-15 06:30 WIB
    const code = generateOrderNumber(new Date('2026-12-14T23:30:00Z'));
    expect(code).toMatch(/^MAW-261215-[A-Z0-9]{3}$/);
  });

  it('formats and URL-encodes WhatsApp order message cleanly', () => {
    const msg = formatOrderMessage({
      orderNumber: 'MAW-261214-A7K',
      storeName: 'Mie Ayam Wonogiri',
      fulfillment: {
        method: 'delivery',
        customerName: 'Budi & Sari',
        whatsapp: '08123456789',
        address: 'Jl. Mawar No. 10, Wonogiri',
        mapsInput: 'https://maps.google.com/?q=-7.81,110.92',
        distanceKm: 2.1,
      },
      paymentMethod: 'qris',
      items: [
        {
          name: 'Mie Ayam Bakso',
          quantity: 2,
          optionNames: ['Jumbo', 'Pangsit Goreng'],
          note: 'Kuah dipisah & banyak daun bawang',
          unitPrice: 23000,
          lineTotal: 46000,
        },
      ],
      subtotal: 46000,
      deliveryFee: 5000,
      total: 51000,
    });

    expect(msg).toContain('MAW-261214-A7K');
    expect(msg).toContain('Rp 46.000');
    expect(msg).toContain('Rp 5.000');
    expect(msg).toContain('Rp 51.000');
    expect(msg).toContain('Kuah dipisah & banyak daun bawang');

    const url = buildWhatsAppUrl('6281234567890', msg);
    expect(url.startsWith('https://wa.me/6281234567890?text=')).toBe(true);
    const decoded = decodeURIComponent(url.split('?text=')[1]);
    expect(decoded).toBe(msg);
  });
});
