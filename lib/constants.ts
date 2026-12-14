export const SUBCITIES = [
  'Bole',
  'Yeka',
  'Kirkos',
  'Arada',
  'Lideta',
  'Nifas Silk-Lafto',
  'Kolfe Keranio',
  'Gullele',
  'Addis Ketema',
  'Akaky Kaliti',
  'Lemi Kura',
] as const;

// Mass-market-first price presets (ETB/month)
export const PRICE_PRESETS = [
  { min: undefined, max: 10000 },
  { min: 10000, max: 20000 },
  { min: 20000, max: 40000 },
  { min: 40000, max: 80000 },
  { min: 80000, max: undefined },
] as const;

export const BED_OPTIONS = [0, 1, 2, 3] as const;

export type Hood = {
  name: string;
  subcity: (typeof SUBCITIES)[number];
  lat: number;
  lng: number;
};

// Approximate centers of well-known Addis neighborhoods, used for the post
// wizard's map default and for seeding.
export const HOODS: Hood[] = [
  { name: 'Bole Medhanealem', subcity: 'Bole', lat: 9.012, lng: 38.786 },
  { name: 'Bole Michael', subcity: 'Bole', lat: 8.995, lng: 38.775 },
  { name: 'Gerji', subcity: 'Bole', lat: 9.005, lng: 38.815 },
  { name: 'Megenagna', subcity: 'Yeka', lat: 9.02, lng: 38.801 },
  { name: 'CMC', subcity: 'Yeka', lat: 9.024, lng: 38.836 },
  { name: 'Summit', subcity: 'Yeka', lat: 9.005, lng: 38.855 },
  { name: 'Kotebe', subcity: 'Yeka', lat: 9.033, lng: 38.83 },
  { name: 'Ayat', subcity: 'Lemi Kura', lat: 9.028, lng: 38.873 },
  { name: 'Bole Arabsa', subcity: 'Lemi Kura', lat: 8.978, lng: 38.86 },
  { name: 'Kazanchis', subcity: 'Kirkos', lat: 9.018, lng: 38.77 },
  { name: 'Meskel Flower', subcity: 'Kirkos', lat: 8.996, lng: 38.76 },
  { name: 'Piassa', subcity: 'Arada', lat: 9.035, lng: 38.75 },
  { name: 'Arat Kilo', subcity: 'Arada', lat: 9.033, lng: 38.763 },
  { name: 'Mexico', subcity: 'Lideta', lat: 9.01, lng: 38.743 },
  { name: 'Sarbet', subcity: 'Nifas Silk-Lafto', lat: 8.993, lng: 38.735 },
  { name: 'Gotera', subcity: 'Nifas Silk-Lafto', lat: 8.977, lng: 38.757 },
  { name: 'Lebu', subcity: 'Nifas Silk-Lafto', lat: 8.95, lng: 38.72 },
  { name: 'Jemo', subcity: 'Nifas Silk-Lafto', lat: 8.94, lng: 38.7 },
  { name: 'Ayer Tena', subcity: 'Kolfe Keranio', lat: 8.98, lng: 38.687 },
  { name: 'Shiro Meda', subcity: 'Gullele', lat: 9.06, lng: 38.75 },
  { name: 'Merkato', subcity: 'Addis Ketema', lat: 9.03, lng: 38.74 },
  { name: 'Saris', subcity: 'Akaky Kaliti', lat: 8.95, lng: 38.76 },
  { name: 'Tulu Dimtu', subcity: 'Akaky Kaliti', lat: 8.87, lng: 38.79 },
];

export const PROPERTY_TYPES = [
  'APARTMENT',
  'CONDOMINIUM',
  'HOUSE',
  'STUDIO',
  'ROOM',
  'GROUND_PLUS',
] as const;
