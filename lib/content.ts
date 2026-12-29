import type { Category, Service } from './types';

const photo = (id: string, width = 1200): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=80`;

export const IMAGES = {
  hero: photo('1600334089648-b0d9d3028eb2', 2200),
  ritual: photo('1544161515-4ab6ce6db874', 1400),
  cta: photo('1507652313519-d4e9174996dd', 2000),
};

export const CATEGORIES: { id: Category; label: string; blurb: string; image: string }[] = [
  { id: 'massage', label: 'Massage', blurb: 'Warm oil, slow pressure, quiet rooms.', image: photo('1519823551278-64ac92734fb1') },
  { id: 'medical_spa', label: 'Medical spa', blurb: 'Clinician-led aesthetic treatments.', image: photo('1616394584738-fc6e612e71b9') },
  { id: 'skin', label: 'Skin & facial', blurb: 'Rituals that leave skin luminous.', image: photo('1570172619644-dfd03ed5d881') },
  { id: 'thermal', label: 'Thermal & bath', blurb: 'Steam, heat and still water.', image: photo('1507652313519-d4e9174996dd') },
  { id: 'wellness', label: 'Wellness', blurb: 'Restore body and breath.', image: photo('1545205597-3d9d02c29597') },
];

export const categoryOf = (id: Category) => CATEGORIES.find(c => c.id === id) ?? CATEGORIES[4];

const sample = (id: string, name: string, category: Category, minutes: number, price: number, description: string): Service => ({
  id, name, category, duration_minutes: minutes, price_pkr: price, description,
  studio_id: 'demo', studios: { name: 'Sample Wellness Studio', address: 'Islamabad' },
});

export const SAMPLE_SERVICES: Service[] = [
  sample('demo-1', 'Candlelight Aromatherapy Massage', 'massage', 60, 5000, 'Warm botanical oils and unhurried, flowing strokes.'),
  sample('demo-2', 'Rose Radiance Facial', 'skin', 50, 4000, 'A considered skin-care ritual tailored to your needs.'),
  sample('demo-3', 'Thermal Retreat', 'thermal', 90, 7500, 'Steam, heat and rest in a calm, private setting.'),
  sample('demo-4', 'Skin Renewal Consultation', 'medical_spa', 45, 6000, 'A clinician-led assessment and treatment plan.'),
  sample('demo-5', 'Deep Tissue Release', 'massage', 90, 7000, 'Focused, firm work for tired backs and shoulders.'),
  sample('demo-6', 'Breath & Restore', 'wellness', 60, 3500, 'Guided relaxation to slow everything down.'),
];
