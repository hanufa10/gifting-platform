import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { escapeHtml as h } from '../utils/calc.js';

const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : null;

// Email failures are logged but never fail the customer's request.
async function send({ to, subject, html, replyTo }) {
  try {
    if (!transporter) {
      logger.info('EMAIL (SMTP not configured, logged only)', { to, subject });
      return false;
    }
    await transporter.sendMail({ from: env.mail.from, to, subject, html, replyTo });
    return true;
  } catch (e) {
    logger.error('Email send failed', { to, subject, message: e.message });
    return false;
  }
}

const wrap = (body) => `<div style="font-family:Georgia,serif;color:#1c2540;max-width:560px;margin:auto;padding:24px">
<h2 style="font-weight:normal;border-bottom:1px solid #c9b183;padding-bottom:12px">${h(env.brand.name)}</h2>${body}
<p style="color:#777;font-size:12px;margin-top:32px">${h(env.brand.name)} · ${h(env.brand.location)} · ${h(env.brand.phone)}</p></div>`;

export async function sendInquiryEmails(inq) {
  await send({
    to: env.mail.adminTo,
    replyTo: inq.email,
    subject: `New quotation request ${inq.reference} - ${inq.companyName}`,
    html: wrap(`<p>A new inquiry was submitted.</p><ul>
<li><b>Reference:</b> ${h(inq.reference)}</li><li><b>Company:</b> ${h(inq.companyName)} (${h(inq.companyType)})</li>
<li><b>Contact:</b> ${h(inq.contactName)}, ${h(inq.email)}, ${h(inq.phone)}</li>
<li><b>Quantity:</b> ${h(inq.estimatedQuantity)}</li><li><b>Source:</b> ${h(inq.source)}</li>
<li><b>Delivery:</b> ${h(inq.deliveryLocation)}</li></ul>`),
  });
  await send({
    to: inq.email,
    subject: `We received your inquiry (${inq.reference})`,
    html: wrap(`<p>Dear ${h(inq.contactName)},</p>
<p>Thank you for contacting ${h(env.brand.name)}. We have received your corporate gifting inquiry, reference <b>${h(inq.reference)}</b>.</p>
<p>Our team will review your requirements and get back to you with next steps. Please note that this message is an acknowledgment only: it is not an order confirmation, a price quotation or a guarantee of availability.</p>
<p>Kind regards,<br>${h(env.brand.name)}</p>`),
  });
}

export async function sendContactEmails(m) {
  await send({
    to: env.mail.adminTo,
    replyTo: m.email,
    subject: `Contact form: ${m.subject}`,
    html: wrap(`<p><b>${h(m.fullName)}</b> (${h(m.companyName || 'no company')}) &lt;${h(m.email)}&gt; ${h(m.phone || '')}</p><p>${h(m.message).replace(/\n/g, '<br>')}</p>`),
  });
  await send({
    to: m.email,
    subject: 'We received your message',
    html: wrap(`<p>Dear ${h(m.fullName)},</p><p>Thank you for getting in touch. We have received your message and will reply as soon as we can.</p><p>Kind regards,<br>${h(env.brand.name)}</p>`),
  });
}

export async function sendQuotationEmail({ to, name, reference, validUntil }) {
  return send({
    to,
    subject: `Your quotation ${reference}`,
    html: wrap(`<p>Dear ${h(name)},</p><p>Your quotation <b>${h(reference)}</b> is ready${validUntil ? ` and valid until ${h(validUntil)}` : ''}. We will share the full document with you directly. Please reply to this email with any questions.</p>`),
  });
}
