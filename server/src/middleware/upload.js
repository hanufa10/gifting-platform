import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { AppError } from './error.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
export const PRIVATE_DIR = path.join(root, 'private'); // logos: never served statically
export const PUBLIC_PRODUCTS_DIR = path.join(root, 'public', 'products');
fs.mkdirSync(PRIVATE_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_PRODUCTS_DIR, { recursive: true });

const MAX = 5 * 1024 * 1024;
const LOGO_TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'application/pdf': '.pdf' };
const IMAGE_TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };

const build = (dir, allowed) =>
  multer({
    limits: { fileSize: MAX, files: 1 },
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      // Random server-side name; the user's filename is never used on disk.
      filename: (req, file, cb) => cb(null, crypto.randomUUID() + (allowed[file.mimetype] || '')),
    }),
    fileFilter: (req, file, cb) =>
      allowed[file.mimetype] ? cb(null, true) : cb(new AppError(400, 'Unsupported file type.')),
  });

export const uploadLogo = build(PRIVATE_DIR, LOGO_TYPES).single('logo');
const productImageUpload = multer({
  limits: { fileSize: MAX, files: 1 },
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) =>
    IMAGE_TYPES[file.mimetype]
      ? cb(null, true)
      : cb(new AppError(400, 'Unsupported file type.')),
});

export const uploadProductImage = productImageUpload.single('image');

// Verify the real file contents (magic bytes) match an allowed type.
export function hasValidSignature(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  const isPng = b.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isJpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isPdf = b.slice(0, 4).toString() === '%PDF';
  const isWebp = b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP';
  return isPng || isJpg || isPdf || isWebp;
}
export function hasValidImageBuffer(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer)) return false;

  if (mimetype === 'image/png') {
    return buffer.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  }

  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimetype === 'image/webp') {
    return buffer.slice(0, 4).toString() === 'RIFF'
      && buffer.slice(8, 12).toString() === 'WEBP';
  }

  return false;
}
export function removeFile(filePath) {
  fs.promises.unlink(filePath).catch(() => {});
}
