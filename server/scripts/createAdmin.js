import 'dotenv/config';
import bcrypt from 'bcryptjs';
import knex from 'knex';
import config from '../knexfile.js';

const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim();
const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';
const name = process.env.ADMIN_NAME || 'Administrator';

if (!email || password.length < 10) {
  console.error('Usage: npm run create-admin -- <email> <password (min 10 chars)>\nor set ADMIN_EMAIL / ADMIN_PASSWORD in .env');
  process.exit(1);
}
const db = knex(config);
const hash = await bcrypt.hash(password, 12);
const existing = await db('administrators').whereRaw('lower(email) = lower(?)', [email]).first();
if (existing) {
  await db('administrators').where({ id: existing.id }).update({ password_hash: hash, is_active: true });
  console.log(`Updated password for ${email}`);
} else {
  await db('administrators').insert({ email, password_hash: hash, full_name: name, role: 'SUPER_ADMIN' });
  console.log(`Created super admin ${email}`);
}
await db.destroy();
