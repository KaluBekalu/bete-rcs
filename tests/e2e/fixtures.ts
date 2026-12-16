import en from '../../messages/en.json';

// Shared fixtures for the e2e suite: no bare strings inside specs. UI labels
// come straight from the en message catalog so copy changes can't silently
// desync the tests.

export const ADMIN = {
  email: process.env.SEED_ADMIN_EMAIL,
  password: process.env.SEED_ADMIN_PASSWORD,
};

// Test phone numbers are built from a counter in a zero-filled range, so none
// can belong to a real person.
const testPhone = (n: number) => `09${String(n).padStart(8, '0')}`;

// One phone per flow: dev login upserts by phone, so reused numbers keep the
// database tidy across runs while flows stay isolated from each other.
export const USERS = {
  plainRenter: { name: 'E2E Renter', phone: testPhone(501) },
  explicitRenter: { name: 'E2E Renter', phone: testPhone(502) },
  profileRenter: { name: 'E2E Renter', phone: testPhone(503) },
  landlord: { name: 'E2E Landlord', phone: testPhone(601) },
  favoriter: { name: 'E2E Renter', phone: testPhone(602) },
};

export const PATHS = {
  home: '/',
  enHome: '/en',
  login: '/en/login',
  listings: '/en/listings',
  listingsCheap: '/en/listings?max=10000',
  listingsImpossible: '/en/listings?min=99999900',
  missingListing: '/en/listing/does-not-exist',
  areas: '/en/areas',
  areaBole: '/en/areas/bole',
  areaMissing: '/en/areas/atlantis',
  post: '/en/post',
  my: '/en/my',
  profile: '/en/profile',
  saved: '/en/saved',
  admin: '/en/admin',
};

export const URLS = {
  login: /\/login/,
  loginNextProfile: /\/login\?next=\/profile/,
  loginNextPost: /\/login\?next=\/post/,
  listings: /\/en\/listings/,
  post: /\/en\/post/,
  admin: /\/en\/admin/,
  adminExact: /\/admin$/,
  listingDetail: /\/listing\//,
};

export const LABELS = {
  devSignIn: /developer sign-in/i,
  continue: en.post.continue,
  publish: en.post.publish,
  successTitle: en.post.successTitle,
  viewListing: en.post.viewListing,
  apartment: en.types.APARTMENT,
};

export const SELECTORS = {
  listingCard: 'a[href*="/listing/"]',
  telLink: 'a[href^="tel:"]',
  feedLink: 'a[href*="/listings"]',
  uploadedThumb: 'img[src*="/uploads/"]',
  fileInput: 'input[type="file"]',
  saveToggle: 'button[aria-pressed]',
  emailForm: 'form:has(input[name="password"])',
  devForm: 'details form',
};

export const POSTING = {
  bedrooms: '2',
  price: '24500',
  priceShown: /24,500/,
  photo: { name: 'e2e-home.jpg', mimeType: 'image/jpeg', width: 320, height: 240, background: '#0e7a4a' },
};

export const TEXT = {
  ethiopic: /[ሀ-፿]/,
  homesEn: /homes?/i,
  etb: /ETB/i,
  anyDigit: /\d/,
};
