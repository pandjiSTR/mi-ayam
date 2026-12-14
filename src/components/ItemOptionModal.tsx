import * as React from 'react';
import { MinusIcon, PlusIcon, XIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useMediaQuery } from '@/hooks/use-media-query';
import { addCartItem } from '@/lib/cart';
import { getStoreStatus } from '@/lib/hours';
import { calcLineTotal, formatRupiah, validateSelectedOptions } from '@/lib/pricing';
import type { MenuItem, StoreSettings } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';

interface ItemOptionModalProps {
  item: MenuItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: StoreSettings;
}

function getDefaultOptions(item: MenuItem): string[] {
  const defaults: string[] = [];
  for (const group of item.optionGroups) {
    if (group.type === 'single' && group.required && group.options.length > 0) {
      defaults.push(group.options[0].id);
    }
  }
  return defaults;
}

export function ItemOptionModal({ item, open, onOpenChange, settings }: ItemOptionModalProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [quantity, setQuantity] = React.useState(1);
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (item && open) {
      setSelectedIds(getDefaultOptions(item));
      setQuantity(1);
      setNote('');
      setError(null);
    }
  }, [item, open]);

  if (!item) return null;

  const storeStatus = getStoreStatus(settings.openingHours);
  const orderingBlocked = settings.openingHours.disableOrderingWhenClosed && !storeStatus.isOpen;

  const validation = validateSelectedOptions(item, selectedIds);
  const previewTotal = validation.ok
    ? calcLineTotal(item, selectedIds, quantity)
    : item.price * quantity;

  const handleSingleChange = (groupId: string, optionId: string) => {
    const group = item.optionGroups.find((g) => g.id === groupId);
    if (!group) return;
    const groupOptionIds = new Set(group.options.map((o) => o.id));
    setSelectedIds((prev) => [...prev.filter((id) => !groupOptionIds.has(id)), optionId]);
    setError(null);
  };

  const handleMultiToggle = (optionId: string, checked: boolean) => {
    setSelectedIds((prev) => {
      if (checked) return prev.includes(optionId) ? prev : [...prev, optionId];
      return prev.filter((id) => id !== optionId);
    });
    setError(null);
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (orderingBlocked || !item.available) return;

    const check = validateSelectedOptions(item, selectedIds);
    if (!check.ok) {
      setError(check.message);
      return;
    }

    addCartItem({
      itemId: item.id,
      optionIds: selectedIds,
      quantity,
      note,
    });
    onOpenChange(false);
    toast.success(`${item.name} ditambahkan ke keranjang`);
  };

  const formBody = (
    <form id="item-option-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
      {orderingBlocked && (
        <div
          role="status"
          className="rounded-lg border border-status-warn/30 bg-status-warn-bg px-3.5 py-2.5 text-sm font-medium text-status-warn"
        >
          Warung sedang tutup. {storeStatus.nextOpenLabel ?? 'Coba lagi saat jam buka.'}
        </div>
      )}

      {item.optionGroups.map((group) => {
        const groupOptionIds = new Set(group.options.map((o) => o.id));
        const activeSingle = selectedIds.find((id) => groupOptionIds.has(id)) ?? '';

        return (
          <fieldset key={group.id} className="flex flex-col gap-2.5">
            <legend className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <span>{group.name}</span>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {group.required ? 'Wajib' : 'Opsional'}
              </span>
            </legend>

            {group.type === 'single' ? (
              <RadioGroup
                value={activeSingle}
                onValueChange={(val) => handleSingleChange(group.id, val)}
                className="gap-2"
              >
                {group.options.map((opt) => {
                  const inputId = `opt-${group.id}-${opt.id}`;
                  return (
                    <Label
                      key={opt.id}
                      htmlFor={inputId}
                      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium hover:bg-secondary/60 has-data-checked:border-primary has-data-checked:bg-secondary/70"
                    >
                      <span className="flex items-center gap-3">
                        <RadioGroupItem id={inputId} value={opt.id} />
                        <span>{opt.name}</span>
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                        {opt.priceDelta > 0 ? `+${formatRupiah(opt.priceDelta)}` : 'Gratis'}
                      </span>
                    </Label>
                  );
                })}
              </RadioGroup>
            ) : (
              <div className="flex flex-col gap-2">
                {group.options.map((opt) => {
                  const inputId = `opt-${group.id}-${opt.id}`;
                  const isChecked = selectedIds.includes(opt.id);
                  return (
                    <Label
                      key={opt.id}
                      htmlFor={inputId}
                      className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium hover:bg-secondary/60 has-data-checked:border-primary has-data-checked:bg-secondary/70"
                    >
                      <span className="flex items-center gap-3">
                        <Checkbox
                          id={inputId}
                          checked={isChecked}
                          onCheckedChange={(checked) => handleMultiToggle(opt.id, checked === true)}
                        />
                        <span>{opt.name}</span>
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                        {opt.priceDelta > 0 ? `+${formatRupiah(opt.priceDelta)}` : 'Gratis'}
                      </span>
                    </Label>
                  );
                })}
              </div>
            )}
          </fieldset>
        );
      })}

      <div className="flex flex-col gap-2">
        <Label htmlFor="item-note-input" className="text-sm font-semibold text-foreground">
          Catatan (opsional)
        </Label>
        <Textarea
          id="item-note-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: kuah dipisah, tanpa daun bawang"
          rows={2}
          maxLength={140}
          className="min-h-11 bg-card text-base"
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border bg-card px-3.5 py-2.5">
        <span className="text-sm font-semibold text-foreground">Jumlah</span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            aria-label="Kurangi jumlah"
          >
            <MinusIcon className="size-4" aria-hidden="true" />
          </Button>
          <span
            className="min-w-8 text-center text-base font-bold text-foreground tabular-nums"
            aria-live="polite"
          >
            {quantity}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11"
            onClick={() => setQuantity((q) => Math.min(50, q + 1))}
            aria-label="Tambah jumlah"
          >
            <PlusIcon className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  );

  const submitButton = (
    <Button
      type="submit"
      form="item-option-form"
      disabled={orderingBlocked || !item.available}
      className="min-h-11 w-full text-base font-semibold"
    >
      {orderingBlocked
        ? 'Warung Sedang Tutup'
        : `Tambah ke keranjang • ${formatRupiah(previewTotal)}`}
    </Button>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <DialogHeader className="flex flex-row items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex flex-col gap-1">
              <DialogTitle className="font-display text-xl font-bold text-foreground">
                {item.name}
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                {item.description}
              </DialogDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 shrink-0"
              onClick={() => onOpenChange(false)}
              aria-label="Tutup pilihan menu"
            >
              <XIcon className="size-5" aria-hidden="true" />
            </Button>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-5 py-4">{formBody}</div>

          <DialogFooter className="border-t border-border bg-card px-5 py-4">
            {submitButton}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[90dvh]">
        <DrawerHeader className="flex flex-row items-start justify-between gap-3 border-b border-border text-left">
          <div className="flex flex-col gap-1">
            <DrawerTitle className="font-display text-xl font-bold text-foreground">
              {item.name}
            </DrawerTitle>
            <DrawerDescription className="text-sm text-muted-foreground">
              {item.description}
            </DrawerDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup pilihan menu"
          >
            <XIcon className="size-5" />
          </Button>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4">{formBody}</div>

        <DrawerFooter className="border-t border-border bg-card pb-[max(1rem,env(safe-area-inset-bottom))]">
          {submitButton}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
