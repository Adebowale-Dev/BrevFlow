import { Schema, model } from 'mongoose';
const id = Schema.Types.ObjectId,
  ref = (name) => ({ type: id, ref: name, required: true }),
  active = { type: Boolean, default: true };
function define(name, fields, indexes = []) {
  const schema = new Schema(fields, { timestamps: true });
  for (const [keys, unique = false] of indexes) schema.index(keys, { unique });
  return model(name, schema);
}
export const Category = define('Category', {
  name: { type: String, unique: true, lowercase: true },
  active,
});
export const Product = define(
  'Product',
  {
    categoryId: ref('Category'),
    name: String,
    description: String,
    imageUrl: String,
    active,
  },
  [[{ categoryId: 1, name: 1 }, true]],
);
export const Variant = define('ProductVariant', {
  productId: ref('Product'),
  sku: { type: String, unique: true },
  barcode: { type: String, unique: true, sparse: true },
  sizeMl: Number,
  packaging: String,
  unitsPerPack: Number,
  minPacks: Number,
  returnable: Boolean,
  lowStock: Number,
  active,
});
const item = { variantId: ref('ProductVariant') },
  site = { branchId: ref('Branch') },
  location = { ...site, warehouseId: ref('Warehouse') };
export const Band = define(
  'PriceBand',
  {
    ...item,
    tier: String,
    minKobo: Number,
    maxKobo: Number,
    revision: { type: Number, default: 0 },
  },
  [[{ variantId: 1, tier: 1 }, true]],
);
export const Price = define(
  'PriceRule',
  {
    ...site,
    ...item,
    tier: String,
    priceKobo: Number,
    minPacks: Number,
    startsAt: Date,
    status: String,
    requestedBy: id,
    approvedBy: id,
    bandRevision: Number,
  },
  [[{ branchId: 1, variantId: 1, tier: 1, startsAt: -1 }]],
);
export const Batch = define('ProductionBatch', {
  ...location,
  ...item,
  number: { type: String, unique: true },
  manufacturedAt: Date,
  expiresAt: Date,
  quantity: Number,
  approved: Number,
  quarantined: Number,
  rejected: Number,
  status: String,
  inspector: id,
  notes: String,
});
const lot = { ...location, ...item, batchId: ref('ProductionBatch') };
export const buckets = [
  'available',
  'reserved',
  'inTransit',
  'damaged',
  'expired',
  'quarantined',
  'returned',
];
export const Inventory = define(
  'Inventory',
  {
    ...lot,
    expiresAt: Date,
    ...Object.fromEntries(
      buckets.map((k) => [k, { type: Number, min: 0, default: 0 }]),
    ),
  },
  [
    [{ warehouseId: 1, batchId: 1 }, true],
    [{ branchId: 1, variantId: 1, expiresAt: 1 }],
  ],
);
export const Movement = define(
  'StockMovement',
  {
    ...lot,
    inventoryId: id,
    actorId: id,
    action: String,
    delta: Schema.Types.Mixed,
    reference: id,
  },
  [[{ branchId: 1, createdAt: -1 }]],
);
export const Reservation = define(
  'StockReservation',
  {
    ...site,
    ...item,
    quantity: Number,
    expiresAt: Date,
    status: String,
    lines: [{ inventoryId: id, quantity: Number }],
  },
  [[{ status: 1, expiresAt: 1 }]],
);
export const Transfer = define('StockTransfer', {
  ...lot,
  inventoryId: id,
  toBranchId: id,
  toWarehouseId: id,
  quantity: Number,
  status: String,
  requestedBy: id,
  approvedBy: id,
});
export const Count = define('StockCount', {
  ...lot,
  inventoryId: id,
  expected: Number,
  condition: String,
  counted: Number,
  reason: String,
  status: String,
  requestedBy: id,
  approvedBy: id,
});
export const models = {
  categories: Category,
  products: Product,
  variants: Variant,
  'price-bands': Band,
  prices: Price,
  'production-batches': Batch,
  inventory: Inventory,
  'stock-movements': Movement,
  'stock-reservations': Reservation,
  'stock-transfers': Transfer,
  'stock-counts': Count,
};
