import { z } from 'zod';

const timeHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam harus HH:MM');

export const dayKeySchema = z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
export type DayKey = z.infer<typeof dayKeySchema>;

export const dayScheduleSchema = z.object({
  open: timeHHMM,
  close: timeHHMM,
  closed: z.boolean(),
});

export const openingHoursSchema = z.object({
  timezone: z.literal('Asia/Jakarta'),
  disableOrderingWhenClosed: z.boolean(),
  days: z.object({
    mon: dayScheduleSchema,
    tue: dayScheduleSchema,
    wed: dayScheduleSchema,
    thu: dayScheduleSchema,
    fri: dayScheduleSchema,
    sat: dayScheduleSchema,
    sun: dayScheduleSchema,
  }),
});
export type OpeningHours = z.infer<typeof openingHoursSchema>;

export const deliveryTierSchema = z.object({
  upToKm: z.number().positive(),
  price: z.number().int().nonnegative(),
});

export const deliveryConfigSchema = z.object({
  maxRadiusKm: z.number().positive(),
  correction: z.number().positive(),
  tiers: z.array(deliveryTierSchema).min(1),
});
export type DeliveryConfig = z.infer<typeof deliveryConfigSchema>;

export const bankAccountSchema = z.object({
  bank: z.string().min(1),
  accountNumber: z.string().min(1),
  accountName: z.string().min(1),
});

export const settingsSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().min(1),
  whatsapp: z.string().regex(/^628\d{7,13}$/, 'Nomor WA harus format 628... tanpa +'),
  address: z.string().min(1),
  openingHours: openingHoursSchema,
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    mapsUrl: z.url(),
  }),
  fulfillment: z.object({
    delivery: z.boolean(),
    pickup: z.boolean(),
    dineIn: z.boolean(),
  }),
  delivery: deliveryConfigSchema,
  payment: z.object({
    qrisImage: z.string().min(1),
    banks: z.array(bankAccountSchema),
    codAllowedForDelivery: z.boolean(),
  }),
});

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  order: z.number().int().nonnegative(),
});

export const menuOptionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  priceDelta: z.number().int(),
});

export const optionGroupSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(['single', 'multi']),
  required: z.boolean(),
  options: z.array(menuOptionSchema).min(1),
});

export const menuItemSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().int().nonnegative(),
  category: z.string().min(1),
  image: z.string().min(1),
  available: z.boolean(),
  featured: z.boolean(),
  optionGroups: z.array(optionGroupSchema),
});

export type MenuOption = z.infer<typeof menuOptionSchema>;
export type OptionGroup = z.infer<typeof optionGroupSchema>;
export type MenuItem = z.infer<typeof menuItemSchema>;
export type Category = z.infer<typeof categorySchema>;
export type StoreSettings = z.infer<typeof settingsSchema>;

export const menuDataSchema = z
  .object({
    settings: settingsSchema,
    categories: z.array(categorySchema).min(1),
    items: z.array(menuItemSchema).min(1),
  })
  .superRefine((data, ctx) => {
    const catIds = new Set(data.categories.map((c) => c.id));
    data.items.forEach((item, idx) => {
      if (!catIds.has(item.category)) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', idx, 'category'],
          message: `Kategori "${item.category}" tidak ditemukan di categories`,
        });
      }
    });
  });

export type MenuData = z.infer<typeof menuDataSchema>;

export function parseMenuData(raw: unknown): MenuData {
  return menuDataSchema.parse(raw);
}
