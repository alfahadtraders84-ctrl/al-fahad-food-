const STORAGE_KEY = 'aff_full_v2';
const CUST_SESSION_KEY = 'aff_customer_session_v1';

const CATEGORIES = [
  { id: 'ALL', label: 'All', badge: 'Active' },
  { id: 'FAST_FOOD', label: 'Fast Food', badge: 'Active' },
  { id: 'BIRYANI', label: 'Biryani & Desi', badge: 'Active' },
  { id: 'BBQ', label: 'BBQ & Karahi', badge: 'Active' },
  { id: 'PIZZA', label: 'Pizza', badge: 'Active' },
  { id: 'BAKERY', label: 'Bakery & Sweets', badge: 'Active' },
  { id: 'MART', label: 'Grocery Mart', badge: 'Active' }
];

const HOME_CATEGORIES = CATEGORIES;

function makeFoodSvg(name, category = 'FAST_FOOD') {
  const palette = {
    FAST_FOOD: ['#f95b00', '#ffb703'],
    BIRYANI: ['#d97706', '#f59e0b'],
    BBQ: ['#991b1b', '#f97316'],
    PIZZA: ['#c2410c', '#fbbf24'],
    BAKERY: ['#be185d', '#fb7185'],
    MART: ['#0f766e', '#2dd4bf']
  };
  const [c1, c2] = palette[category] || ['#f95b00', '#ff7a29'];
  const label = String(name || 'Food').slice(0, 18).replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
    <rect width="320" height="180" rx="18" fill="#0d1524"/>
    <rect x="10" y="10" width="300" height="160" rx="14" fill="url(#g)" opacity="0.22"/>
    <text x="160" y="96" text-anchor="middle" fill="#f8fafc" font-family="Arial,sans-serif" font-size="20" font-weight="bold">${label}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

const DEFAULT_STATE = {
  settings: {
    brand: 'AL FAHAD FOOD',
    wa: '923000000000',
    freeAbove: 1500,
    notice: 'Free Delivery on Orders above Rs. 1500'
  },
  areas: {
    'Khangarh City (Home)': 100,
    'Shahjamal Road': 140,
    'Multan Road': 160
  },
  shops: [
    {
      id: 's1',
      name: 'Khangarh Food Hub',
      category: 'FAST_FOOD',
      rating: 4.8,
      time: '20-30 min',
      comm: 10,
      menu: [
        {
          id: 'm1',
          name: 'Crispy Zinger Burger',
          category: 'FAST_FOOD',
          desc: 'Crunchy chicken fillet with special sauce',
          variants: [
            { label: 'Regular', price: 380 },
            { label: 'Combo', price: 590 }
          ],
          image: makeFoodSvg('Zinger Burger', 'FAST_FOOD')
        }
      ]
    },
    {
      id: 's2',
      name: 'Khawaja Cuisine & BBQ',
      category: 'BIRYANI',
      rating: 4.9,
      time: '25-35 min',
      comm: 12,
      menu: [
        {
          id: 'm2',
          name: 'Chicken Biryani',
          category: 'BIRYANI',
          desc: 'Aromatic basmati rice with spicy chicken',
          variants: [
            { label: 'Half', price: 320 },
            { label: 'Full', price: 620 }
          ],
          image: makeFoodSvg('Chicken Biryani', 'BIRYANI')
        }
      ]
    }
  ],
  riders: [
    { id: 'r1', name: 'Ali Raza', phone: '03000000000', bike: 'CD-70' }
  ],
  shopAccounts: [
    { shopId: 's1', user: 'shop1', pass: 'Shop@123' },
    { shopId: 's2', user: 'shop2', pass: 'Shop@123' }
  ],
  riderAccounts: [
    { riderId: 'r1', user: 'rider1', pass: 'Rider@123' }
  ],
  customers: [],
  deals: [
    { id: 'd1', title: 'Zinger + Drink Deal', desc: 'Crispy burger with chilled drink', price: 550 }
  ],
  applications: [],
  orders: []
};

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultState();
    const parsed = JSON.parse(raw);
    const base = cloneDefaultState();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      areas: { ...base.areas, ...(parsed.areas || {}) },
      shops: Array.isArray(parsed.shops) ? parsed.shops : base.shops,
      riders: Array.isArray(parsed.riders) ? parsed.riders : base.riders,
      shopAccounts: Array.isArray(parsed.shopAccounts) ? parsed.shopAccounts : base.shopAccounts,
      riderAccounts: Array.isArray(parsed.riderAccounts) ? parsed.riderAccounts : base.riderAccounts,
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      deals: Array.isArray(parsed.deals) ? parsed.deals : base.deals,
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : []
    };
  } catch (_) {
    return cloneDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function parseVariants(rawText, fallbackPrice = 0) {
  const text = String(rawText || '').trim();
  const out = [];
  if (text) {
    text.split(',').forEach(part => {
      const idx = part.search(/[:\-]/);
      if (idx > -1) {
        const label = part.slice(0, idx).trim() || 'Standard';
        const price = Number(part.slice(idx + 1).replace(/[^\d.]/g, '')) || 0;
        if (price > 0) out.push({ label, price });
      } else {
        const price = Number(part.replace(/[^\d.]/g, '')) || 0;
        if (price > 0) out.push({ label: 'Standard', price });
      }
    });
  }
  if (!out.length && Number(fallbackPrice) > 0) {
    out.push({ label: 'Standard', price: Number(fallbackPrice) });
  }
  return out;
}

function ensureRoleAuth() {
  state = loadState();
  let changed = false;
  if (!Array.isArray(state.customers)) {
    state.customers = [];
    changed = true;
  }
  if (!Array.isArray(state.shopAccounts) || !state.shopAccounts.length) {
    state.shopAccounts = cloneDefaultState().shopAccounts;
    changed = true;
  }
  if (!Array.isArray(state.riderAccounts) || !state.riderAccounts.length) {
    state.riderAccounts = cloneDefaultState().riderAccounts;
    changed = true;
  }
  if (changed) saveState();
}

function getCustomerSession() {
  try {
    return JSON.parse(sessionStorage.getItem(CUST_SESSION_KEY) || 'null');
  } catch (_) {
    return null;
  }
}

function setCustomerSession(customer) {
  try {
    if (!customer) sessionStorage.removeItem(CUST_SESSION_KEY);
    else sessionStorage.setItem(CUST_SESSION_KEY, JSON.stringify(customer));
  } catch (_) {}
}

let state = loadState();
ensureRoleAuth();
