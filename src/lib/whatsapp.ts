import { formatRupiah } from '@/lib/pricing';

export type FulfillmentInfo =
  | {
      method: 'delivery';
      customerName: string;
      whatsapp: string;
      address: string;
      mapsInput?: string;
      distanceKm?: number;
    }
  | {
      method: 'pickup';
      customerName: string;
      whatsapp: string;
      pickupTime: string;
    }
  | {
      method: 'dineIn';
      customerName: string;
      tableNumber: string;
    };

export interface WhatsAppOrderItem {
  name: string;
  quantity: number;
  optionNames: string[];
  note?: string;
  unitPrice: number;
  lineTotal: number;
}

export interface WhatsAppOrderPayload {
  orderNumber: string;
  storeName: string;
  fulfillment: FulfillmentInfo;
  paymentMethod: 'qris' | 'transfer' | 'cod';
  items: WhatsAppOrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateOrderNumber(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const yy = parts.find((p) => p.type === 'year')?.value ?? '26';
  const mm = parts.find((p) => p.type === 'month')?.value ?? '01';
  const dd = parts.find((p) => p.type === 'day')?.value ?? '01';

  let suffix = '';
  for (let i = 0; i < 3; i += 1) {
    suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return `MAW-${yy}${mm}${dd}-${suffix}`;
}

const PAYMENT_LABEL: Record<WhatsAppOrderPayload['paymentMethod'], string> = {
  qris: 'QRIS (bukti bayar dikirim di chat ini)',
  transfer: 'Transfer Bank (bukti bayar dikirim di chat ini)',
  cod: 'Bayar di tempat (COD)',
};

export function formatOrderMessage(payload: WhatsAppOrderPayload): string {
  const lines: string[] = [
    `Halo *${payload.storeName}*, saya mau pesan:`,
    `No. Pesanan: *${payload.orderNumber}*`,
    '',
    '*Daftar Menu:*',
  ];

  payload.items.forEach((item, idx) => {
    const opts = item.optionNames.length > 0 ? ` (${item.optionNames.join(', ')})` : '';
    lines.push(
      `${idx + 1}. ${item.name}${opts} x${item.quantity} — ${formatRupiah(item.lineTotal)}`,
    );
    if (item.note && item.note.trim()) {
      lines.push(`   Catatan: ${item.note.trim()}`);
    }
  });

  lines.push('');
  lines.push(`Subtotal: ${formatRupiah(payload.subtotal)}`);
  if (payload.fulfillment.method === 'delivery') {
    lines.push(`Ongkir Antar: ${formatRupiah(payload.deliveryFee)}`);
  }
  lines.push(`*Total: ${formatRupiah(payload.total)}*`);
  lines.push(`Pembayaran: ${PAYMENT_LABEL[payload.paymentMethod]}`);
  lines.push('');

  const f = payload.fulfillment;
  if (f.method === 'delivery') {
    lines.push('*Cara Terima:* Antar ke Alamat');
    lines.push(`Nama: ${f.customerName}`);
    lines.push(`No. WA: ${f.whatsapp}`);
    lines.push(`Alamat: ${f.address}`);
    if (typeof f.distanceKm === 'number') {
      lines.push(`Perkiraan Jarak: ${f.distanceKm} km`);
    }
    if (f.mapsInput?.trim()) {
      lines.push(`Lokasi: ${f.mapsInput.trim()}`);
    }
  } else if (f.method === 'pickup') {
    lines.push('*Cara Terima:* Ambil di Tempat');
    lines.push(`Nama: ${f.customerName}`);
    lines.push(`No. WA: ${f.whatsapp}`);
    lines.push(`Perkiraan Jam Ambil: ${f.pickupTime}`);
  } else {
    lines.push('*Cara Terima:* Makan di Tempat');
    lines.push(`Nama: ${f.customerName}`);
    lines.push(`Nomor Meja: ${f.tableNumber}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(storeWhatsapp: string, message: string): string {
  const cleanPhone = storeWhatsapp.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
