import PDFDocument from 'pdfkit';
import { env } from '../config/env.js';
import { quoteTotals } from '../utils/calc.js';

const money = (n) => `ETB ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function streamQuotePdf(res, q) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${q.reference}.pdf"`);
  doc.pipe(res);

  doc.font('Times-Roman').fontSize(22).fillColor('#1c2540').text(env.brand.name);
  doc.fontSize(10).fillColor('#666').text(`${env.brand.location}  |  ${env.brand.phone}`);
  doc.moveDown(1.5).fontSize(16).fillColor('#1c2540').text('QUOTATION');
  doc.fontSize(10).fillColor('#333')
    .text(`Reference: ${q.reference}`)
    .text(`Date: ${new Date(q.created_at).toISOString().slice(0, 10)}`)
    .text(`Valid until: ${q.valid_until ? new Date(q.valid_until).toISOString().slice(0, 10) : 'Not specified'}`);
  doc.moveDown().text(`Prepared for: ${q.customer_name} (${q.company_name})`).text(q.customer_email);
  doc.moveDown();

  const x = [50, 290, 350, 450];
  doc.font('Times-Bold').text('Item', x[0], doc.y, { continued: false });
  const headerY = doc.y - 12;
  doc.text('Qty', x[1], headerY).text('Unit price', x[2], headerY).text('Total', x[3], headerY);
  doc.moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).strokeColor('#c9b183').stroke();
  doc.moveDown(0.5).font('Times-Roman');
  for (const i of q.items) {
    const y = doc.y;
    doc.text(i.description, x[0], y, { width: 230 });
    const after = doc.y;
    doc.text(String(i.quantity), x[1], y).text(money(i.unit_price), x[2], y, { width: 95 }).text(money(i.quantity * i.unit_price), x[3], y, { width: 95 });
    doc.y = Math.max(after, y + 14);
    if (doc.y > 720) doc.addPage();
  }
  const t = quoteTotals(q.items, q.discount_percent);
  doc.moveDown().font('Times-Roman');
  doc.text(`Subtotal: ${money(t.subtotal)}`, { align: 'right' });
  if (t.discount > 0) doc.text(`Discount (${Number(q.discount_percent)}%): -${money(t.discount)}`, { align: 'right' });
  doc.font('Times-Bold').fontSize(12).text(`Total: ${money(t.total)}`, { align: 'right' });
  doc.font('Times-Roman').fontSize(10);
  if (q.terms) doc.moveDown(2).font('Times-Bold').text('Terms and conditions').font('Times-Roman').text(q.terms);
  if (q.notes) doc.moveDown().font('Times-Bold').text('Notes').font('Times-Roman').text(q.notes);
  doc.end();
}
