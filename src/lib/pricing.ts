import type { MenuItem } from '@/lib/schema';

const idrFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  if (!Number.isInteger(amount)) {
    throw new Error(`Harga harus integer rupiah, diterima: ${amount}`);
  }
  return `Rp ${idrFormatter.format(amount)}`;
}

export type OptionValidationResult =
  { ok: true; optionNames: string[]; delta: number } | { ok: false; message: string };

export function validateSelectedOptions(
  item: MenuItem,
  selectedOptionIds: readonly string[],
): OptionValidationResult {
  const chosen = new Set(selectedOptionIds);
  const optionNames: string[] = [];
  let delta = 0;

  for (const group of item.optionGroups) {
    const picked = group.options.filter((opt) => chosen.has(opt.id));
    if (group.required && picked.length === 0) {
      return { ok: false, message: `Pilih ${group.name} terlebih dahulu.` };
    }
    if (group.type === 'single' && picked.length > 1) {
      return { ok: false, message: `${group.name} hanya boleh dipilih satu.` };
    }
    for (const opt of picked) {
      optionNames.push(opt.name);
      delta += opt.priceDelta;
    }
  }

  return { ok: true, optionNames, delta };
}

export function calcLineUnitPrice(item: MenuItem, selectedOptionIds: readonly string[]): number {
  const res = validateSelectedOptions(item, selectedOptionIds);
  if (!res.ok) {
    throw new Error(res.message);
  }
  return item.price + res.delta;
}

export function calcLineTotal(
  item: MenuItem,
  selectedOptionIds: readonly string[],
  quantity: number,
): number {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`Jumlah harus bilangan bulat >= 1, diterima: ${quantity}`);
  }
  return calcLineUnitPrice(item, selectedOptionIds) * quantity;
}

export function calcSubtotal(lineTotals: readonly number[]): number {
  let sum = 0;
  for (const t of lineTotals) {
    if (!Number.isInteger(t) || t < 0) {
      throw new Error(`Total baris tidak valid: ${t}`);
    }
    sum += t;
  }
  return sum;
}

export function calcOrderTotal(subtotal: number, deliveryFee: number): number {
  if (!Number.isInteger(subtotal) || !Number.isInteger(deliveryFee)) {
    throw new Error('Subtotal dan ongkir harus integer rupiah');
  }
  return subtotal + deliveryFee;
}
