import { z } from 'zod';
import { roles } from './permissions.js';
export const objectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Invalid identifier');
export const password = z
  .string()
  .min(12)
  .max(72)
  .refine(
    (v) => Buffer.byteLength(v, 'utf8') <= 72,
    'Password exceeds bcrypt byte limit',
  );
export const loginSchema = z
  .object({
    email: z
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(128),
  })
  .strict();
export const registerSchema = loginSchema
  .extend({
    name: z.string().trim().min(2).max(100),
    password,
    role: z
      .enum(['INDIVIDUAL_CUSTOMER', 'BUSINESS_CUSTOMER'])
      .default('INDIVIDUAL_CUSTOMER'),
  })
  .strict();
export const employeeSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.email().transform((v) => v.toLowerCase()),
    password,
    role: z
      .enum(roles)
      .refine(
        (v) =>
          !['SUPER_ADMIN', 'BUSINESS_CUSTOMER', 'INDIVIDUAL_CUSTOMER'].includes(
            v,
          ),
        'Use an employee role',
      ),
    branchIds: z.array(objectId).max(100),
  })
  .strict();
