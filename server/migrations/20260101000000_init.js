const TABLES_WITH_UPDATED_AT = [
  'administrators', 'companies', 'customers', 'categories', 'products',
  'inquiries', 'quotations', 'orders',
];

export async function up(knex) {
  await knex.raw(`
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$ LANGUAGE plpgsql;

CREATE SEQUENCE inquiry_ref_seq START 1;
CREATE SEQUENCE quotation_ref_seq START 1;
CREATE SEQUENCE order_ref_seq START 1;

CREATE TABLE administrators (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'ADMIN' CHECK (role IN ('SUPER_ADMIN','ADMIN','STAFF')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX administrators_email_uq ON administrators (lower(email));

CREATE TABLE companies (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  company_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX companies_name_uq ON companies (lower(name));

CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  company_id INT NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, email)
);
CREATE INDEX customers_company_idx ON customers (company_id);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  features JSONB NOT NULL DEFAULT '[]',
  indicative_min NUMERIC(12,2) CHECK (indicative_min >= 0),
  indicative_max NUMERIC(12,2) CHECK (indicative_max >= 0),
  moq INT NOT NULL DEFAULT 1 CHECK (moq >= 1),
  status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE','MADE_TO_ORDER','UNAVAILABLE','ARCHIVED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (indicative_max IS NULL OR indicative_min IS NULL OR indicative_max >= indicative_min)
);
CREATE INDEX products_category_idx ON products (category_id);
CREATE INDEX products_status_idx ON products (status);

CREATE TABLE product_images (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt TEXT,
  sort_order INT NOT NULL DEFAULT 0
);
CREATE INDEX product_images_product_idx ON product_images (product_id);

CREATE TABLE customization_options (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT
);
CREATE INDEX customization_options_product_idx ON customization_options (product_id);

CREATE TABLE gift_packages (
  id SERIAL PRIMARY KEY,
  packaging_style TEXT NOT NULL,
  colors TEXT,
  branding_notes TEXT,
  personal_message TEXT,
  occasion TEXT,
  package_count INT NOT NULL CHECK (package_count >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE gift_package_items (
  id SERIAL PRIMARY KEY,
  package_id INT NOT NULL REFERENCES gift_packages(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INT NOT NULL CHECK (quantity >= 1)
);
CREATE INDEX gift_package_items_pkg_idx ON gift_package_items (package_id);

CREATE TABLE inquiries (
  id SERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  company_id INT NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  source TEXT NOT NULL CHECK (source IN ('HOMEPAGE','PRODUCT','BUILDER','QUOTE_PAGE','CONTACT')),
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  occasion TEXT,
  estimated_quantity INT NOT NULL CHECK (estimated_quantity >= 1),
  budget_per_package NUMERIC(12,2) CHECK (budget_per_package >= 0),
  total_budget NUMERIC(14,2) CHECK (total_budget >= 0),
  budget_range TEXT NOT NULL DEFAULT 'Not specified',
  customization_requirements TEXT,
  delivery_location TEXT NOT NULL,
  preferred_delivery_date DATE,
  notes TEXT,
  gift_package_id INT REFERENCES gift_packages(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','UNDER_REVIEW','QUOTATION_PREPARATION','QUOTATION_SENT','NEGOTIATION','APPROVED','REJECTED','CLOSED')),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX inquiries_status_idx ON inquiries (status);
CREATE INDEX inquiries_created_idx ON inquiries (created_at);
CREATE INDEX inquiries_category_idx ON inquiries (category_id);
CREATE INDEX inquiries_company_idx ON inquiries (company_id);

CREATE TABLE inquiry_items (
  id SERIAL PRIMARY KEY,
  inquiry_id INT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INT NOT NULL CHECK (quantity >= 1)
);
CREATE INDEX inquiry_items_inquiry_idx ON inquiry_items (inquiry_id);
CREATE INDEX inquiry_items_product_idx ON inquiry_items (product_id);

CREATE TABLE inquiry_attachments (
  id SERIAL PRIMARY KEY,
  inquiry_id INT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX inquiry_attachments_inquiry_idx ON inquiry_attachments (inquiry_id);

CREATE TABLE quotations (
  id SERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  inquiry_id INT NOT NULL REFERENCES inquiries(id) ON DELETE RESTRICT,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','SENT','ACCEPTED','REJECTED','EXPIRED')),
  discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100),
  terms TEXT,
  notes TEXT,
  valid_until DATE,
  created_by INT REFERENCES administrators(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX quotations_inquiry_idx ON quotations (inquiry_id);
CREATE INDEX quotations_status_idx ON quotations (status);

CREATE TABLE quotation_items (
  id SERIAL PRIMARY KEY,
  quotation_id INT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  product_id INT REFERENCES products(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  quantity INT NOT NULL CHECK (quantity >= 1),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0)
);
CREATE INDEX quotation_items_quotation_idx ON quotation_items (quotation_id);

CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  quotation_id INT NOT NULL UNIQUE REFERENCES quotations(id) ON DELETE RESTRICT,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  stage TEXT NOT NULL DEFAULT 'AWAITING_ADVANCE_PAYMENT' CHECK (stage IN (
    'AWAITING_ADVANCE_PAYMENT','SUPPLIER_PROCUREMENT','CUSTOMIZATION','QUALITY_CONTROL','DELIVERY','COMPLETED','CANCELLED')),
  total_amount NUMERIC(14,2) NOT NULL CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX orders_stage_idx ON orders (stage);

CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INT REFERENCES products(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  quantity INT NOT NULL CHECK (quantity >= 1),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0)
);
CREATE INDEX order_items_order_idx ON order_items (order_id);

CREATE TABLE contact_messages (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  company_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX contact_messages_created_idx ON contact_messages (created_at);

CREATE TABLE admin_notes (
  id SERIAL PRIMARY KEY,
  inquiry_id INT NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
  admin_id INT REFERENCES administrators(id) ON DELETE SET NULL,
  note TEXT NOT NULL,
  is_qualification BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX admin_notes_inquiry_idx ON admin_notes (inquiry_id);

CREATE TABLE activity_logs (
  id SERIAL PRIMARY KEY,
  admin_id INT REFERENCES administrators(id) ON DELETE SET NULL,
  inquiry_id INT REFERENCES inquiries(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX activity_logs_inquiry_idx ON activity_logs (inquiry_id);
CREATE INDEX activity_logs_created_idx ON activity_logs (created_at);
`);

  for (const t of TABLES_WITH_UPDATED_AT) {
    await knex.raw(
      `CREATE TRIGGER trg_${t}_updated BEFORE UPDATE ON ${t} FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
    );
  }
}

export async function down(knex) {
  await knex.raw(`
DROP TABLE IF EXISTS activity_logs, admin_notes, contact_messages, order_items, orders,
  quotation_items, quotations, inquiry_attachments, inquiry_items, inquiries,
  gift_package_items, gift_packages, customization_options, product_images, products,
  categories, customers, companies, administrators CASCADE;
DROP SEQUENCE IF EXISTS inquiry_ref_seq, quotation_ref_seq, order_ref_seq;
DROP FUNCTION IF EXISTS set_updated_at();
`);
}
