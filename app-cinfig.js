const SUPABASE_URL = 'https://jomdhwifxmeyyqfhyoly.supabase.co';
const SUPABASE_KEY = 'sb_publishable_t_UeolDYPcm8Lw4yMol2KA_0HRXQr6C';
const ADMIN_PASS = 'Malik2049$';

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

let appConfig = {
  logo_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=140&h=140&fit=crop',
  call_phone: '03117562049',
  whatsapp_admin: '923117562049',
  apk_url: '',
  commission_percent: 15,
  platform_fee: 10,
  deal_text: '50% OFF — Aaj Ki Deal',
  banner_text: 'Get exclusive Reward — Join and Make First Order Get Reward',
  notice_text: 'Al Fahad Food Khangarh service open!',
  announcement_text: 'Fast delivery across Khangarh!',
  rider_requirements: 'CNIC, Bike Registration, Driving Licence & Live Selfie',
  referral_bonus: 50,
  video_ad_title: '',
  video_ad_url: '',
  cities: ['Khangarh', 'Shahjamal', 'Kot Adu'],
  areas: [
    { area: 'Khangarh City', fee: 50 },
    { area: 'Model Town / Colony', fee: 70 },
    { area: 'Outer / Village Area', fee: 100 }
  ]
};

let allShops = [], allMenu = [], allOrders = [], allRiders = [];
let selectedShop = null, cart = [], urduMode = false, adminUnlocked = false, currentAdminTab = 'orders';
let userProfile = JSON.parse(localStorage.getItem('aff_profile') || '{"name":"AL FAHAD","email":"alfahad12food@gmail.com","phone":"","wallet":0}');

async function bootApp() {
  setTimeout(() => { const b = document.getElementById('splash-bar'); if (b) b.style.width = '100%'; }, 120);
  setTimeout(() => { const s = document.getElementById('splash-screen'); if (s) s.classList.add('hidden'); }, 900);

  await loadConfigFromDB();
  await syncAllData();
  renderProfileView();
}

async function loadConfigFromDB() {
  const { data } = await db.from('app_settings').select('*').eq('id', 'default').single();
  if (data) {
    appConfig = { ...appConfig, ...data };
    if (data.area_fees_json) {
      try { appConfig.areas = JSON.parse(data.area_fees_json); } catch (_) {}
    }
    if (data.cities_json) {
      try { appConfig.cities = JSON.parse(data.cities_json); } catch (_) {}
    }
  }
  applyConfigToUI();
}

function applyConfigToUI() {
  document.getElementById('splash-logo').src = appConfig.logo_url;
  document.getElementById('splash-city').innerText = (appConfig.cities && appConfig.cities[0]) || 'Khangarh';
  document.getElementById('header-area-label').innerText = (appConfig.cities && appConfig.cities[0]) || 'Khangarh';
  document.getElementById('header-call-btn').href = `tel:${(appConfig.call_phone || '03000000000').replace(/\s+/g, '')}`;
  document.getElementById('hero-deal-pill').innerText = `🏷️ ${appConfig.deal_text || '50% OFF — Aaj Ki Deal'}`;
  document.getElementById('chk-area').innerHTML = (appConfig.areas || [])
    .map(a => `<option value="${a.area}" data-fee="${a.fee}">${a.area} — Rs. ${a.fee}</option>`).join('');

  if (appConfig.video_ad_title || appConfig.video_ad_url) {
    document.getElementById('home-video-ad-box').classList.remove('hidden');
    document.getElementById('home-video-ad-title').innerText = appConfig.video_ad_title || 'Featured Video Ad';
    document.getElementById('home-video-ad-url').innerText = appConfig.video_ad_url || '';
  }
}

async function syncAllData() {
  const [sRes, mRes, oRes, rRes] = await Promise.all([
    db.from('shops').select('*').order('created_at', { ascending: false }),
    db.from('menu_items').select('*'),
    db.from('orders').select('*').order('created_at', { ascending: false }),
    db.from('riders').select('*').order('created_at', { ascending: false })
  ]);
  allShops = sRes.data || [];
  allMenu = mRes.data || [];
  allOrders = oRes.data || [];
  allRiders = rRes.data || [];

  renderShopsList();
  renderOrdersView();
  renderProfileView();
  if (adminUnlocked) {
    renderAdminStats();
    openAdminTab(currentAdminTab);
  }
}

function cycleCityArea() {
  const cities = appConfig.cities && appConfig.cities.length ? appConfig.cities : ['Khangarh'];
  const cur = document.getElementById('header-area-label').innerText;
  const next = cities[(cities.indexOf(cur) + 1) % cities.length];
  document.getElementById('header-area-label').innerText = next;
}

function toggleUrduMode() {
  urduMode = !urduMode;
  document.getElementById('urdu-toggle-btn').innerText = urduMode ? 'EN' : 'اردو';
  document.getElementById('hero-heading').innerHTML = urduMode
    ? 'آپ کا پسندیدہ کھانا، <span class="text-orange-500">تیز ڈیلیوری</span> کے ساتھ'
    : 'Your Favorite Food, <span class="text-orange-500">Delivered</span> Fast';
}

function openWhatsAppAdmin() {
  window.open(`https://wa.me/${appConfig.whatsapp_admin || '923000000000'}`, '_blank');
}

function openNoticesModal() {
  alert(`📢 Notice: ${appConfig.notice_text}\n🔔 Announcement: ${appConfig.announcement_text}`);
}

function openDrawerMenu() {
  const choice = prompt('Menu:\n1 = Admin Panel\n2 = Download App\n3 = Call to Order', '1');
  if (choice === '1') switchBottomTab('admin');
  else if (choice === '2') triggerAppDownload();
  else if (choice === '3') window.location.href = `tel:${appConfig.call_phone || '03000000000'}`;
}

function triggerAppDownload() {
  if (appConfig.apk_url && appConfig.apk_url.trim()) {
    const a = document.createElement('a');
    a.href = appConfig.apk_url.trim();
    a.download = 'Al-Fahad-Food.apk';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    alert('📲 Admin Panel -> Cities/Settings se APK link add karein, ya browser se Add to Home Screen dabayein.');
  }
  }
