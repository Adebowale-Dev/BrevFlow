import { Schema, model } from 'mongoose';
import { roles, permissions } from './permissions.js';
const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: roles, required: true },
    branchIds: [{ type: Schema.Types.ObjectId, ref: 'Branch' }],
    active: { type: Boolean, default: true },
    businessVerified: { type: Boolean, default: false },
    creditApproved: { type: Boolean, default: false },
  },
  { timestamps: true },
);
userSchema.index({ branchIds: 1, role: 1, active: 1 });
export const User = model('User', userSchema);
const refreshSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    digest: { type: String, required: true, unique: true },
    family: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: Date,
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true },
);
refreshSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RefreshSession = model('RefreshSession', refreshSchema);
export const Role = model(
  'Role',
  new Schema(
    {
      name: { type: String, enum: roles, unique: true },
      permissions: [{ type: String, enum: permissions }],
    },
    { timestamps: true },
  ),
);
export const Permission = model(
  'Permission',
  new Schema(
    { name: { type: String, enum: permissions, unique: true } },
    { timestamps: true },
  ),
);
