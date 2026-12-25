import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createHash, randomUUID } from 'node:crypto';
import { User, RefreshSession } from './identity.model.js';
import { AppError } from '../../utils/errors.js';
export function toActor(user) {
  return {
    id: String(user._id),
    role: user.role,
    branchIds: user.branchIds.map(String),
    name: user.name,
    email: user.email,
  };
}
const digest = (token) => createHash('sha256').update(token).digest('hex');
export class IdentityService {
  constructor(config) {
    this.config = config;
  }
  async issue(actor, family = randomUUID(), session) {
    const accessToken = jwt.sign({}, this.config.JWT_ACCESS_SECRET, {
      subject: actor.id,
      issuer: 'bevflow',
      audience: 'bevflow-api',
      expiresIn: '15m',
    });
    const refreshToken = jwt.sign({ family }, this.config.JWT_REFRESH_SECRET, {
      subject: actor.id,
      jwtid: randomUUID(),
      issuer: 'bevflow',
      audience: 'bevflow-refresh',
      expiresIn: '7d',
    });
    await RefreshSession.create(
      [
        {
          userId: actor.id,
          digest: digest(refreshToken),
          family,
          expiresAt: new Date(Date.now() + 7 * 86400000),
        },
      ],
      { session },
    );
    return { accessToken, refreshToken, user: actor };
  }
  async register(input) {
    const user = await User.create({
      ...input,
      password: undefined,
      passwordHash: await bcrypt.hash(input.password, 12),
    });
    return this.issue(toActor(user));
  }
  async login(email, password) {
    const user = await User.findOne({ email, active: true }).select(
      '+passwordHash',
    );
    // Always perform a password comparison, including for unknown accounts.
    const valid = await bcrypt.compare(
      password,
      user?.passwordHash ??
        '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW',
    );
    if (!user || !valid)
      throw new AppError(
        401,
        'INVALID_CREDENTIALS',
        'Email or password is incorrect',
      );
    return this.issue(toActor(user));
  }
  async refresh(token) {
    let payload;
    try {
      const value = jwt.verify(token, this.config.JWT_REFRESH_SECRET, {
        algorithms: ['HS256'],
        issuer: 'bevflow',
        audience: 'bevflow-refresh',
      });
      if (typeof value === 'string') throw Error();
      payload = value;
    } catch {
      throw new AppError(401, 'INVALID_SESSION', 'Sign in again');
    }
    const result = await mongoose.connection.transaction(
      async (transaction) => {
        const session = await RefreshSession.findOneAndUpdate(
          {
            digest: digest(token),
            revoked: false,
            usedAt: { $exists: false },
            expiresAt: { $gt: new Date() },
          },
          { $set: { usedAt: new Date() } },
          { new: false, session: transaction },
        );
        if (!session) return null;
        const user = await User.findOne({
          _id: session.userId,
          active: true,
        }).session(transaction);
        if (!user) return null;
        return this.issue(toActor(user), session.family, transaction);
      },
    );
    if (!result) {
      if (typeof payload.family === 'string')
        await RefreshSession.updateMany(
          { family: payload.family },
          { $set: { revoked: true } },
        );
      throw new AppError(401, 'INVALID_SESSION', 'Sign in again');
    }
    return result;
  }
  async logout(token) {
    const session = await RefreshSession.findOne({ digest: digest(token) });
    if (session)
      await RefreshSession.updateMany(
        { family: session.family },
        { $set: { revoked: true } },
      );
  }
}
