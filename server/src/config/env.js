import 'dotenv/config';

function required(key) {
  const v = process.env[key];
  if (!v) throw new Error(`Missing required environment variable: ${key}`);
  return v;
}

const jwtSecret = required('JWT_SECRET');

if (jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required('DATABASE_URL'),
  jwtSecret,
  cloudinary: {
    cloudName: required('CLOUDINARY_CLOUD_NAME'),
    apiKey: required('CLOUDINARY_API_KEY'),
    apiSecret: required('CLOUDINARY_API_SECRET'),
  },
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
  brand: {
    name: process.env.BRAND_NAME || 'Maison Abay Gifting',
    phone: process.env.BRAND_PHONE || '+251 000 000 000',
    location: process.env.BRAND_LOCATION || 'Addis Ababa, Ethiopia',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  mail: {
    from: process.env.MAIL_FROM || 'no-reply@example.com',
    adminTo: process.env.ADMIN_NOTIFY_EMAIL || 'admin@example.com',
  },
};
