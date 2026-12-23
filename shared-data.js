const CATEGORIES = [
  { id:'ALL', label:'All', icon:'✨' },
  { id:'Fast Food', label:'Fast Food', icon:'🍔' },
  { id:'Desi Food', label:'Desi Food', icon:'🍛' },
  { id:'BBQ & Karahi', label:'BBQ & Karahi', icon:'🍗' },
  { id:'Pizza', label:'Pizza', icon:'🍕' },
  { id:'Bakery & Sweets', label:'Bakery & Sweets', icon:'🧁' },
  { id:'Drinks & Chai', label:'Drinks & Chai', icon:'🥤' },
  { id:'Grocery Mart', label:'Grocery Mart', icon:'🛒' },
  { id:'Pharmacy', label:'Pharmacy', icon:'💊' }
];

const DEFAULT_STATE = {
  settings: {
    brand: 'AL FAHAD FOOD',
    wa: '923117562049',
    freeAbove: 1500,
    notice: "🚀 Khangarh's Fast Delivery — Free Delivery above Rs. 1500 • WhatsApp: 0311-7562049"
  },
  areas: { 'Khangarh City':80, 'Shahjamal Road':120, 'Kot Addu Bypass':150 },
  city: 'Khangarh City', category: 'ALL', wallet: 0,
  cart: [], orders: [], applications: [], topups: [],
  riders: [{ id:'r1', name:'Ali Raza', phone:'0300-1234567', bike:'CD-70' }],
  deals: [
    { id:'d1', title:'Family Zinger Combo', desc:'4 Zinger + 1.5L Drink + Fries', price:1499, shopId:'s1' },
    { id:'d2', title:'Special Chicken Karahi', desc:'Full Karahi + 4 Naan + Raita', price:1650, shopId:'s2' }
  ],
  shops: [
    { id:'s1', name:'Khangarh Food Hub', category:'Fast Food', rating:4.8, time:'25-35 min', comm:10, menu:[
      { id:'m1', name:'Crispy Zinger Burger', category:'Fast Food', desc:'Double cheese & mayo', variants:[{label:'Single',price:380},{label:'Deal',price:580}] },
      { id:'m2', name:'Crown Crust Pizza', category:'Pizza', desc:'Loaded chicken & olives', variants:[{label:'Small',price:650},{label:'Medium',price:1050},{label:'Large',price:1450}] }
    ]},
    { id:'s2', name:'Khawaja Cuisine & BBQ', category:'BBQ & Karahi', rating:4.9, time:'30-45 min', comm:10, menu:[
      { id:'m3', name:'Chicken White Karahi', category:'BBQ & Karahi', desc:'Creamy butter style', variants:[{label:'Half',price:900},{label:'Full',price:1600}] },
      { id:'m4', name:'Special Biryani', category:'Desi Food', desc:'Fresh raita & salad', variants:[{label:'Single',price:280},{label:'Double',price:520}] }
    ]}
  ]
};

function loadState() {
  return JSON.parse(localStorage.getItem('aff_full_v2') || 'null') || JSON.parse(JSON.stringify(DEFAULT_STATE));
}
let state = loadState();
function saveState() { localStorage.setItem('aff_full_v2', JSON.stringify(state)); }

function makeFoodSvg(title, badge) {
  const t = String(title || 'Item').replace(/[<>&'"]/g, '').slice(0, 18);
  const b = String(badge || 'FRESH').replace(/[<>&'"]/g, '').slice(0, 14);
  const l = (t + ' ' + b).toLowerCase();
  const ic = /pizza/.test(l)?'🍕':/burger|zinger/.test(l)?'🍔':/biryani|rice/.test(l)?'🍛':/karahi|bbq/.test(l)?'🍗':/cake|sweet/.test(l)?'🧁':/drink|chai/.test(l)?'🥤':/mart|grocery/.test(l)?'🛒':'🍽️';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="240" height="160" rx="18" fill="#1e293b"/><text x="120" y="72" text-anchor="middle" font-size="44">${ic}</text><text x="120" y="114" text-anchor="middle" fill="#fff" font-size="14" font-weight="bold" font-family="Arial">${t}</text><text x="120" y="136" text-anchor="middle" fill="#fb923c" font-size="10" font-weight="bold" font-family="Arial">${b}</text></svg>`);
}

function parseVariants(rawVar, rawAmt) {
  let variants = [];
  if (rawVar && /:/.test(rawVar)) {
    rawVar.split(/[,|;]+/).forEach(p => {
      const [lbl, pr] = p.split(':');
      const num = Number(String(pr || '').replace(/[^\d.]/g, ''));
      if (lbl && num > 0) variants.push({ label:lbl.trim(), price:num });
    });
  } else if (rawAmt > 0) {
    variants.push({ label:rawVar || 'Standard', price:rawAmt });
  }
  return variants;
}
function ensureRoleAuth() {
  state = loadState();
  let changed = false;
  if (!Array.isArray(state.shopAccounts) || !state.shopAccounts.length) {
    state.shopAccounts = [
      { shopId: 's1', user: 'shop1', pass: 'Shop@123' },
      { shopId: 's2', user: 'shop2', pass: 'Shop@123' }
    ];
    changed = true;
  }
  if (!Array.isArray(state.riderAccounts) || !state.riderAccounts.length) {
    state.riderAccounts = [
      { riderId: 'r1', user: 'rider1', pass: 'Rider@123' }
    ];
    changed = true;
  }
  if (changed) saveState();
}
