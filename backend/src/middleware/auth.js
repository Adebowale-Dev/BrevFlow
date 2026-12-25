import jwt from 'jsonwebtoken';
import { User } from '../modules/identity/identity.model.js';
import { toActor } from '../modules/identity/identity.service.js';
import { hasPermission } from '../modules/identity/permissions.js';
import { AppError } from '../utils/errors.js';
export const authenticate = (config) => async (req, res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : req.cookies?.bevflow_access;
  try {
    const payload = jwt.verify(token ?? '', config.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
      issuer: 'bevflow',
      audience: 'bevflow-api',
    });
    if (typeof payload === 'string' || !payload.sub) throw Error();
    const user = await User.findOne({ _id: payload.sub, active: true });
    if (!user) throw Error();
    res.locals.actor = toActor(user);
    next();
  } catch {
    next(new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue'));
  }
};
export const authorize = (permission) => (_req, res, next) => {
  if (!hasPermission(res.locals.actor, permission))
    return next(
      new AppError(
        403,
        'FORBIDDEN',
        'You do not have permission for this operation',
      ),
    );
  next();
};
