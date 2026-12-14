import * as React from 'react';
import { useStore } from '@nanostores/react';
import {
  AlertTriangleIcon,
  CheckIcon,
  CopyIcon,
  LocateFixedIcon,
  MessageCircleIcon,
  MinusIcon,
  PlusIcon,
  ShoppingBagIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMediaQuery } from '@/hooks/use-media-query';
import {
  $cart,
  clearCart,
  reconcileCartWithCatalog,
  removeCartItem,
  updateCartQty,
} from '@/lib/cart';
import { parseCoordsFromInput, quoteDelivery } from '@/lib/delivery';
import { getStoreStatus } from '@/lib/hours';
import { calcOrderTotal, calcSubtotal, formatRupiah } from '@/lib/pricing';
import type { MenuItem, StoreSettings } from '@/lib/schema';
import {
  buildWhatsAppUrl,
  formatOrderMessage,
  generateOrderNumber,
  type FulfillmentInfo,
} from '@/lib/whatsapp';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

interface CartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: MenuItem[];
  settings: StoreSettings;
  basePath: string;
}

type FulfillmentMethod = 'delivery' | 'pickup' | 'dineIn';
type PaymentMethod = 'qris' | 'transfer' | 'cod';

interface FormErrors {
  customerName?: string;
  whatsapp?: string;
  address?: string;
  location?: string;
  pickupTime?: string;
  tableNumber?: string;
  general?: string;
}

function getDefaultFulfillment(settings: StoreSettings): FulfillmentMethod {
  if (settings.fulfillment.delivery) return 'delivery';
  if (settings.fulfillment.pickup) return 'pickup';
  return 'dineIn';
}

function withBase(path: string, basePath: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  if (!basePath || path.startsWith(`${basePath}/`)) return path;
  return `${basePath}${path}`;
}

export function CartSheet({ open, onOpenChange, items, settings, basePath }: CartSheetProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const lines = useStore($cart);
  const reconciled = React.useMemo(() => reconcileCartWithCatalog(lines, items), [lines, items]);

  const invalidLines = reconciled.filter((l) => l.status !== 'ok');
  const validLines = reconciled.filter((l) => l.status === 'ok');
  const subtotal = calcSubtotal(validLines.map((l) => l.lineTotal));

  const [fulfillment, setFulfillment] = React.useState<FulfillmentMethod>(() =>
    getDefaultFulfillment(settings),
  );
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>('qris');

  // Form fields (preserved across validation errors)
  const [customerName, setCustomerName] = React.useState('');
  const [whatsapp, setWhatsapp] = React.useState('');
  const [address, setAddress] = React.useState('');
  const [mapsInput, setMapsInput] = React.useState('');
  const [coords, setCoords] = React.useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = React.useState(false);
  const [locationHint, setLocationHint] = React.useState<string | null>(null);
  const [pickupTime, setPickupTime] = React.useState('30 menit lagi');
  const [tableNumber, setTableNumber] = React.useState('');
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [pendingConfirm, setPendingConfirm] = React.useState<{
    orderNumber: string;
    message: string;
    url: string;
  } | null>(null);

  // Refs for error focus management
  const nameRef = React.useRef<HTMLInputElement>(null);
  const waRef = React.useRef<HTMLInputElement>(null);
  const addressRef = React.useRef<HTMLTextAreaElement>(null);
  const mapsRef = React.useRef<HTMLInputElement>(null);
  const pickupRef = React.useRef<HTMLInputElement>(null);
  const tableRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (fulfillment !== 'delivery' && paymentMethod === 'cod') {
      setPaymentMethod('qris');
    }
  }, [fulfillment, paymentMethod]);

  const deliveryQuote = React.useMemo(() => {
    if (fulfillment !== 'delivery' || !coords) return null;
    return quoteDelivery({
      storeLocation: settings.location,
      customerLat: coords.lat,
      customerLng: coords.lng,
      deliveryConfig: settings.delivery,
    });
  }, [fulfillment, coords, settings.location, settings.delivery]);

  const deliveryFee =
    fulfillment === 'delivery' && deliveryQuote?.available ? deliveryQuote.price : 0;
  const orderTotal = calcOrderTotal(subtotal, deliveryFee);

  const storeStatus = getStoreStatus(settings.openingHours);
  const orderingBlocked = settings.openingHours.disableOrderingWhenClosed && !storeStatus.isOpen;

  const handleMapsInputChange = (val: string) => {
    setMapsInput(val);
    setErrors((prev) => ({ ...prev, location: undefined }));
    const parsed = parseCoordsFromInput(val);
    if (parsed) {
      setCoords(parsed);
      setLocationHint(`Titik lokasi terbaca (${parsed.lat.toFixed(5)}, ${parsed.lng.toFixed(5)})`);
    } else if (!val.trim()) {
      setCoords(null);
      setLocationHint(null);
    } else {
      setCoords(null);
      setLocationHint(
        'Tempel tautan Google Maps yang berisi koordinat (contoh: .../@-7.8147,110.9255) atau pakai tombol lokasi.',
      );
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationHint('Browser tidak mendukung deteksi lokasi. Tempel tautan Google Maps saja.');
      return;
    }
    setLocating(true);
    setLocationHint(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setMapsInput(`https://maps.google.com/?q=${lat},${lng}`);
        setLocationHint(`Lokasi perangkat terdeteksi (${lat}, ${lng})`);
        setErrors((prev) => ({ ...prev, location: undefined }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationHint(
          'Izin lokasi ditolak atau gagal. Anda tetap bisa menempel tautan Google Maps secara manual.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const validateAndBuildOrder = () => {
    const nextErrors: FormErrors = {};
    let firstInvalidRef: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null> | null =
      null;

    const flag = (
      key: keyof FormErrors,
      msg: string,
      ref?: React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
    ) => {
      nextErrors[key] = msg;
      if (!firstInvalidRef && ref) firstInvalidRef = ref;
    };

    if (orderingBlocked) {
      nextErrors.general = `Warung sedang tutup. ${storeStatus.nextOpenLabel ?? ''}`;
    }
    if (invalidLines.length > 0) {
      nextErrors.general =
        'Hapus menu yang habis atau tidak tersedia di keranjang sebelum melanjutkan.';
    }
    if (validLines.length === 0) {
      nextErrors.general = 'Keranjang masih kosong.';
    }

    if (customerName.trim().length < 2) {
      flag('customerName', 'Masukkan nama pemesan minimal 2 huruf.', nameRef);
    }

    if (fulfillment === 'delivery' || fulfillment === 'pickup') {
      const digits = whatsapp.replace(/\D/g, '');
      if (digits.length < 9 || digits.length > 15) {
        flag('whatsapp', 'Masukkan nomor WhatsApp yang aktif (9–15 digit).', waRef);
      }
    }

    if (fulfillment === 'delivery') {
      if (address.trim().length < 6) {
        flag('address', 'Tulis alamat lengkap beserta patokan pengantaran.', addressRef);
      }
      if (!coords) {
        flag(
          'location',
          'Tentukan titik lokasi dengan tombol "Gunakan lokasi saya" atau tautan Google Maps.',
          mapsRef,
        );
      } else if (deliveryQuote && !deliveryQuote.available) {
        flag(
          'location',
          deliveryQuote.reason === 'out_of_radius'
            ? `Jarak ${deliveryQuote.distanceKm} km di luar jangkauan antar (maks. ${settings.delivery.maxRadiusKm} km). Silakan pilih Ambil di Tempat.`
            : 'Koordinat lokasi berada di luar wilayah layanan.',
          mapsRef,
        );
      }
    } else if (fulfillment === 'pickup') {
      if (!pickupTime.trim()) {
        flag('pickupTime', 'Isi perkiraan jam ambil pesanan.', pickupRef);
      }
    } else if (fulfillment === 'dineIn') {
      if (!tableNumber.trim()) {
        flag('tableNumber', 'Masukkan nomor meja Anda.', tableRef);
      }
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (firstInvalidRef) {
        const el = (
          firstInvalidRef as React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>
        ).current;
        el?.focus();
      }
      if (nextErrors.general) {
        toast.error(nextErrors.general);
      }
      return null;
    }

    let fulfillmentPayload: FulfillmentInfo;
    if (fulfillment === 'delivery') {
      fulfillmentPayload = {
        method: 'delivery',
        customerName: customerName.trim(),
        whatsapp: whatsapp.trim(),
        address: address.trim(),
        mapsInput: mapsInput.trim(),
        distanceKm: deliveryQuote?.available ? deliveryQuote.distanceKm : undefined,
      };
    } else if (fulfillment === 'pickup') {
      fulfillmentPayload = {
        method: 'pickup',
        customerName: customerName.trim(),
        whatsapp: whatsapp.trim(),
        pickupTime: pickupTime.trim(),
      };
    } else {
      fulfillmentPayload = {
        method: 'dineIn',
        customerName: customerName.trim(),
        tableNumber: tableNumber.trim(),
      };
    }

    const orderNumber = generateOrderNumber();
    const message = formatOrderMessage({
      orderNumber,
      storeName: settings.name,
      fulfillment: fulfillmentPayload,
      paymentMethod,
      items: validLines.map((l) => ({
        name: l.item!.name,
        quantity: l.line.quantity,
        optionNames: l.optionNames,
        note: l.line.note,
        unitPrice: l.unitPrice,
        lineTotal: l.lineTotal,
      })),
      subtotal,
      deliveryFee,
      total: orderTotal,
    });

    const url = buildWhatsAppUrl(settings.whatsapp, message);
    return { orderNumber, message, url };
  };

  const handleSendWhatsApp = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const built = validateAndBuildOrder();
    if (!built) return;
    setPendingConfirm(built);
    window.open(built.url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyOrder = async () => {
    const built = validateAndBuildOrder();
    if (!built) return;
    setPendingConfirm(built);
    try {
      await navigator.clipboard.writeText(built.message);
      toast.success('Ringkasan pesanan berhasil disalin. Tempel di chat WhatsApp warung.');
    } catch {
      toast.info('Salin manual gagal. Gunakan tombol Pesan lewat WhatsApp.');
    }
  };

  const handleCopyBank = async (accNum: string, bankName: string) => {
    try {
      await navigator.clipboard.writeText(accNum);
      toast.success(`Nomor rekening ${bankName} disalin`);
    } catch {
      toast.info(`Rekening ${bankName}: ${accNum}`);
    }
  };

  const enabledTabs: { id: FulfillmentMethod; label: string }[] = [];
  if (settings.fulfillment.delivery) enabledTabs.push({ id: 'delivery', label: 'Antar' });
  if (settings.fulfillment.pickup) enabledTabs.push({ id: 'pickup', label: 'Ambil' });
  if (settings.fulfillment.dineIn) enabledTabs.push({ id: 'dineIn', label: 'Makan di Tempat' });

  const qrisSrc = withBase(settings.payment.qrisImage, basePath);
  const menuHref = `${basePath}/menu`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        showCloseButton={false}
        className={
          isDesktop
            ? 'flex h-full w-full flex-col gap-0 p-0 sm:max-w-lg'
            : 'flex max-h-[92dvh] w-full flex-col gap-0 rounded-t-2xl p-0'
        }
      >
        <SheetHeader className="flex flex-row items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex flex-col">
            <SheetTitle className="font-display text-xl font-bold text-foreground">
              Keranjang Pesanan
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground sm:text-sm">
              {reconciled.length === 0
                ? 'Belum ada menu dipilih'
                : `${reconciled.reduce((s, l) => s + l.line.quantity, 0)} item siap dipesan`}
            </SheetDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            onClick={() => onOpenChange(false)}
            aria-label="Tutup keranjang"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </Button>
        </SheetHeader>

        {reconciled.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
              <ShoppingBagIcon className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <p className="font-display text-lg font-bold text-foreground">
                Keranjang masih kosong
              </p>
              <p className="text-sm text-muted-foreground">
                Pilih mie ayam, bakso, atau minuman favorit Anda untuk mulai memesan.
              </p>
            </div>
            <Button asChild className="min-h-11 px-6">
              <a href={menuHref} onClick={() => onOpenChange(false)}>
                Lihat Daftar Menu
              </a>
            </Button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
            {orderingBlocked && (
              <div
                role="status"
                className="mb-4 rounded-lg border border-status-warn/30 bg-status-warn-bg px-3.5 py-2.5 text-sm font-medium text-status-warn"
              >
                Warung sedang tutup.{' '}
                {storeStatus.nextOpenLabel ?? 'Pemesanan dibuka saat jam buka.'}
              </div>
            )}

            {pendingConfirm && (
              <div
                role="status"
                className="mb-4 flex flex-col gap-3 rounded-xl border border-status-open/30 bg-status-open-bg p-4 text-status-open"
              >
                <div className="flex items-start gap-2.5">
                  <CheckIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col gap-1 text-sm">
                    <span className="font-bold">
                      Pesanan {pendingConfirm.orderNumber} siap dikirim!
                    </span>
                    <span>
                      Jika chat WhatsApp sudah terbuka dan terkirim, apakah Anda ingin mengosongkan
                      keranjang?
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-11 bg-status-open text-white hover:opacity-95"
                    onClick={() => {
                      clearCart();
                      setPendingConfirm(null);
                      onOpenChange(false);
                      toast.success('Keranjang telah dikosongkan');
                    }}
                  >
                    Ya, kosongkan keranjang
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 border-status-open/40 bg-card text-foreground"
                    onClick={() => setPendingConfirm(null)}
                  >
                    Belum, simpan dulu
                  </Button>
                </div>
              </div>
            )}

            {/* Cart Lines */}
            <ul className="flex flex-col gap-3">
              {reconciled.map((entry) => {
                const isInvalid = entry.status !== 'ok';
                const statusText =
                  entry.status === 'sold_out'
                    ? 'Habis hari ini'
                    : entry.status === 'missing'
                      ? 'Menu tidak tersedia'
                      : entry.status === 'options_changed'
                        ? 'Opsi menu berubah'
                        : null;

                return (
                  <li
                    key={entry.line.key}
                    data-cart-line
                    className={`flex flex-col gap-2.5 rounded-xl border p-3.5 ${
                      isInvalid
                        ? 'border-status-warn/40 bg-status-warn-bg/50'
                        : 'border-border bg-card'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-display text-base font-bold text-foreground">
                          {entry.item ? entry.item.name : entry.line.itemId}
                        </span>
                        {entry.optionNames.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {entry.optionNames.join(' • ')}
                          </span>
                        )}
                        {entry.line.note && (
                          <span className="text-xs italic text-muted-foreground">
                            Catatan: {entry.line.note}
                          </span>
                        )}
                        {statusText && (
                          <Badge className="mt-1 w-fit bg-status-warn-bg text-status-warn">
                            <AlertTriangleIcon className="mr-1 size-3.5" aria-hidden="true" />
                            {statusText}
                          </Badge>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 text-destructive hover:bg-secondary"
                        onClick={() => removeCartItem(entry.line.key)}
                        aria-label={`Hapus ${entry.item?.name ?? entry.line.itemId}`}
                      >
                        <Trash2Icon className="size-4" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-11"
                          disabled={isInvalid}
                          onClick={() => updateCartQty(entry.line.key, entry.line.quantity - 1)}
                          aria-label={`Kurangi jumlah ${entry.item?.name ?? 'item'}`}
                        >
                          <MinusIcon className="size-4" aria-hidden="true" />
                        </Button>
                        <span className="min-w-7 text-center text-sm font-bold tabular-nums">
                          {entry.line.quantity}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-11"
                          disabled={isInvalid}
                          onClick={() => updateCartQty(entry.line.key, entry.line.quantity + 1)}
                          aria-label={`Tambah jumlah ${entry.item?.name ?? 'item'}`}
                        >
                          <PlusIcon className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                      <span className="text-sm font-bold text-foreground tabular-nums">
                        {isInvalid ? 'Tidak dihitung' : formatRupiah(entry.lineTotal)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <Separator className="my-5" />

            {/* Checkout Form */}
            <form
              id="checkout-form"
              onSubmit={handleSendWhatsApp}
              noValidate
              className="flex flex-col gap-5 pb-4"
            >
              <div className="flex flex-col gap-2">
                <Label className="text-sm font-semibold text-foreground">Cara Terima Pesanan</Label>
                <Tabs
                  value={fulfillment}
                  onValueChange={(val) => {
                    setFulfillment(val as FulfillmentMethod);
                    setErrors({});
                  }}
                >
                  <TabsList className="grid h-auto w-full grid-cols-3 p-1">
                    {enabledTabs.map((tab) => (
                      <TabsTrigger
                        key={tab.id}
                        value={tab.id}
                        className="min-h-11 px-2 py-2 text-xs font-semibold sm:text-sm"
                      >
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="checkout-name" className="text-sm font-semibold">
                  Nama Pemesan
                </Label>
                <Input
                  ref={nameRef}
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setErrors((prev) => ({ ...prev, customerName: undefined }));
                  }}
                  placeholder="Contoh: Budi Santoso"
                  aria-invalid={!!errors.customerName}
                  className="min-h-11 bg-card text-base"
                />
                {errors.customerName && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {errors.customerName}
                  </p>
                )}
              </div>

              {(fulfillment === 'delivery' || fulfillment === 'pickup') && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="checkout-wa" className="text-sm font-semibold">
                    Nomor WhatsApp Pembeli
                  </Label>
                  <Input
                    ref={waRef}
                    id="checkout-wa"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    spellCheck={false}
                    value={whatsapp}
                    onChange={(e) => {
                      setWhatsapp(e.target.value);
                      setErrors((prev) => ({ ...prev, whatsapp: undefined }));
                    }}
                    placeholder="Contoh: 081234567890"
                    aria-invalid={!!errors.whatsapp}
                    className="min-h-11 bg-card text-base"
                  />
                  {errors.whatsapp && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.whatsapp}
                    </p>
                  )}
                </div>
              )}

              {fulfillment === 'delivery' && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="checkout-address" className="text-sm font-semibold">
                      Alamat Lengkap &amp; Patokan
                    </Label>
                    <Textarea
                      ref={addressRef}
                      id="checkout-address"
                      autoComplete="street-address"
                      rows={2}
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setErrors((prev) => ({ ...prev, address: undefined }));
                      }}
                      placeholder="Contoh: Jl. Mawar No. 12, depan Masjid Al-Ikhlas"
                      aria-invalid={!!errors.address}
                      className="min-h-11 bg-card text-base"
                    />
                    {errors.address && (
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label htmlFor="checkout-maps" className="text-sm font-semibold">
                        Titik Lokasi (Hitung Ongkir)
                      </Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11 gap-1.5 text-xs font-semibold"
                        onClick={handleUseCurrentLocation}
                        disabled={locating}
                      >
                        <LocateFixedIcon className="size-4" aria-hidden="true" />
                        {locating ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
                      </Button>
                    </div>

                    <Input
                      ref={mapsRef}
                      id="checkout-maps"
                      type="text"
                      spellCheck={false}
                      value={mapsInput}
                      onChange={(e) => handleMapsInputChange(e.target.value)}
                      placeholder="Tempel tautan Google Maps atau lat, lng"
                      aria-invalid={!!errors.location}
                      className="min-h-11 bg-background text-base"
                    />

                    {locationHint && (
                      <p aria-live="polite" className="text-xs text-muted-foreground">
                        {locationHint}
                      </p>
                    )}

                    {deliveryQuote?.available && (
                      <div
                        aria-live="polite"
                        className="rounded-lg bg-status-open-bg px-3 py-2 text-xs font-semibold text-status-open"
                      >
                        Perkiraan jarak {deliveryQuote.distanceKm} km &bull; Ongkir{' '}
                        {formatRupiah(deliveryQuote.price)}
                      </div>
                    )}

                    {deliveryQuote && !deliveryQuote.available && (
                      <div
                        role="alert"
                        className="flex flex-col gap-2 rounded-lg bg-status-warn-bg px-3 py-2.5 text-xs font-medium text-status-warn"
                      >
                        <span>
                          {deliveryQuote.reason === 'out_of_radius'
                            ? `Lokasi berjarak ${deliveryQuote.distanceKm} km, melebihi batas antar ${settings.delivery.maxRadiusKm} km.`
                            : 'Koordinat lokasi belum valid.'}
                        </span>
                        {settings.fulfillment.pickup && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="min-h-11 w-fit bg-card text-xs font-semibold text-foreground"
                            onClick={() => setFulfillment('pickup')}
                          >
                            Ganti ke Ambil di Tempat
                          </Button>
                        )}
                      </div>
                    )}

                    {errors.location && (
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {errors.location}
                      </p>
                    )}
                  </div>
                </>
              )}

              {fulfillment === 'pickup' && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="checkout-pickup-time" className="text-sm font-semibold">
                    Perkiraan Jam Ambil
                  </Label>
                  <Input
                    ref={pickupRef}
                    id="checkout-pickup-time"
                    type="text"
                    value={pickupTime}
                    onChange={(e) => {
                      setPickupTime(e.target.value);
                      setErrors((prev) => ({ ...prev, pickupTime: undefined }));
                    }}
                    placeholder="Contoh: 12:30 WIB atau 20 menit lagi"
                    aria-invalid={!!errors.pickupTime}
                    className="min-h-11 bg-card text-base"
                  />
                  {errors.pickupTime && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.pickupTime}
                    </p>
                  )}
                </div>
              )}

              {fulfillment === 'dineIn' && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="checkout-table" className="text-sm font-semibold">
                    Nomor Meja
                  </Label>
                  <Input
                    ref={tableRef}
                    id="checkout-table"
                    type="text"
                    inputMode="numeric"
                    value={tableNumber}
                    onChange={(e) => {
                      setTableNumber(e.target.value);
                      setErrors((prev) => ({ ...prev, tableNumber: undefined }));
                    }}
                    placeholder="Contoh: 04"
                    aria-invalid={!!errors.tableNumber}
                    className="min-h-11 bg-card text-base"
                  />
                  {errors.tableNumber && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.tableNumber}
                    </p>
                  )}
                </div>
              )}

              {/* Payment Method */}
              <fieldset className="flex flex-col gap-2.5">
                <legend className="text-sm font-semibold text-foreground">Pembayaran</legend>
                <RadioGroup
                  value={paymentMethod}
                  onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                  className="gap-2"
                >
                  <Label
                    htmlFor="pay-qris"
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium has-data-checked:border-primary has-data-checked:bg-secondary/70"
                  >
                    <RadioGroupItem id="pay-qris" value="qris" />
                    <span>QRIS (kirim bukti bayar lewat chat WhatsApp)</span>
                  </Label>

                  <Label
                    htmlFor="pay-transfer"
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium has-data-checked:border-primary has-data-checked:bg-secondary/70"
                  >
                    <RadioGroupItem id="pay-transfer" value="transfer" />
                    <span>Transfer Bank (kirim bukti bayar lewat chat WhatsApp)</span>
                  </Label>

                  {fulfillment === 'delivery' && settings.payment.codAllowedForDelivery && (
                    <Label
                      htmlFor="pay-cod"
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm font-medium has-data-checked:border-primary has-data-checked:bg-secondary/70"
                    >
                      <RadioGroupItem id="pay-cod" value="cod" />
                      <span>Bayar di Tempat (COD)</span>
                    </Label>
                  )}
                </RadioGroup>

                {paymentMethod === 'qris' && (
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                    <img
                      src={qrisSrc}
                      alt={`Kode QRIS ${settings.name}`}
                      width={88}
                      height={88}
                      loading="lazy"
                      className="size-22 shrink-0 rounded-lg border border-border bg-background object-contain"
                    />
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Scan QRIS di samping, lalu kirim tangkapan layar bukti bayar saat chat
                      WhatsApp warung terbuka.
                    </p>
                  </div>
                )}

                {paymentMethod === 'transfer' && (
                  <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
                    {settings.payment.banks.map((b) => (
                      <div
                        key={`${b.bank}-${b.accountNumber}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex flex-col">
                          <span className="font-bold text-foreground">
                            {b.bank} &bull; {b.accountNumber}
                          </span>
                          <span className="text-muted-foreground">a.n. {b.accountName}</span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-11 gap-1.5 text-xs"
                          onClick={() => handleCopyBank(b.accountNumber, b.bank)}
                        >
                          <CopyIcon className="size-3.5" aria-hidden="true" />
                          Salin
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </fieldset>

              {/* Totals */}
              <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Subtotal menu</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                {fulfillment === 'delivery' && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Ongkir antar</span>
                    <span className="font-semibold tabular-nums">
                      {deliveryQuote?.available ? formatRupiah(deliveryFee) : '—'}
                    </span>
                  </div>
                )}
                <Separator className="my-1" />
                <div className="flex items-center justify-between text-base font-bold text-foreground">
                  <span>Total bayar</span>
                  <span className="tabular-nums">{formatRupiah(orderTotal)}</span>
                </div>
              </div>

              {errors.general && (
                <p role="alert" className="text-sm font-semibold text-destructive">
                  {errors.general}
                </p>
              )}

              <div className="flex flex-col gap-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                <Button
                  type="submit"
                  disabled={orderingBlocked || invalidLines.length > 0}
                  className="min-h-11 w-full gap-2 text-base font-semibold"
                >
                  <MessageCircleIcon className="size-5" aria-hidden="true" />
                  Pesan lewat WhatsApp
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={orderingBlocked || invalidLines.length > 0}
                  onClick={handleCopyOrder}
                  className="min-h-11 w-full gap-2 text-sm font-semibold"
                >
                  <CopyIcon className="size-4" aria-hidden="true" />
                  Salin pesanan
                </Button>
              </div>
            </form>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
