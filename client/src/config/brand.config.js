// ONE place to rebrand: name, colours, contact details and shared option lists.
// Colours are "R G B" triples so Tailwind opacity utilities keep working.
export const brand = {
  name: 'Maison Abay Gifting', // temporary, fictional name
  shortName: 'Maison Abay',
  tagline: 'Thoughtful Gifting. Meaningful Business Relationships.',
  contact: {
    email: 'hananfatih012@gmail.com',
    phone: '+251 960294573',
    location: 'Addis Ababa, Ethiopia',
    hours: 'Monday to Friday, 8:30 am to 5:30 pm',
  },
  currency: 'ETB',
  colors: {
    ivory: '250 246 238',
    sand: '239 231 215',
    navy: '27 36 64',
    gold: '176 143 82',
    ink: '58 62 78',
  },
};

export const COMPANY_TYPES = ['Hotel or hospitality', 'Bank or financial institution', 'NGO or international organisation', 'Technology company', 'Manufacturing or trading', 'Healthcare', 'Education', 'Government or public body', 'Other'];

export const OCCASIONS = ['Employee recognition', 'New employee welcome', 'Year-end appreciation', 'Client appreciation', 'Executive or VIP gifting', 'Conference or event', 'Ethiopian New Year', 'Christmas or Genna', 'Eid', 'Easter or Fasika', 'Product launch', 'Other'];

export const PACKAGING = [
  { id: 'Classic rigid box', blurb: 'Sturdy lift-off lid with ribbon.' },
  { id: 'Magnetic closure box', blurb: 'Soft-touch finish and a magnetic flap.' },
  { id: 'Wooden keepsake box', blurb: 'Engraved lid, felt-lined interior.' },
  { id: 'Eco kraft box', blurb: 'Recycled board with a natural finish.' },
];

export const BOX_COLORS = [
  { name: 'Ivory', hex: '#F3ECDD' }, { name: 'Navy', hex: '#1B2440' }, { name: 'Charcoal', hex: '#3A3E4E' },
  { name: 'Champagne', hex: '#CDB68A' }, { name: 'Forest green', hex: '#2F4A3A' }, { name: 'Burgundy', hex: '#5E2430' },
];

export function applyBrand() {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(brand.colors)) root.style.setProperty(`--c-${k}`, v);
  document.title = `${brand.name} | Corporate Gifting`;
}
