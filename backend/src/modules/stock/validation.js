import { z } from 'zod';
export const id = z.string().regex(/^[a-f0-9]{24}$/);
const name = z.string().trim().min(2).max(100),
  code = z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,48}$/),
  num = z.int().min(1).max(1000000000),
  zero = z.int().min(0).max(1000000000),
  date = z.iso.datetime().transform((v) => new Date(v)),
  tier = z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']),
  active = z.boolean().optional(),
  variantId = id,
  warehouseId = id,
  branchId = id,
  quantity = num,
  inventoryId = id;
const category = z.strictObject({ name, active }),
  product = z.strictObject({
    categoryId: id,
    name,
    description: z.string().trim().max(800).optional(),
    imageUrl: z.url({ protocol: /^https$/ }).optional(),
    active,
  }),
  variant = z.strictObject({
    productId: id,
    sku: code,
    barcode: z
      .string()
      .regex(/^\d{6,18}$/)
      .optional(),
    sizeMl: num,
    packaging: z.enum(['BOTTLE', 'CAN', 'CARTON', 'CRATE', 'PACK']),
    unitsPerPack: num,
    minPacks: num,
    returnable: z.boolean(),
    lowStock: zero,
    active,
  });
export const create = {
  categories: category,
  products: product,
  variants: variant,
  'price-bands': z
    .strictObject({ variantId, tier, minKobo: num, maxKobo: num })
    .refine((v) => v.minKobo <= v.maxKobo),
  prices: z.strictObject({
    branchId,
    variantId,
    tier,
    priceKobo: num,
    minPacks: num,
    startsAt: date.optional(),
    exception: z.boolean().optional(),
  }),
  'production-batches': z
    .strictObject({
      warehouseId,
      variantId,
      number: code,
      manufacturedAt: date,
      expiresAt: date,
      quantity,
    })
    .refine((v) => v.manufacturedAt <= new Date() && v.expiresAt > new Date()),
  'stock-reservations': z.strictObject({
    branchId,
    variantId,
    quantity,
    minutes: num.max(120),
  }),
  'stock-transfers': z.strictObject({
    inventoryId,
    toWarehouseId: id,
    quantity,
  }),
  'stock-counts': z.strictObject({
    inventoryId,
    counted: zero,
    condition: z.enum(['COUNT', 'DAMAGED', 'QUARANTINED']).default('COUNT'),
    reason: name,
  }),
};
export const updates = {
  categories: category.partial(),
  products: product.omit({ categoryId: true }).partial(),
  variants: variant
    .pick({ active: true, lowStock: true, minPacks: true })
    .partial(),
};
export const inspection = z.strictObject({
  approved: zero,
  rejected: zero,
  quarantined: zero,
  notes: name,
});
export const decision = z.strictObject({
  action: z.enum(['approve', 'reject', 'dispatch', 'receive', 'release']),
});
export const query = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  branchId: id.optional(),
  variantId: id.optional(),
  warehouseId: id.optional(),
  search: z.string().trim().max(80).optional(),
  alert: z.enum(['low', 'expiry']).optional(),
});
export const quote = z.object({
  branchId,
  variantId,
  tier,
  packs: z.coerce.number().int().positive().max(1000000),
});
