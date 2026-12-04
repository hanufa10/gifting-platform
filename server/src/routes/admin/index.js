import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import auth from './auth.js';
import inquiries from './inquiries.js';
import catalog from './catalog.js';
import { quotations, orders } from './quotations.js';
import customers from './customers.js';
import analytics from './analytics.js';

const r = Router();
r.use(auth); // /login, /logout, /me (login is public, /me guards itself)
r.use(requireAdmin); // everything below needs an authenticated admin
r.use('/inquiries', inquiries);
r.use('/', catalog); // /categories, /products
r.use('/quotations', quotations);
r.use('/orders', orders);
r.use('/customers', customers);
r.use('/', analytics); // /dashboard, /analytics, /contact-messages
export default r;
