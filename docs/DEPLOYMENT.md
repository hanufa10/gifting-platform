# Deployment

Any Node host plus managed PostgreSQL works (Render, Railway, Fly.io, a VPS). Example: API on a Node host, client as a static site.

## 1. Database
Create a PostgreSQL database and note its connection string (add `?ssl=true` or `sslmode=require` if your provider needs it).

## 2. API (server/)
Environment variables (see `server/.env.example`):

| Variable | Notes |
|---|---|
| NODE_ENV | `production` (enables secure cookies, combined logs) |
| DATABASE_URL | Postgres connection string |
| JWT_SECRET | 32+ random characters (`openssl rand -hex 32`) |
| CLIENT_URL | Public site origin(s), comma-separated, e.g. `https://www.example.com` |
| COOKIE_SAMESITE | `lax` if site and API share a registrable domain (e.g. `www.` and `api.example.com`); `none` if completely different domains (requires HTTPS) |
| SMTP_HOST / PORT / SECURE / USER / PASS | Your SMTP or transactional provider |
| MAIL_FROM, ADMIN_NOTIFY_EMAIL | Sender and the address that receives inquiries |
| BRAND_NAME / PHONE / LOCATION | Used in emails and PDFs |

Commands:
```bash
npm ci --omit=dev
npm run migrate
npm run seed                      # optional sample catalogue
npm run create-admin -- admin@yourdomain.com 'strong-password'
npm start
```
Put the API behind HTTPS (the platform proxy or nginx). `trust proxy` is already enabled.

**Uploads:** customer logos are saved in `server/uploads/private` and product images in `server/uploads/public/products`. These must be on **persistent disk** (or a mounted volume); many hosts wipe the filesystem on redeploy. Back this folder up with the database.

## 3. Client (client/)
```bash
cp .env.example .env     # set VITE_API_URL=https://api.yourdomain.com
npm ci && npm run build  # output in client/dist
```
Host `dist/` on any static host with a rewrite of all paths to `index.html` (needed for React Router). If the API is on another origin, product image URLs starting with `/uploads/` must be served by the API: either proxy `/uploads` to the API from the static host, or serve the client and API under one domain with a reverse proxy (`/api` and `/uploads` to the API, everything else to `dist/`). The single-domain setup is the simplest and avoids cross-site cookie issues.

Example nginx (single domain):
```
location /api/     { proxy_pass http://127.0.0.1:4000; proxy_set_header X-Forwarded-For $remote_addr; client_max_body_size 6m; }
location /uploads/ { proxy_pass http://127.0.0.1:4000; }
location /         { root /var/www/gifting/dist; try_files $uri /index.html; }
```

## 4. Production email
Use a provider with SPF/DKIM set up on your sending domain (otherwise acknowledgments land in spam). Send a test inquiry and confirm both emails arrive. Email failures are logged and never block a customer's submission.

## 5. Go-live checklist
- [ ] Migrations ran, admin account created, can log in at `/admin/login`
- [ ] Submit a test inquiry from each entry point; check it appears in admin and both emails arrive
- [ ] Download a quotation PDF
- [ ] Replace placeholder contact details in `brand.config.js`
- [ ] Add real product photos and review sample prices
- [ ] Back up database and `server/uploads`
