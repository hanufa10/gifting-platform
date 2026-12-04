import { ZodError } from 'zod';
import multer from 'multer';
import { logger } from '../utils/logger.js';

export class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (req, res) => res.status(404).json({ error: 'Not found' });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const details = {};
    for (const i of err.issues) details[i.path.join('.') || '_'] = i.message;
    return res.status(400).json({ error: 'Please check the highlighted fields.', details });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 5 MB).' : 'File upload failed.';
    return res.status(400).json({ error: msg });
  }
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message, details: err.details });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
  logger.error('Unhandled error', { message: err?.message, stack: err?.stack, path: req.path });
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
