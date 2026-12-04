import rateLimit from 'express-rate-limit';

const make = (windowMin, max, message) =>
  rateLimit({ windowMs: windowMin * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, message: { error: message } });

export const apiLimiter = make(15, 600, 'Too many requests. Please slow down.');
export const formLimiter = make(60, 20, 'Too many submissions from this connection. Please try again later.');
export const loginLimiter = make(15, 10, 'Too many login attempts. Try again in 15 minutes.');
