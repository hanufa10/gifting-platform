# Database schema (summary)

Migration: `server/migrations/20260101000000_init.js` (raw SQL, includes `updated_at` triggers).

- administrators(role: SUPER_ADMIN/ADMIN/STAFF)
- companies 1-n customers (unique company name, unique email per company)
- categories 1-n products 1-n product_images, customization_options
- gift_packages 1-n gift_package_items -> products
- inquiries -> company, customer, category, gift_package; unique `reference`, unique `idempotency_key`; status, source, budget_range
  - inquiry_items, inquiry_attachments, admin_notes (is_qualification), activity_logs
- quotations -> inquiry, customer; quotation_items (unit_price, quantity, product optional)
- orders (unique per quotation) with stage: AWAITING_ADVANCE_PAYMENT, SUPPLIER_PROCUREMENT, CUSTOMIZATION, QUALITY_CONTROL, DELIVERY, COMPLETED, CANCELLED; order_items
- contact_messages
- Sequences: inquiry_ref_seq, quotation_ref_seq, order_ref_seq

Products are archived, never hard-deleted, so past inquiries and quotations keep valid references.
