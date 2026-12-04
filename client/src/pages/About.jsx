import { CtaLink } from '../components/ui.jsx';
import { brand } from '../config/brand.config.js';

const steps = [
  ['Listen', 'We learn about your people, your occasion and your budget.'],
  ['Curate', 'We propose products and packaging that fit your brand.'],
  ['Quote', 'You receive a clear written quotation with no surprises.'],
  ['Source and personalise', 'Once approved, we source, brand and quality-check every item.'],
  ['Deliver', 'Your gifts arrive beautifully presented and on schedule.'],
];

export default function About() {
  return (
    <div>
      <section className="container-page section max-w-3xl">
        <h1>About {brand.name}</h1>
        <p className="mt-6 text-lg">{brand.name} is a new corporate gifting studio in {brand.contact.location}. We help organisations show appreciation to their employees, clients and partners through gifts that are thoughtfully chosen, personalised and presented with care.</p>
        <p className="mt-4">We are at the beginning of our journey and work on an order-by-order basis: every project is sourced and customised specifically for you.</p>
      </section>
      <section className="bg-sand py-16">
        <div className="container-page grid gap-10 md:grid-cols-2">
          <div><h2>Our mission</h2><p className="mt-3">To make business gifting simple, personal and dependable for organisations in Ethiopia.</p></div>
          <div><h2>Our vision</h2><p className="mt-3">A market where a well-chosen gift is a natural part of building lasting professional relationships.</p></div>
        </div>
      </section>
      <section className="container-page section">
        <h2>How we think about gifting</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <p><b className="font-serif text-xl text-navy">Personal over generic.</b><br />A gift should say something about the giver and the receiver. We offer branding, messages and packaging tailored to you.</p>
          <p><b className="font-serif text-xl text-navy">Quality you can verify.</b><br />We quality-check items before delivery and are upfront about what can and cannot be customised.</p>
          <p><b className="font-serif text-xl text-navy">Honest pricing.</b><br />Website prices are indicative. You always receive a written quotation before committing.</p>
        </div>
        <h2 className="mt-16">Our process</h2>
        <ol className="mt-8 space-y-5">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-sm text-ivory">{i + 1}</span><p><b className="text-navy">{t}.</b> {d}</p></li>
          ))}
        </ol>
        <div className="mt-12"><CtaLink to="/quote" variant="gold">Request a corporate quote</CtaLink></div>
      </section>
    </div>
  );
}
