const SUPABASE_URL = 'https://jomdhwifxmeyyqfhyoly.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_t_UeolDYPcm8Lw4yMol2KA_0HRXQr6C';

const db = (window.supabase && typeof window.supabase.createClient === 'function')
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const DISH_PHOTO_BANK = {
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&h=400&fit=crop',
  pizza: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&h=400&fit=crop',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&h=400&fit=crop',
  bbq: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&h=400&fit=crop',
  drink: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&h=400&fit=crop',
  dish: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&h=400&fit=crop',
  defaultShop: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=500&fit=crop'
};

function smartDishImage(dishName, customImageUrl = '', shopName = '') {
  if (customImageUrl && customImageUrl.trim()) return customImageUrl.trim();
  const txt = `${dishName || ''} ${shopName || ''}`.toLowerCase();
  let query = 'food';
  if (/burger|zinger/.test(txt)) query = 'burger';
  else if (/pizza/.test(txt)) query = 'pizza';
  else if (/biryani|rice|pulao/.test(txt)) query = 'biryani';
  else if (/karahi|tikka|bbq|kabab|chicken|mutton/.test(txt)) query = 'bbq,food';
  else if (/shawarma|roll|paratha/.test(txt)) query = 'wrap,food';
  else if (/drink|juice|tea|chai|coffee|shake/.test(txt)) query = 'drink,beverage';
  else if (/grocery|mart|store/.test(txt)) query = 'groceries';
  else if (/medicine|pharmacy|medical/.test(txt)) query = 'pharmacy';
  const seed = encodeURIComponent(`${shopName || 'aff'}-${dishName || 'item'}`);
  return `https://source.unsplash.com/500x400/?${encodeURIComponent(query)}&sig=${seed}`;
}

let appConfig = {
  id: 'default',
  company_name: 'AL FAHAD FOOD',
  company_address: 'Khangarh, Punjab',
  admin_sign_name: 'Muhammad Faisal Mustafa',
  stamp_text: 'AL FAHAD FOOD — OFFICIAL STAMP',
  logo_url: DISH_PHOTO_BANK.burger,
  call_phone: '03117562049',
  whatsapp_admin: '923117562049',
  apk_url: '',
  commission_percent: 15,
  platform_fee: 10,
  deal_text: 'Aaj Ki Special Deals — Khangarh',
  banner_text: 'Fresh & Fast Local Delivery in Khangarh',
  notice_text: 'Al Fahad Food service active!',
  announcement_text: 'Order directly from local shops & restaurants.',
  video_ad_title: '',
  video_ad_url: '',
  cities: ['Khangarh', 'Shahjamal', 'Kot Addu'],
  areas: [
    { area: 'Khangarh City', fee: 50 },
    { area: 'Shahjamal Road', fee: 80 },
    { area: 'Kot Addu Bypass', fee: 120 },
    { area: 'Civil Lines', fee: 60 },
    { area: 'Model Town', fee: 70 }
  ],
  rider_area_fees: [
    { area: 'Khangarh City', fee: 50 },
    { area: 'Shahjamal Road', fee: 80 },
    { area: 'Kot Addu Bypass', fee: 120 }
  ]
};

let allShops = [];
let allMenu = [];
let allOrders = [];
let allRiders = [];
let allPayouts = [];
let cart = [];
let selectedCity = 'Khangarh';
let selectedCategory = 'All';
let currentTab = 'home';
let currentAdminTab = 'orders';
let currentClientIp = '';
let currentClientGps = '';

function normalizeDigits(str) {
  return String(str || '').replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
}

function getAreaFee(areaName) {
  const found = (appConfig.areas || []).find(a => a.area === areaName);
  return found ? Number(found.fee || 50) : 50;
}

function applyConfigToUI() {
  const logo = appConfig.logo_url || DISH_PHOTO_BANK.burger;
  if (document.getElementById('splash-logo')) document.getElementById('splash-logo').src = logo;
  if (document.getElementById('header-logo-img')) document.getElementById('header-logo-img').src = logo;

  const citySel = document.getElementById('city-selector');
  if (citySel && Array.isArray(appConfig.cities) && appConfig.cities.length) {
    citySel.innerHTML = appConfig.cities.map(c => `<option value="${c}">${c}</option>`).join('');
    citySel.value = appConfig.cities.includes(selectedCity) ? selectedCity : appConfig.cities[0];
    selectedCity = citySel.value;
  }

  const areaSel = document.getElementById('cust-area');
  if (areaSel && Array.isArray(appConfig.areas) && appConfig.areas.length) {
    const prevVal = areaSel.value;
    areaSel.innerHTML = appConfig.areas.map(a => `<option value="${a.area}">${a.area} — Rs. ${a.fee}</option>`).join('');
    if (prevVal && appConfig.areas.some(a => a.area === prevVal)) areaSel.value = prevVal;
  }

  const bannerEl = document.getElementById('top-promo-banner');
  if (bannerEl) bannerEl.innerText = appConfig.banner_text || 'Fresh & Fast Local Delivery in Khangarh';

  const dealTextEl = document.getElementById('deals-headline');
  if (dealTextEl) dealTextEl.innerText = appConfig.deal_text || 'Aaj Ki Special Deals';

  const apkWrap = document.getElementById('apk-download-wrap');
  if (apkWrap) {
    if (appConfig.apk_url && appConfig.apk_url.trim()) {
      apkWrap.innerHTML = `<a href="${appConfig.apk_url.trim()}" target="_blank" rel="noopener" class="aff-btn px-3 py-1.5 rounded-xl text-xs inline-block">📲 Download Android App (APK)</a>`;
    } else {
      apkWrap.innerHTML = '';
    }
  }

  const callLink = document.getElementById('support-call-link');
  if (callLink && appConfig.call_phone) callLink.href = `tel:${appConfig.call_phone}`;

  const waLink = document.getElementById('support-wa-link');
  if (waLink && appConfig.whatsapp_admin) {
    waLink.href = `https://wa.me/${String(appConfig.whatsapp_admin).replace(/[^\d]/g, '')}`;
  }
}

async function loadConfigFromDB() {
  if (!db) {
    applyConfigToUI();
    return;
  }
  try {
    const { data, error } = await db.from('app_settings').select('*').eq('id', 'default').maybeSingle();
    if (!error && data) {
      appConfig = { ...appConfig, ...data };
      if (data.cities_json) {
        try { appConfig.cities = JSON.parse(data.cities_json); } catch (_) {}
      }
      if (data.area_fees_json) {
        try { appConfig.areas = JSON.parse(data.area_fees_json); } catch (_) {}
      }
      if (data.rider_area_fees_json) {
        try { appConfig.rider_area_fees = JSON.parse(data.rider_area_fees_json); } catch (_) {}
      }
    }
  } catch (_) {}
  applyConfigToUI();
}

async function captureClientMeta() {
  if (!currentClientIp) {
    try {
      const r = await fetch('https://api.ipify.org?format=json');
      const j = await r.json();
      if (j && j.ip) currentClientIp = j.ip;
    } catch (_) {}
  }
  if (!currentClientGps && navigator.geolocation) {
    try {
      currentClientGps = await new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          pos => resolve(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`),
          () => resolve(''),
          { timeout: 4000 }
        );
      });
    } catch (_) {}
  }
}

async function syncAllData() {
  if (!db) {
    if (typeof renderShopsList === 'function') renderShopsList();
    if (typeof renderCartAndSummary === 'function') renderCartAndSummary();
    return;
  }
  try {
    const [sRes, mRes, oRes, rRes, pRes] = await Promise.all([
      db.from('shops').select('*').order('search_priority', { ascending: false }).order('created_at', { ascending: false }),
      db.from('menu_items').select('*'),
      db.from('orders').select('*').order('created_at', { ascending: false }),
      db.from('riders').select('*').order('created_at', { ascending: false }),
      db.from('payouts').select('*').order('created_at', { ascending: false })
    ]);
    if (!sRes.error && sRes.data) allShops = sRes.data;
    if (!mRes.error && mRes.data) allMenu = mRes.data;
    if (!oRes.error && oRes.data) allOrders = oRes.data;
    if (!rRes.error && rRes.data) allRiders = rRes.data;
    if (!pRes.error && pRes.data) allPayouts = pRes.data;
  } catch (_) {}

  if (typeof renderShopsList === 'function') renderShopsList();
  if (typeof renderCartAndSummary === 'function') renderCartAndSummary();
  if (typeof renderOrdersTracking === 'function') renderOrdersTracking();
  if (typeof renderAdminStats === 'function' && window.adminUnlocked) renderAdminStats();
  if (typeof openAdminTab === 'function' && window.adminUnlocked) openAdminTab(currentAdminTab);
}

async function persistSettingsPatch(patch) {
  appConfig = { ...appConfig, ...patch };
  applyConfigToUI();
  if (!db) return true;
  const payload = {
    id: 'default',
    company_name: appConfig.company_name || 'AL FAHAD FOOD',
    company_address: appConfig.company_address || 'Khangarh, Punjab',
    admin_sign_name: appConfig.admin_sign_name || 'Muhammad Faisal Mustafa',
    stamp_text: appConfig.stamp_text || 'AL FAHAD FOOD — OFFICIAL STAMP',
    logo_url: appConfig.logo_url || DISH_PHOTO_BANK.burger,
    call_phone: appConfig.call_phone || '03117562049',
    whatsapp_admin: appConfig.whatsapp_admin || '923117562049',
    apk_url: appConfig.apk_url || '',
    commission_percent: Number(appConfig.commission_percent) || 15,
    platform_fee: Number(appConfig.platform_fee) || 10,
    deal_text: appConfig.deal_text || '',
    banner_text: appConfig.banner_text || '',
    notice_text: appConfig.notice_text || '',
    announcement_text: appConfig.announcement_text || '',
    cities_json: JSON.stringify(appConfig.cities || ['Khangarh']),
    area_fees_json: JSON.stringify(appConfig.areas || []),
    rider_area_fees_json: JSON.stringify(appConfig.rider_area_fees || []),
    updated_at: new Date().toISOString()
  };
  const { error } = await db.from('app_settings').upsert(payload, { onConflict: 'id' });
  if (error) {
    alert('Settings save error: ' + error.message);
    return false;
  }
  await loadConfigFromDB();
  return true;
}

window.addEventListener('DOMContentLoaded', async () => {
  applyConfigToUI();
  await loadConfigFromDB();
  await syncAllData();
  captureClientMeta();
});
      
