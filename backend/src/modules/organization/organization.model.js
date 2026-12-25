import { Schema, model } from 'mongoose';
export const Organization = model(
  'Organization',
  new Schema(
    {
      key: { type: String, default: 'primary', unique: true },
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      currency: { type: String, enum: ['NGN'], default: 'NGN' },
      timezone: {
        type: String,
        enum: ['Africa/Lagos'],
        default: 'Africa/Lagos',
      },
    },
    { timestamps: true },
  ),
);
export const Branch = model(
  'Branch',
  new Schema(
    {
      name: { type: String, required: true },
      code: { type: String, required: true, unique: true },
      address: { type: String, required: true },
      operatingHours: { type: String, required: true },
      deliveryZones: { type: [String], default: [] },
      deliveryEnabled: { type: Boolean, default: false },
      pickupEnabled: { type: Boolean, default: true },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);
const warehouseSchema = new Schema(
  {
    branchId: {
      type: Schema.Types.ObjectId,
      ref: 'Branch',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    code: { type: String, required: true },
    address: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
warehouseSchema.index({ branchId: 1, code: 1 }, { unique: true });
export const Warehouse = model('Warehouse', warehouseSchema);
const auditSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    resourceId: { type: String, required: true },
    changes: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ createdAt: -1 });
export const AuditLog = model('AuditLog', auditSchema);
