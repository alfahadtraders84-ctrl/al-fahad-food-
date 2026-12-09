const SUPABASE_URL = 'https://jomdhwifxmeyyqfhyoly.supabase.co';
const SUPABASE_KEY = 'sb_publishable_t_UeolDYPcm8Lw4yMol2KA_0HRXQr6C';
const ADMIN_PASS = 'Malik2049$';

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const DISH_PHOTO_BANK = {
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&h=400&fit=crop',
  pizza: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&h=400&fit=crop',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&h=400&fit=crop',
  shawarma: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=500&h=400&fit=crop',
  bbq: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&h=400&fit=crop',
  drink: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&h=400&fit=crop',
  defaultDish: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&h=400&fit=crop',
  defaultShop: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=500&fit=crop'
};

function smartDishImage(name, customUrl = '') {
  if (customUrl && customUrl.trim()) return customUrl.trim();
  const n = (name || '').toLowerCase();
  if (/burger|zinger|patty/.test(n)) return DISH_PHOTO_BANK.burger;
  if (/pizza/.test(n)) return DISH_PHOTO_BANK.pizza;
  if (/biryani|rice|pulao/.test(n)) return DISH_PHOTO_BANK.biryani;
  if (/shawarma|roll|wrap|paratha/.test(n)) return DISH_PHOTO_BANK.shawarma;
  if (/bbq|tikka|karahi|grill|kabab|chicken|steak/.test(n)) return DISH_PHOTO_BANK.bbq;
  if (/drink|juice|tea|chai|coffee|shake|lassi|cola/.test(n)) return DISH_PHOTO_BANK.drink;
  return DISH_PHOTO_BANK.defaultDish;
}

let appConfig = {
  id: 'default',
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
  rider_requirements: 'CNIC, Bike Registration, Driving Licence & Live Selfie',
  referral_bonus: 50,
  video_ad_title: '',
  video_ad_url: '',
  cities: ['Khangarh', 'Shahjamal', 'Kot Addu'],
  areas: [
    { area: 'Khangarh City', fee: 50 },
    { area: 'Model Town / Colony', fee: 70 },
    { area: 'Outer / Village Area', fee: 100 }
  ]
};

let allShops = [], allMenu = [], allOrders = [], allRiders = [], allPayouts = [];
let selectedShop = null, selectedCategory = 'All', cart = [], adminUnlocked = false, currentAdminTab = 'orders';
let deferredInstallPrompt = null;
let userProfile = JSON.parse(localStorage.getItem('aff_profile') || '{"name":"AL FAHAD","email":"alfahad12food@gmail.com","phone":"","wallet":0}');

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

async function bootApp() {
  setTimeout(() => { const b = document.getElementById('splash-bar'); if (b) b.style.width = '100%'; }, 100);
  setTimeout(() => { const s = document.getElementById('splash-screen'); if (s) s.classList.add('hidden'); }, 800);
  try {
    await loadConfigFromDB();
    await syncAllData();
  } catch (err) {
    console.error('Boot error:', err);
  }
  if (typeof renderProfileView === 'function') renderProfileView();
}

async function loadConfigFromDB() {
  const cached = localStorage.getItem('aff_config_cache');
  if (cached) {
    try { appConfig = { ...appConfig, ...JSON.parse(cached) }; } catch (_) {}
  }
  const { data, error } = await db.from('app_settings').select('*').eq('id', 'default').maybeSingle();
  if (!error && data) {
    appConfig = { ...appConfig, ...data };
    if (data.area_fees_json) {
      try { appConfig.areas = JSON.parse(data.area_fees_json); } catch (_) {}
    }
    if (data.cities_json) {
      try { appConfig.cities = JSON.parse(data.cities_json); } catch (_) {}
    }
    localStorage.setItem('aff_config_cache', JSON.stringify(appConfig));
  }
  applyConfigToUI();
}

async function persistSettingsPatch(patch) {
  appConfig = { ...appConfig, ...patch };
  localStorage.setItem('aff_config_cache', JSON.stringify(appConfig));
  applyConfigToUI();

  const row = {
    id: 'default',
    logo_url: appConfig.logo_url,
    call_phone: appConfig.call_phone,
    whatsapp_admin: appConfig.whatsapp_admin,
    apk_url: appConfig.apk_url,
    commission_percent: Number(appConfig.commission_percent) || 15,
    platform_fee: Number(appConfig.platform_fee) || 10,
    deal_text: appConfig.deal_text,
    banner_text: appConfig.banner_text,
    notice_text: appConfig.notice_text,
    announcement_text: appConfig.announcement_text,
    rider_requirements: appConfig.rider_requirements,
    referral_bonus: Number(appConfig.referral_bonus) || 50,
    video_ad_title: appConfig.video_ad_title,
    video_ad_url: appConfig.video_ad_url,
    cities_json: JSON.stringify(appConfig.cities || ['Khangarh']),
    area_fees_json: JSON.stringify(appConfig.areas || []),
    updated_at: new Date().toISOString()
  };

  const { error } = await db.from('app_settings').upsert(row, { onConflict: 'id' });
  if (error) {
    alert('Database save note: ' + error.message + ' (Changes local cache mein save ho gayi hain)');
    return false;
  }
  await loadConfigFromDB();
  return true;
}

function applyConfigToUI() {
  const logo = appConfig.logo_url || DISH_PHOTO_BANK.burger;
  const sLogo = document.getElementById('splash-logo');
  const hLogo = document.getElementById('header-logo-img');
  if (sLogo) sLogo.src = logo;
  if (hLogo) hLogo.src = logo;

  const city = (appConfig.cities && appConfig.cities[0]) || 'Khangarh';
  const sCity = document.getElementById('splash-city');
  const hArea = document.getElementById('header-area-label');
  if (sCity) sCity.innerText = city;
  if (hArea) hArea.innerText = city;

  const dealPill = document.getElementById('hero-deal-pill');
  if (dealPill) dealPill.innerText = `🏷️ ${appConfig.deal_text || 'Aaj Ki Special Deals'}`;

  const rTitle = document.getElementById('reward-title');
  const rSub = document.getElementById('reward-sub');
  if (rTitle && appConfig.banner_text) rTitle.innerText = appConfig.banner_text;
  if (rSub) rSub.innerText = appConfig.announcement_text || '';

  const chkArea = document.getElementById('chk-area');
  if (chkArea) {
    chkArea.innerHTML = (appConfig.areas || [])
      .map(a => `<option value="${a.area}" data-fee="${a.fee}">${a.area} — Rs. ${a.fee}</option>`).join('');
  }

  const adBox = document.getElementById('home-video-ad-box');
  if (adBox) {
    if (appConfig.video_ad_title || appConfig.video_ad_url) {
      adBox.classList.remove('hidden');
      const tEl = document.getElementById('home-video-ad-title');
      const uEl = document.getElementById('home-video-ad-url');
      if (tEl) tEl.innerText = appConfig.video_ad_title || 'Featured Video';
      if (uEl) uEl.innerText = appConfig.video_ad_url || '';
    } else {
      adBox.classList.add('hidden');
    }
  }
}

async function syncAllData() {
  const [sRes, mRes, oRes, rRes, pRes] = await Promise.all([
    db.from('shops').select('*').order('created_at', { ascending: false }),
    db.from('menu_items').select('*'),
    db.from('orders').select('*').order('created_at', { ascending: false }),
    db.from('riders').select('*').order('created_at', { ascending: false }),
    db.from('payouts').select('*').order('created_at', { ascending: false })
  ]);

  if (sRes.data) allShops = sRes.data;
  if (mRes.data) allMenu = mRes.data;
  if (oRes.data) allOrders = oRes.data;
  if (rRes.data) allRiders = rRes.data;
  if (pRes.data) allPayouts = pRes.data;

  if (typeof renderShopsList === 'function') renderShopsList();
  if (typeof renderOrdersView === 'function') renderOrdersView();
  if (typeof renderProfileView === 'function') renderProfileView();
  if (adminUnlocked && typeof renderAdminStats === 'function' && typeof openAdminTab === 'function') {
    renderAdminStats();
    openAdminTab(currentAdminTab);
  }
}

function cycleCityArea() {
  const cities = appConfig.cities && appConfig.cities.length ? appConfig.cities : ['Khangarh'];
  const el = document.getElementById('header-area-label');
  if (!el) return;
  const cur = el.innerText;
  el.innerText = cities[(cities.indexOf(cur) + 1) % cities.length];
}

function openWhatsAppAdmin() {
  window.open(`https://wa.me/${appConfig.whatsapp_admin || '923117562049'}`, '_blank');
}

function openDrawerMenu() {
  const choice = prompt('1 = Admin Panel\n2 = Download / Install App\n3 = Hotel / Rider Hisab', '1');
  if (choice === '1' && typeof switchBottomTab === 'function') switchBottomTab('admin');
  else if (choice === '2') triggerAppDownload();
  else if (choice === '3' && typeof openPartnerPortal === 'function') openPartnerPortal();
}

async function triggerAppDownload() {
  if (appConfig.apk_url && appConfig.apk_url.trim()) {
    window.open(appConfig.apk_url.trim(), '_blank');
    return;
  }
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    return;
  }
  alert('📲 Browser ke ⋮ menu se "Install app" ya "Add to Home screen" dabayein.');
  }
  
