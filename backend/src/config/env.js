import { z } from 'zod';
const secret = z
  .string()
  .min(32)
  .refine((v) => !v.startsWith('replace-'), 'Replace placeholder secrets');
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//),
    JWT_ACCESS_SECRET: secret,
    JWT_REFRESH_SECRET: secret,
    JWT_ACCESS_EXPIRY: z.literal('15m').default('15m'),
    JWT_REFRESH_EXPIRY: z.literal('7d').default('7d'),
    ALLOWED_ORIGINS: z
      .string()
      .default('http://localhost:3000,http://localhost:3001')
      .refine(
        (v) =>
          v.split(',').every((origin) => {
            try {
              const url = new URL(origin.trim());
              return (
                ['http:', 'https:'].includes(url.protocol) &&
                url.origin === origin.trim()
              );
            } catch {
              return false;
            }
          }),
        'Use comma-separated HTTP(S) origins without trailing slashes',
      ),
  })
  .refine(
    (v) => v.JWT_ACCESS_SECRET !== v.JWT_REFRESH_SECRET,
    'Token secrets must differ',
  );
export function parseEnv(input) {
  return envSchema.parse(input);
}
