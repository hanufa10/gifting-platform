import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../../config/db.js';
import { ah } from '../../utils/asyncHandler.js';
import { AppError } from '../../middleware/error.js';
import { loginLimiter } from '../../middleware/rateLimit.js';
import { signToken, requireAdmin, cookieOptions, COOKIE_NAME } from '../../middleware/auth.js';
import { loginSchema } from '../../validators/schemas.js';

const r = Router();
const DUMMY = bcrypt.hashSync('not-a-real-password', 10); // constant-ish timing for unknown emails

r.post('/login', loginLimiter, ah(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const admin = await db('administrators').whereRaw('lower(email) = lower(?)', [email]).first();
  const ok = await bcrypt.compare(password, admin?.password_hash || DUMMY);
  if (!admin || !admin.is_active || !ok) throw new AppError(401, 'Incorrect email or password.');
  res.cookie(COOKIE_NAME, signToken(admin), cookieOptions);
  res.json({ admin: { id: admin.id, name: admin.full_name, email: admin.email, role: admin.role } });
}));

r.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: undefined });
  res.json({ ok: true });
});

r.get('/me', requireAdmin, ah(async (req, res) => {
  const a = await db('administrators').where({ id: req.admin.id, is_active: true }).first();
  if (!a) throw new AppError(401, 'Account not found');
  res.json({ admin: { id: a.id, name: a.full_name, email: a.email, role: a.role } });
}));

export default r;
