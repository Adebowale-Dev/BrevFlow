import { z } from 'zod';
import { objectId } from '../identity/identity.validation.js';
const name = z.string().trim().min(2).max(100),
  address = z.string().trim().min(5).max(300);
export const organizationSchema = z
  .object({
    name,
    email: z.email(),
    phone: z.string().max(30).default(''),
    address,
  })
  .strict();
export const branchSchema = z
  .object({
    name,
    code: z
      .string()
      .trim()
      .regex(/^[A-Z0-9-]{2,20}$/),
    address,
    operatingHours: z.string().trim().min(2).max(150),
    deliveryZones: z
      .array(z.string().trim().min(2).max(100))
      .max(50)
      .optional(),
    deliveryEnabled: z.boolean().optional(),
    pickupEnabled: z.boolean().optional(),
    active: z.boolean().optional(),
  })
  .strict();
export const warehouseSchema = z
  .object({
    branchId: objectId,
    name,
    code: z.string().regex(/^[A-Z0-9-]{2,20}$/),
    address,
    active: z.boolean().optional(),
  })
  .strict();
export const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(100).default(''),
  active: z.enum(['true', 'false']).optional(),
  sort: z.enum(['name', '-name', 'createdAt', '-createdAt']).default('name'),
});
