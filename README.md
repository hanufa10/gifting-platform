# Maison Abay Gifting: B2B Bespoke Corporate Gifting Platform

Full-stack, quotation-based B2B gifting site for market validation (Addis Ababa).
React + Vite + Tailwind (client) | Express + Knex (server) | PostgreSQL.
"Maison Abay Gifting" is a **temporary fictional brand**.

## Quick start (local)

Requirements: Node 18+, PostgreSQL 13+.

```bash
# 1. Database
createdb gifting

# 2. Server
cd server
cp .env.example .env          # edit DATABASE_URL and JWT_SECRET (32+ chars)
npm install
npm run migrate               # creates all tables
npm run seed                  # sample categories and products (safe to re-run)
npm run create-admin -- you@company.com 'a-long-password'   # min 10 chars
npm run dev                   # http://localhost:4000

# 3. Client (new terminal)
cd client
npm install
npm run dev                   # http://localhost:5173  (proxies /api to :4000)
```

Admin panel: http://localhost:5173/admin/login

Without SMTP settings, emails are written to the server log instead of sent.

## Rebranding

- **Name, colours, contact details, option lists:** `client/src/config/brand.config.js`
- **Name/phone/location in emails and PDFs:** `BRAND_*` variables in `server/.env`
- **All email addresses:** `ADMIN_NOTIFY_EMAIL`, `MAIL_FROM` in `server/.env`
- **Fonts:** `client/index.html` and `client/tailwind.config.js`
- **Product photos:** put files in `client/public/images/products/<product-slug>.jpg`, or upload in Admin > Products. Missing images show a fallback.

## Structure

```
server/src  config/ routes/ (public.js, admin/*) middleware/ validators/ services/ utils/
server/migrations, seeds, scripts, test
client/src  config/ services/ components/ pages/ (public) pages/admin/
docs/DEPLOYMENT.md
```

## What it does

Public: homepage, about, collections (8 categories), product pages, 5-step gift builder (packaging, products and quantities, colours/logo/message, occasion and count, review), quote page, contact page.
All quote entry points (homepage CTA, product page, builder, quote page) post to one validated endpoint, store the inquiry in PostgreSQL, send an admin email and a customer acknowledgment, and return a unique reference (`INQ-2026-000001`). Duplicate submissions are blocked with an idempotency key.

Admin: login (bcrypt + JWT in httpOnly cookie), dashboard, inquiry search/filter/status/notes/history, quotation builder with discount, validity, terms and PDF download, order creation and fulfilment stages, product and category management with image upload, customers, and a market-validation report answering the seven questions in the brief.

## Tests

`cd server && npm test` runs unit tests for pricing/budget helpers.

## Known limitations (be aware before launch)

- Not yet exercised end to end against a live database or browser by the author: run the quick start and click through each flow before going public.
- Supplier management and procurement tracking are intentionally deferred; orders have stage tracking only.
- No visitor analytics are included (by design, so visitors are never confused with leads).
- Admin user management UI is not included: create admins with `npm run create-admin`. The `role` column and `requireRole` middleware are ready for it.
- Quotation emails notify the customer but do not attach the PDF; download it from the admin and send it yourself, or add an attachment in `services/mail.js`.
- Product photos are placeholders until you add real ones.
