import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './error.js';

export const COOKIE_NAME = 'admin_token';
export const cookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.cookieSameSite,
  maxAge: 8 * 60 * 60 * 1000,
  path: '/',
};

export function signToken(admin) {
  return jwt.sign({ id: admin.id, role: admin.role, name: admin.full_name }, env.jwtSecret, { expiresIn: '8h' });
}

export function requireAdmin(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next(new AppError(401, 'Authentication required'));
  try {
    req.admin = jwt.verify(token, env.jwtSecret);
    next();
  } catch {
    next(new AppError(401, 'Session expired. Please sign in again.'));
  }
}

// Role structure for future expansion, e.g. requireRole('SUPER_ADMIN')
export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.admin?.role) ? next() : next(new AppError(403, 'You do not have permission to do this.'));
