import { z } from 'zod';

const optStr = (max) => z.string().trim().max(max).optional().nullable();
const optNum = z.coerce.number().min(0).max(1_000_000_000).optional().nullable();
const phone = z.string().trim().min(7, 'Enter a valid phone number').max(30).regex(/^[+\d\s()-]+$/, 'Enter a valid phone number');

export const SOURCES = ['HOMEPAGE', 'PRODUCT', 'BUILDER', 'QUOTE_PAGE', 'CONTACT'];
export const INQUIRY_STATUSES = ['NEW', 'UNDER_REVIEW', 'QUOTATION_PREPARATION', 'QUOTATION_SENT', 'NEGOTIATION', 'APPROVED', 'REJECTED', 'CLOSED'];

export const inquirySchema = z.object({
  companyName: z.string().trim().min(2, 'Company name is required').max(160),
  contactName: z.string().trim().min(2, 'Contact name is required').max(120),
  email: z.string().trim().email('Enter a valid email').max(200),
  phone,
  companyType: z.string().trim().min(2, 'Select a company type').max(80),
  categoryId: z.coerce.number().int().positive().optional().nullable(),
  occasion: optStr(100),
  estimatedQuantity: z.coerce.number({ invalid_type_error: 'Enter a quantity' }).int().min(1, 'Quantity must be at least 1').max(1_000_000),
  budgetPerPackage: optNum,
  totalBudget: optNum,
  customizationRequirements: optStr(3000),
  deliveryLocation: z.string().trim().min(2, 'Delivery location is required').max(200),
  preferredDeliveryDate: z
    .string()
    .optional()
    .nullable()
    .refine((v) => !v || (!Number.isNaN(Date.parse(v)) && new Date(v) >= new Date(new Date().toDateString())), 'Choose a date that is today or later'),
  notes: optStr(3000),
  source: z.enum(SOURCES).default('QUOTE_PAGE'),
  idempotencyKey: z.string().uuid().optional(),
  items: z
    .array(z.object({ productId: z.coerce.number().int().positive(), quantity: z.coerce.number().int().min(1).max(1_000_000) }))
    .max(50)
    .default([]),
  package: z
    .object({
      packagingStyle: z.string().trim().min(1).max(120),
      colors: optStr(200),
      brandingNotes: optStr(1000),
      personalMessage: optStr(1000),
      occasion: optStr(100),
      packageCount: z.coerce.number().int().min(1).max(1_000_000),
    })
    .optional()
    .nullable(),
});

export const contactSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required').max(120),
  companyName: optStr(160),
  email: z.string().trim().email('Enter a valid email').max(200),
  phone: phone.optional().or(z.literal('')),
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  message: z.string().trim().min(10, 'Please write at least 10 characters').max(4000),
});

export const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(200) });

export const statusSchema = z.object({ status: z.enum(INQUIRY_STATUSES) });
export const noteSchema = z.object({ note: z.string().trim().min(1).max(3000), isQualification: z.boolean().default(false) });

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(''),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  categoryId: z.coerce.number().int().positive(),
  description: z.string().max(5000).default(''),
  features: z.array(z.string().trim().min(1).max(200)).max(20).default([]),
  indicativeMin: z.coerce.number().min(0).nullable().optional(),
  indicativeMax: z.coerce.number().min(0).nullable().optional(),
  moq: z.coerce.number().int().min(1).default(1),
  status: z.enum(['AVAILABLE', 'MADE_TO_ORDER', 'UNAVAILABLE', 'ARCHIVED']).default('AVAILABLE'),
  customizationOptions: z.array(z.object({ name: z.string().trim().min(1).max(120), description: z.string().max(300).optional().nullable() })).max(20).default([]),
  imageUrls: z.array(z.string().trim().max(500).regex(/^(\/|https?:\/\/)/, 'Image URL must start with / or http(s)://')).max(10).default([]),
});

export const quotationSchema = z.object({
  inquiryId: z.coerce.number().int().positive().optional(),
  items: z
    .array(z.object({ productId: z.coerce.number().int().positive().nullable().optional(), description: z.string().trim().min(1).max(300), quantity: z.coerce.number().int().min(1), unitPrice: z.coerce.number().min(0) }))
    .min(1, 'Add at least one line item')
    .max(100),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  terms: optStr(5000),
  notes: optStr(2000),
  validUntil: z.string().optional().nullable().refine((v) => !v || !Number.isNaN(Date.parse(v)), 'Invalid date'),
});

export const quotationStatusSchema = z.object({ status: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED']) });
export const orderStageSchema = z.object({
  stage: z.enum(['AWAITING_ADVANCE_PAYMENT', 'SUPPLIER_PROCUREMENT', 'CUSTOMIZATION', 'QUALITY_CONTROL', 'DELIVERY', 'COMPLETED', 'CANCELLED']),
});
