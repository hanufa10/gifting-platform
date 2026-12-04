// Sample catalogue. Prices are ILLUSTRATIVE (ETB) and must be confirmed by quotation.
const categories = [
  ['employee-appreciation', 'Employee Appreciation Gifts', 'Recognise milestones, performance and loyalty with gifts that feel personal.'],
  ['employee-welcome-kits', 'Employee Welcome Kits', 'A considered first-day experience for every new team member.'],
  ['executive-vip', 'Executive and VIP Gifts', 'Refined pieces for leadership, partners and honoured guests.'],
  ['client-appreciation', 'Client Appreciation Gifts', 'Say thank you to the clients who make your business possible.'],
  ['event-conference', 'Event and Conference Gifts', 'Memorable giveaways and delegate packs for events of any size.'],
  ['promotional-merchandise', 'Promotional Merchandise', 'Branded everyday items your audience will actually use.'],
  ['seasonal-holiday', 'Seasonal and Holiday Gifts', 'Festive gifting for Ethiopian New Year, Christmas, Eid, Easter and more.'],
  ['custom-gift-boxes', 'Customized Gift Boxes', 'Bespoke boxes built around your brand, budget and occasion.'],
];

// [categorySlug, name, description, features[], min, max, moq, status, options[]]
const products = [
  ['employee-appreciation', 'Recognition Gift Set', 'A curated set with a ceramic mug, notebook and a handwritten-style thank you card.', ['Ceramic mug', 'Hardcover notebook', 'Thank you card', 'Gift-ready packaging'], 1800, 2800, 25, 'MADE_TO_ORDER', ['Logo on mug', 'Custom card message', 'Box colour']],
  ['employee-appreciation', 'Wellness Break Hamper', 'Ethiopian coffee, herbal tea and honey presented in a keepsake basket.', ['Local coffee', 'Herbal tea', 'Honey jar', 'Woven basket'], 2200, 3500, 20, 'MADE_TO_ORDER', ['Branded ribbon', 'Custom message card']],
  ['employee-welcome-kits', 'New Joiner Welcome Kit', 'Everything for a confident first day: notebook, pen, tote and water bottle.', ['Notebook', 'Metal pen', 'Cotton tote', 'Insulated bottle'], 2500, 4200, 20, 'MADE_TO_ORDER', ['Logo on all items', 'Name personalisation', 'Box colour']],
  ['employee-welcome-kits', 'Desk Starter Pack', 'A tidy desk set with organiser, mouse pad and planner.', ['Desk organiser', 'Mouse pad', 'Weekly planner'], 1500, 2400, 30, 'MADE_TO_ORDER', ['Logo printing', 'Colour selection']],
  ['executive-vip', 'Executive Leather Folio', 'Genuine leather folio with pen loop and card slots.', ['Genuine leather', 'Pen loop', 'Card slots', 'Gift box'], 4500, 7500, 10, 'MADE_TO_ORDER', ['Hot-foil logo', 'Name embossing', 'Leather colour']],
  ['executive-vip', 'Heritage Coffee Collection', 'Single-origin Ethiopian coffee with a brewing set in a wooden presentation box.', ['Single-origin beans', 'Brewing set', 'Wooden box'], 5500, 9000, 10, 'MADE_TO_ORDER', ['Engraved lid', 'Custom label']],
  ['client-appreciation', 'Thank You Gourmet Box', 'Dates, nuts, chocolate and honey in a magnetic-closure box.', ['Dried fruit and nuts', 'Chocolate', 'Honey', 'Magnetic box'], 2800, 4800, 15, 'MADE_TO_ORDER', ['Logo on lid', 'Personal note card']],
  ['client-appreciation', 'Signature Desk Calendar Set', 'Premium desk calendar with matching notebook and pen.', ['Desk calendar', 'Notebook', 'Pen'], 1600, 2600, 30, 'AVAILABLE', ['Logo printing', 'Custom dates and holidays']],
  ['event-conference', 'Delegate Welcome Pack', 'Lanyard, notebook, pen and tote for conference delegates.', ['Printed lanyard', 'Notebook', 'Pen', 'Tote bag'], 900, 1800, 100, 'MADE_TO_ORDER', ['Event branding', 'Colour selection']],
  ['event-conference', 'Event Giveaway Bundle', 'Compact giveaways: keyring, pen and sticker pack.', ['Keyring', 'Pen', 'Stickers'], 300, 700, 200, 'MADE_TO_ORDER', ['Logo printing']],
  ['promotional-merchandise', 'Branded Tote Bag', 'Heavy cotton tote with screen-printed logo.', ['Cotton canvas', 'Screen print', 'Reinforced handles'], 250, 600, 100, 'MADE_TO_ORDER', ['Logo printing', 'Bag colour']],
  ['promotional-merchandise', 'Insulated Bottle', 'Stainless steel bottle with laser-engraved logo.', ['Stainless steel', 'Keeps drinks hot or cold', 'Laser engraving'], 600, 1300, 50, 'MADE_TO_ORDER', ['Laser engraving', 'Bottle colour']],
  ['seasonal-holiday', 'Festive Celebration Hamper', 'Seasonal treats and decor for the holidays.', ['Seasonal treats', 'Decor item', 'Greeting card'], 3000, 6000, 15, 'MADE_TO_ORDER', ['Holiday selection', 'Branded card']],
  ['seasonal-holiday', 'New Year Gift Set', 'Planner, candle and treats to welcome the new year.', ['Planner', 'Scented candle', 'Treats'], 2000, 3600, 20, 'MADE_TO_ORDER', ['Logo on planner', 'Greeting card']],
  ['custom-gift-boxes', 'Bespoke Rigid Gift Box', 'Rigid box in your colours and finish, ready to be filled with your selection.', ['Rigid board', 'Custom colour', 'Ribbon or magnet closure'], 400, 1200, 50, 'MADE_TO_ORDER', ['Box colour', 'Foil logo', 'Insert style']],
  ['custom-gift-boxes', 'Keepsake Wooden Box', 'Engraved wooden box for premium gifting.', ['Solid wood', 'Laser engraving', 'Felt lining'], 900, 2200, 25, 'MADE_TO_ORDER', ['Engraving', 'Wood finish']],
];

export async function seed(knex) {
  await knex.transaction(async (trx) => {
    const existing = await trx('categories').count('* as n').first();
    if (Number(existing.n) > 0) return;
    const catIds = {};
    for (const [i, [slug, name, description]] of categories.entries()) {
      const [row] = await trx('categories').insert({ slug, name, description, sort_order: i }).returning('id');
      catIds[slug] = row.id;
    }
    for (const [cat, name, description, features, min, max, moq, status, options] of products) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const [p] = await trx('products')
        .insert({ category_id: catIds[cat], slug, name, description, features: JSON.stringify(features), indicative_min: min, indicative_max: max, moq, status })
        .returning('id');
      // Placeholder image paths: drop real photos into client/public/images/products/<slug>.jpg
      await trx('product_images').insert({ product_id: p.id, url: `/images/products/${slug}.jpg`, alt: name, sort_order: 0 });
      if (options.length) await trx('customization_options').insert(options.map((o) => ({ product_id: p.id, name: o })));
    }
  });
}
