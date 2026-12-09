const SUPABASE_URL = 'https://jomdhwifxmeyyqfhyoly.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_t_UeolDYPcm8Lw4yMol2KA_0HRXQr6C';

let db = null;
if (window.supabase && typeof window.supabase.createClient === 'function') {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
window.db = db;

const DISH_PHOTO_BANK = {
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&h=400&fit=crop',
  pizza: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&h=400&fit=crop',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&h=400&fit=crop',
  bbq: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&h=400&fit=crop',
  drink: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&h=400&fit=crop',
  dish: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&h=400&fit=crop',
  defaultShop: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=500&fit=crop'
};

function smartDishImage(dishName, customImageUrl, shopName) {
  if (customImageUrl && String(customImageUrl).trim()) return String(customImageUrl).trim();
  const txt = ((dishName || '') + ' ' + (shopName || '')).toLowerCase();
  let query = 'food';
  if (txt.indexOf('burger') > -1 || txt.indexOf('zinger') > -1) query = 'burger';
  else if (txt.indexOf('pizza') > -1) query = 'pizza';
  else if (txt.indexOf('biryani') > -1 || txt.indexOf('rice') > -1 || txt.indexOf('pulao') > -1) query = 'biryani';
  else if (txt.indexOf('karahi') > -1 || txt.indexOf('tikka') > -1 || txt.indexOf('bbq') > -1 || txt.indexOf('kabab') > -1) query = 'bbq,food';
  else if (txt.indexOf('drink') > -1 || txt.indexOf('juice') > -1 || txt.indexOf('tea') > -1 || txt.indexOf('chai') > -1) query = 'drink,beverage';
  else if (txt.indexOf('grocery') > -1 || txt.indexOf('mart') > -1) query = 'groceries';
  else if (txt.indexOf('medicine') > -1 || txt.indexOf('pharmacy') > -1) query = 'pharmacy';
  const seed = encodeURIComponent((shopName || 'aff') + '-' + (dishName || 'item'));
  return 'https://source.unsplash.com/500x400/?' + encodeURIComponent(query) + '&sig=' + seed;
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

window.allShops = allShops;
window.allMenu = allMenu;
window.allOrders = allOrders;
window.allRiders = allRiders;
window.cart = cart;
window.appConfig = appConfig;

function normalizeDigits(str) {
  return String(str || '')
    .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 1632); })
    .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 1776); });
}

function getAreaFee(areaName) {
  const list = Array.isArray(appConfig.areas) ? appConfig.areas : [];
  const found = list.find(function (a) { return a.area === areaName; });
  return found ? Number(found.fee || 50) : 50;
}

function hideSplashSafely() {
  const sp = document.getElementById('splash-screen') || document.getElementById('splash');
  if (sp) sp.style.display = 'none';
}

function applyConfigToUI() {
  window.appConfig = appConfig;
  const logo = appConfig.logo_url || DISH_PHOTO_BANK.burger;
  if (document.getElementById('splash-logo')) document.getElementById('splash-logo').src = logo;
  if (document.getElementById('header-logo-img')) document.getElementById('header-logo-img').src = logo;

  const citySel = document.getElementById('city-selector');
  if (citySel && Array.isArray(appConfig.cities) && appConfig.cities.length) {
    citySel.innerHTML = appConfig.cities.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
    citySel.value = appConfig.cities.indexOf(selectedCity) > -1 ? selectedCity : appConfig.cities[0];
    selectedCity = citySel.value;
  }

  const areaSel = document.getElementById('cust-area');
  if (areaSel && Array.isArray(appConfig.areas) && appConfig.areas.length) {
    const prevVal = areaSel.value;
    areaSel.innerHTML = appConfig.areas.map(function (a) { return '<option value="' + a.area + '">' + a.area + ' — Rs. ' + a.fee + '</option>'; }).join('');
    if (prevVal && appConfig.areas.some(function (a) { return a.area === prevVal; })) areaSel.value = prevVal;
  }

  const bannerEl = document.getElementById('top-promo-banner');
  if (bannerEl) bannerEl.innerText = appConfig.banner_text || 'Fresh & Fast Local Delivery in Khangarh';

  const dealTextEl = document.getElementById('deals-headline');
  if (dealTextEl) dealTextEl.innerText = appConfig.deal_text || 'Aaj Ki Special Deals';

  const apkWrap = document.getElementById('apk-download-wrap');
  if (apkWrap) {
    if (appConfig.apk_url && String(appConfig.apk_url).trim()) {
      apkWrap.innerHTML = '<a href="' + String(appConfig.apk_url).trim() + '" target="_blank" rel="noopener" class="aff-btn px-3 py-1.5 rounded-xl text-xs inline-block">📲 Download Android App (APK)</a>';
    } else {
      apkWrap.innerHTML = '';
    }
  }

  const callLink = document.getElementById('support-call-link');
  if (callLink && appConfig.call_phone) callLink.href = 'tel:' + appConfig.call_phone;

  const waLink = document.getElementById('support-wa-link');
  if (waLink && appConfig.whatsapp_admin) {
    waLink.href = 'https://wa.me/' + String(appConfig.whatsapp_admin).replace(/[^\d]/g, '');
  }
}

async function loadConfigFromDB() {
  if (!db) {
    applyConfigToUI();
    return;
  }
  try {
    const res = await db.from('app_settings').select('*').eq('id', 'default').maybeSingle();
    if (!res.error && res.data) {
      appConfig = Object.assign({}, appConfig, res.data);
      if (res.data.cities_json) { try { appConfig.cities = JSON.parse(res.data.cities_json); } catch (e) {} }
      if (res.data.area_fees_json) { try { appConfig.areas = JSON.parse(res.data.area_fees_json); } catch (e) {} }
      if (res.data.rider_area_fees_json) { try { appConfig.rider_area_fees = JSON.parse(res.data.rider_area_fees_json); } catch (e) {} }
    }
  } catch (e) {}
  applyConfigToUI();
}

async function captureClientMeta() {
  if (!currentClientIp) {
    try {
      const r = await fetch('https://api.ipify.org?format=json');
      const j = await r.json();
      if (j && j.ip) currentClientIp = j.ip;
    } catch (e) {}
  }
  if (!currentClientGps && navigator.geolocation) {
    try {
      currentClientGps = await new Promise(function (resolve) {
        navigator.geolocation.getCurrentPosition(
          function (pos) { resolve(pos.coords.latitude.toFixed(5) + ', ' + pos.coords.longitude.toFixed(5)); },
          function () { resolve(''); },
          { timeout: 3500 }
        );
      });
    } catch (e) {}
  }
}

async function syncAllData() {
  if (!db && window.supabase && typeof window.supabase.createClient === 'function') {
    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    window.db = db;
  }
  if (!db) {
    if (typeof renderShopsList === 'function') renderShopsList();
    if (typeof renderCartAndSummary === 'function') renderCartAndSummary();
    return;
  }
  try {
    const results = await Promise.all([
      db.from('shops').select('*').order('search_priority', { ascending: false }).order('created_at', { ascending: false }),
      db.from('menu_items').select('*'),
      db.from('orders').select('*').order('created_at', { ascending: false }),
      db.from('riders').select('*').order('created_at', { ascending: false }),
      db.from('payouts').select('*').order('created_at', { ascending: false })
    ]);
    if (!results[0].error && results[0].data) { allShops = results[0].data; window.allShops = allShops; }
    if (!results[1].error && results[1].data) { allMenu = results[1].data; window.allMenu = allMenu; }
    if (!results[2].error && results[2].data) { allOrders = results[2].data; window.allOrders = allOrders; }
    if (!results[3].error && results[3].data) { allRiders = results[3].data; window.allRiders = allRiders; }
    if (!results[4].error && results[4].data) allPayouts = results[4].data;
  } catch (e) {}

  if (typeof renderShopsList === 'function') renderShopsList();
  if (typeof renderCartAndSummary === 'function') renderCartAndSummary();
  if (typeof renderOrdersTracking === 'function') renderOrdersTracking();
}

setTimeout(hideSplashSafely, 1000);

window.addEventListener('DOMContentLoaded', function () {
  applyConfigToUI();
  if (typeof renderShopsList === 'function') renderShopsList();
  if (typeof renderCartAndSummary === 'function') renderCartAndSummary();
  setTimeout(hideSplashSafely, 800);
  loadConfigFromDB().then(function () { return syncAllData(); }).then(function () {
    hideSplashSafely();
    captureClientMeta();
  }).catch(function () {
    hideSplashSafely();
  });
});
        
