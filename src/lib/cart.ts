import { atom } from 'nanostores';
import { calcLineUnitPrice, validateSelectedOptions } from '@/lib/pricing';
import type { MenuItem } from '@/lib/schema';

const STORAGE_KEY = 'maw_cart_v1';

export interface CartItemInput {
  itemId: string;
  optionIds: string[];
  quantity: number;
  note: string;
}

export interface CartLine {
  key: string;
  itemId: string;
  optionIds: string[];
  quantity: number;
  note: string;
}

function makeLineKey(itemId: string, optionIds: readonly string[], note: string): string {
  const sortedOpts = [...optionIds].sort().join(',');
  return `${itemId}::${sortedOpts}::${note.trim()}`;
}

function readStorage(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is CartLine =>
        typeof x === 'object' &&
        x !== null &&
        typeof (x as CartLine).key === 'string' &&
        typeof (x as CartLine).itemId === 'string' &&
        Array.isArray((x as CartLine).optionIds) &&
        typeof (x as CartLine).quantity === 'number' &&
        Number.isInteger((x as CartLine).quantity) &&
        (x as CartLine).quantity > 0 &&
        typeof (x as CartLine).note === 'string',
    );
  } catch {
    return [];
  }
}

function writeStorage(lines: CartLine[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Ignore quota/storage errors in private browsing
  }
}

export const $cart = atom<CartLine[]>(readStorage());

function setCart(lines: CartLine[]): void {
  $cart.set(lines);
  writeStorage(lines);
}

export function getCartItems(): CartLine[] {
  return $cart.get();
}

export function syncCartFromStorage(): void {
  $cart.set(readStorage());
}

export function addCartItem(input: CartItemInput): void {
  const qty = Math.max(1, Math.floor(input.quantity));
  const cleanNote = input.note.trim();
  const key = makeLineKey(input.itemId, input.optionIds, cleanNote);
  const current = $cart.get();
  const existingIdx = current.findIndex((l) => l.key === key);

  if (existingIdx >= 0) {
    const updated = current.map((line, i) =>
      i === existingIdx ? { ...line, quantity: line.quantity + qty } : line,
    );
    setCart(updated);
    return;
  }

  setCart([
    ...current,
    {
      key,
      itemId: input.itemId,
      optionIds: [...input.optionIds].sort(),
      quantity: qty,
      note: cleanNote,
    },
  ]);
}

export function updateCartQty(key: string, quantity: number): void {
  if (quantity <= 0) {
    removeCartItem(key);
    return;
  }
  const cleanQty = Math.floor(quantity);
  setCart($cart.get().map((l) => (l.key === key ? { ...l, quantity: cleanQty } : l)));
}

export function removeCartItem(key: string): void {
  setCart($cart.get().filter((l) => l.key !== key));
}

export function clearCart(): void {
  setCart([]);
}

export type ReconciledStatus = 'ok' | 'sold_out' | 'missing' | 'options_changed';

export interface ReconciledCartLine {
  line: CartLine;
  item: MenuItem | null;
  status: ReconciledStatus;
  optionNames: string[];
  unitPrice: number;
  lineTotal: number;
}

export function reconcileCartWithCatalog(
  lines: readonly CartLine[],
  catalog: readonly MenuItem[],
): ReconciledCartLine[] {
  const byId = new Map(catalog.map((item) => [item.id, item]));

  return lines.map((line) => {
    const item = byId.get(line.itemId) ?? null;
    if (!item) {
      return {
        line,
        item: null,
        status: 'missing',
        optionNames: [],
        unitPrice: 0,
        lineTotal: 0,
      };
    }

    if (!item.available) {
      return {
        line,
        item,
        status: 'sold_out',
        optionNames: [],
        unitPrice: 0,
        lineTotal: 0,
      };
    }

    const validation = validateSelectedOptions(item, line.optionIds);
    if (!validation.ok) {
      return {
        line,
        item,
        status: 'options_changed',
        optionNames: [],
        unitPrice: 0,
        lineTotal: 0,
      };
    }

    const unitPrice = calcLineUnitPrice(item, line.optionIds);
    return {
      line,
      item,
      status: 'ok',
      optionNames: validation.optionNames,
      unitPrice,
      lineTotal: unitPrice * line.quantity,
    };
  });
}
