import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { IdentityService } from './identity.service.js';
import { loginSchema, registerSchema } from './identity.validation.js';
import { authenticate } from '../../middleware/auth.js';
import { grants } from './permissions.js';
import { AppError } from '../../utils/errors.js';
export function identityRoutes(config) {
  const router = Router(),
    service = new IdentityService(config);
  const cookie = {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
  };
  const send = (res, result, mobile, status = 200) => {
    if (mobile) return res.status(status).json({ data: result });
    res.cookie('bevflow_refresh', result.refreshToken, {
      ...cookie,
      maxAge: 7 * 86400000,
    });
    res.cookie('bevflow_access', result.accessToken, {
      ...cookie,
      path: '/api/v1',
      maxAge: 15 * 60000,
    });
    return res.status(status).json({ data: { user: result.user } });
  };
  router.use(
    rateLimit({
      windowMs: 15 * 60000,
      limit: 30,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.',
        },
      },
    }),
  );
  router.post('/register', async (req, res) =>
    send(
      res,
      await service.register(registerSchema.parse(req.body)),
      req.headers['x-client-type'] === 'mobile',
      201,
    ),
  );
  router.post('/login', async (req, res) => {
    const input = loginSchema.parse(req.body);
    send(
      res,
      await service.login(input.email, input.password),
      req.headers['x-client-type'] === 'mobile',
    );
  });
  router.post('/refresh', async (req, res) => {
    const token =
      req.headers['x-client-type'] === 'mobile'
        ? req.body?.refreshToken
        : (req.cookies?.bevflow_refresh ?? req.body?.refreshToken);
    if (typeof token !== 'string' || token.length > 4096)
      throw new AppError(401, 'INVALID_SESSION', 'Sign in again');
    send(
      res,
      await service.refresh(token),
      req.headers['x-client-type'] === 'mobile',
    );
  });
  router.post('/logout', async (req, res) => {
    const token = req.cookies?.bevflow_refresh ?? req.body?.refreshToken;
    if (typeof token === 'string') await service.logout(token);
    res.clearCookie('bevflow_refresh', cookie);
    res.clearCookie('bevflow_access', { ...cookie, path: '/api/v1' });
    res.json({ data: { message: 'Signed out' } });
  });
  router.get('/me', authenticate(config), (_req, res) => {
    const actor = res.locals.actor;
    res.json({ data: { ...actor, permissions: grants[actor.role] } });
  });
  return router;
}
