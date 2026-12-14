import * as React from 'react';
import { useStore } from '@nanostores/react';
import { ShoppingBagIcon } from 'lucide-react';
import { $cart, reconcileCartWithCatalog, syncCartFromStorage } from '@/lib/cart';
import { calcSubtotal, formatRupiah } from '@/lib/pricing';
import type { MenuItem, StoreSettings } from '@/lib/schema';
import { Toaster } from '@/components/ui/sonner';

const ItemOptionModal = React.lazy(() =>
  import('@/components/ItemOptionModal').then((m) => ({ default: m.ItemOptionModal })),
);
const CartSheet = React.lazy(() =>
  import('@/components/CartSheet').then((m) => ({ default: m.CartSheet })),
);

interface OrderWorkspaceProps {
  items: MenuItem[];
  settings: StoreSettings;
  basePath: string;
}

declare global {
  interface Window {
    __mawReady?: boolean;
    __mawPendingAction?: { type: 'item'; itemId: string } | { type: 'cart' };
  }
}

export function OrderWorkspace({ items, settings, basePath }: OrderWorkspaceProps) {
  const lines = useStore($cart);
  const [activeItem, setActiveItem] = React.useState<MenuItem | null>(null);
  const [itemModalOpen, setItemModalOpen] = React.useState(false);
  const [cartOpen, setCartOpen] = React.useState(false);

  const openItemById = React.useCallback(
    (itemId: string) => {
      const found = items.find((i) => i.id === itemId);
      if (!found || !found.available) return;
      setActiveItem(found);
      setItemModalOpen(true);
    },
    [items],
  );

  React.useEffect(() => {
    window.__mawReady = true;
    syncCartFromStorage();

    // Flush any click that happened before idle hydration
    const pending = window.__mawPendingAction;
    if (pending) {
      window.__mawPendingAction = undefined;
      if (pending.type === 'cart') {
        setCartOpen(true);
      } else {
        openItemById(pending.itemId);
      }
    }

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const itemBtn = target.closest<HTMLElement>('[data-open-item]');
      if (itemBtn?.dataset.openItem) {
        e.preventDefault();
        openItemById(itemBtn.dataset.openItem);
        return;
      }

      const cartBtn = target.closest<HTMLElement>('[data-open-cart]');
      if (cartBtn) {
        e.preventDefault();
        setCartOpen(true);
      }
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [openItemById]);

  const reconciled = React.useMemo(() => reconcileCartWithCatalog(lines, items), [lines, items]);
  const totalCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotal = calcSubtotal(
    reconciled.filter((l) => l.status === 'ok').map((l) => l.lineTotal),
  );

  return (
    <>
      {totalCount > 0 && (
        <div
          data-mobile-cart-bar
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur-xs md:hidden"
        >
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="flex items-center gap-2">
              <ShoppingBagIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{totalCount} item</span>
            </span>
            <span className="flex items-center gap-2 tabular-nums">
              <span>{formatRupiah(subtotal)}</span>
              <span className="rounded bg-primary-foreground/15 px-2 py-0.5 text-xs">
                Lihat keranjang
              </span>
            </span>
          </button>
        </div>
      )}

      <React.Suspense fallback={null}>
        {(itemModalOpen || activeItem) && (
          <ItemOptionModal
            item={activeItem}
            open={itemModalOpen}
            onOpenChange={setItemModalOpen}
            settings={settings}
          />
        )}

        {cartOpen && (
          <CartSheet
            open={cartOpen}
            onOpenChange={setCartOpen}
            items={items}
            settings={settings}
            basePath={basePath}
          />
        )}
      </React.Suspense>

      <Toaster position="top-center" />
    </>
  );
}
