import { beforeEach, describe, expect, it } from 'vitest';
import {
  addCartItem,
  clearCart,
  getCartItems,
  reconcileCartWithCatalog,
  removeCartItem,
  updateCartQty,
} from '@/lib/cart';
import type { MenuItem } from '@/lib/schema';

const catalog: MenuItem[] = [
  {
    id: 'mie-ori',
    slug: 'mie-ori',
    name: 'Mie Ayam Original',
    description: 'Mie ayam klasik.',
    price: 12000,
    category: 'mie-ayam',
    image: 'mie-ori',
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
          { id: 'jumbo', name: 'Jumbo', priceDelta: 4000 },
        ],
      },
    ],
  },
  {
    id: 'mie-ceker',
    slug: 'mie-ceker',
    name: 'Mie Ayam Ceker',
    description: 'Mie ayam ceker empuk.',
    price: 16000,
    category: 'mie-ayam',
    image: 'mie-ceker',
    available: false,
    featured: false,
    optionGroups: [],
  },
];

describe('cart', () => {
  beforeEach(() => {
    clearCart();
  });

  it('keeps same item with different options as separate lines', () => {
    addCartItem({ itemId: 'mie-ori', optionIds: ['biasa'], quantity: 1, note: '' });
    addCartItem({ itemId: 'mie-ori', optionIds: ['jumbo'], quantity: 1, note: '' });
    addCartItem({ itemId: 'mie-ori', optionIds: ['biasa'], quantity: 2, note: '' });

    const lines = getCartItems();
    expect(lines).toHaveLength(2);
    expect(lines[0].quantity).toBe(3);
    expect(lines[1].quantity).toBe(1);
  });

  it('updates quantity and removes line when qty <= 0', () => {
    addCartItem({ itemId: 'mie-ori', optionIds: ['biasa'], quantity: 2, note: '' });
    const [line] = getCartItems();
    updateCartQty(line.key, 5);
    expect(getCartItems()[0].quantity).toBe(5);
    updateCartQty(line.key, 0);
    expect(getCartItems()).toHaveLength(0);

    addCartItem({ itemId: 'mie-ori', optionIds: ['jumbo'], quantity: 1, note: '' });
    removeCartItem(getCartItems()[0].key);
    expect(getCartItems()).toHaveLength(0);
  });

  it('marks unavailable or missing items when reconciled with catalog', () => {
    addCartItem({ itemId: 'mie-ori', optionIds: ['biasa'], quantity: 1, note: '' });
    addCartItem({ itemId: 'mie-ceker', optionIds: [], quantity: 1, note: '' });
    addCartItem({ itemId: 'deleted-item', optionIds: [], quantity: 1, note: '' });

    const reconciled = reconcileCartWithCatalog(getCartItems(), catalog);
    expect(reconciled[0].status).toBe('ok');
    expect(reconciled[0].lineTotal).toBe(12000);
    expect(reconciled[1].status).toBe('sold_out');
    expect(reconciled[1].lineTotal).toBe(0);
    expect(reconciled[2].status).toBe('missing');
    expect(reconciled[2].lineTotal).toBe(0);
  });
});
