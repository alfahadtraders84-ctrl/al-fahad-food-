window.selectedShopId = null;

function showSuccessToast(msg) {
  const wrap = document.getElementById('aff-success-toast');
  const txt = document.getElementById('aff-success-toast-text');
  if (!wrap || !txt) return;
  txt.innerText = msg || 'Success';
  wrap.classList.remove('hidden');
  clearTimeout(window.__affToastTimer);
  window.__affToastTimer = setTimeout(function () {
    wrap.classList.add('hidden');
  }, 1800);
}

function readImageAsBase64(inputEl) {
  return new Promise(function (resolve) {
    if (!inputEl || !inputEl.files || !inputEl.files[0]) {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onload = function () { resolve(reader.result || ''); };
    reader.onerror = function () { resolve(''); };
    reader.readAsDataURL(inputEl.files[0]);
  });
}

function triggerAppDownload() {
  const apk = (window.appConfig && window.appConfig.apk_url) ? String(window.appConfig.apk_url).trim() : '';
  if (apk) {
    window.open(apk, '_blank', 'noopener');
    return;
  }
  alert('Al Fahad Food Android App jald release hogi! Abhi aap web app se direct order kar sakte hain.');
}

function openWhatsAppAdmin() {
  const num = String((window.appConfig && window.appConfig.whatsapp_admin) || '923117562049').replace(/[^\d]/g, '');
  const city = window.selectedCity || 'Khangarh';
  const msg = encodeURIComponent('Assalam-o-Alaikum Al Fahad Food (' + city + '), mujhe madad chahiye.');
  window.open('https://wa.me/' + num + '?text=' + msg, '_blank', 'noopener');
}

function openPartnerPortal(mode) {
  switchCustomerTab('profile');
  renderProfileSection();
  const el = document.getElementById('profile-registration-box');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
  if (mode === 'hisab') {
    alert('Hisab / Partner & Rider Registration section khul gaya hai.');
  }
}

function openCheckoutView() {
  switchCustomerTab('checkout');
}

function switchCustomerTab(tab) {
  const target = tab || 'home';
  window.currentTab = target;
  ['home', 'checkout', 'orders', 'deals', 'profile'].forEach(function (t) {
    const sec = document.getElementById('tab-sec-' + t);
    if (sec) sec.classList.toggle('hidden', t !== target);
    const navBtn = document.querySelector('[data-custtab="' + t + '"]');
    if (navBtn) navBtn.classList.toggle('active', t === target);
  });
  if (target === 'home') renderShopsList();
  if (target === 'checkout') renderCartAndSummary();
  if (target === 'orders') renderOrdersTracking();
  if (target === 'deals') renderDealsSection();
  if (target === 'profile') renderProfileSection();
}

function switchBottomTab(tab) {
  switchCustomerTab(tab);
}

function openShopMenu(shopId) {
  window.selectedShopId = shopId || null;
  renderShopsList();
}

function backToAllShops() {
  window.selectedShopId = null;
  renderShopsList();
}

function selectCategory(cat) {
  window.selectedCategory = cat || 'All';
  window.selectedShopId = null;
  document.querySelectorAll('[data-cat]').forEach(function (btn) {
    btn.classList.toggle('active', btn.getAttribute('data-cat') === window.selectedCategory);
  });
  renderShopsList();
}

function setCategoryFilter(cat) {
  selectCategory(cat);
}

function resetShopFilter() {
  window.selectedCategory = 'All';
  window.selectedShopId = null;
  const searchEl = document.getElementById('shop-search-input');
  if (searchEl) searchEl.value = '';
  document.querySelectorAll('[data-cat]').forEach(function (btn) {
    btn.classList.toggle('active', btn.getAttribute('data-cat') === 'All');
  });
  renderShopsList();
}

function getShopCommissionPercent(shop) {
  const shopComm = shop ? Number(shop.commission_percent) : NaN;
  if (!Number.isNaN(shopComm) && shopComm >= 0 && shop.commission_percent !== null && shop.commission_percent !== undefined && String(shop.commission_percent).trim() !== '') {
    return shopComm;
  }
  return Number((window.appConfig && window.appConfig.commission_percent) || 15);
}

function renderShopsList() {
  const container = document.getElementById('shops-list');
  const prodBox = document.getElementById('selected-shop-products-box');
  const backBtn = document.getElementById('back-to-shops-btn');
  const catBar = document.getElementById('category-filter-bar');
  const titleEl = document.getElementById('shops-heading-title');
  const subEl = document.getElementById('shops-heading-sub');
  if (!container || !prodBox) return;

  const searchInput = document.getElementById('shop-search-input');
  const searchVal = (searchInput && searchInput.value ? searchInput.value : '').trim().toLowerCase();
  const shopsList = Array.isArray(window.allShops) ? window.allShops : [];
  const menuList = Array.isArray(window.allMenu) ? window.allMenu : [];
  const activeCat = window.selectedCategory || 'All';
  const cityName = window.selectedCity || 'Khangarh';

  const visibleShops = shopsList
    .filter(function (s) { return !s.is_blocked && s.is_approved !== false; })
    .filter(function (s) {
      const cat = String(s.category || '').toLowerCase();
      const nm = String(s.name || '').toLowerCase();
      const catOk = activeCat === 'All' || cat.indexOf(activeCat.toLowerCase()) > -1;
      const qOk = !searchVal || nm.indexOf(searchVal) > -1 || cat.indexOf(searchVal) > -1;
      return catOk && qOk;
    })
    .sort(function (a, b) { return Number(Boolean(b.search_priority)) - Number(Boolean(a.search_priority)); });

  const activeShop = window.selectedShopId ? visibleShops.find(function (s) { return String(s.id) === String(window.selectedShopId); }) : null;

  if (activeShop) {
    container.classList.add('hidden');
    prodBox.classList.remove('hidden');
    if (backBtn) backBtn.classList.remove('hidden');
    if (catBar) catBar.classList.add('hidden');
    if (titleEl) titleEl.innerText = activeShop.name;
    if (subEl) subEl.innerText = (activeShop.category || 'Restaurant') + ' • ' + cityName;

    const shopMenu = menuList.filter(function (m) { return String(m.shop_id) === String(activeShop.id); });
    const shopImg = activeShop.image_url || (window.DISH_PHOTO_BANK && window.DISH_PHOTO_BANK.defaultShop) || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=500&fit=crop';
    const isOpen = activeShop.is_open !== false;

    prodBox.innerHTML =
      '<div class="aff-card p-3.5 space-y-3">' +
        '<div class="flex gap-3 items-center">' +
          '<img src="' + shopImg + '" alt="' + activeShop.name + '" class="w-16 h-16 rounded-xl object-cover border border-slate-800 shrink-0" />' +
          '<div class="flex-1 min-w-0 text-xs">' +
            '<div class="flex flex-wrap items-center gap-1.5">' +
              '<h4 class="font-black text-sm text-white truncate">' + activeShop.name + '</h4>' +
              '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ' + (isOpen ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300') + '">' + (isOpen ? 'Open' : 'Closed') + '</span>' +
            '</div>' +
            (activeShop.offer_text ? '<p class="text-amber-300 font-bold mt-1">🎁 ' + activeShop.offer_text + '</p>' : '') +
          '</div>' +
        '</div>' +
        '<div class="space-y-2 pt-2 border-t border-slate-800/80">' +
          (shopMenu.length ? shopMenu.map(function (item) {
            const dishImg = item.image_url || (typeof smartDishImage === 'function' ? smartDishImage(item.name, '', activeShop.name) : 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&h=400&fit=crop');
            return (
              '<div class="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 text-xs">' +
                '<div class="flex items-center gap-2.5 min-w-0">' +
                  '<img src="' + dishImg + '" alt="' + item.name + '" class="w-12 h-12 rounded-lg object-cover shrink-0" />' +
                  '<div class="min-w-0">' +
                    '<p class="font-bold text-white truncate">' + item.name + '</p>' +
                    '<p class="text-orange-400 font-extrabold">Rs. ' + Number(item.price || 0) + '</p>' +
                  '</div>' +
                '</div>' +
                '<div class="flex items-center gap-1.5 shrink-0">' +
                  '<button type="button" onclick="addToCart(\'' + item.id + '\', \'' + activeShop.id + '\', false)" ' + (!isOpen ? 'disabled style="opacity:0.4"' : '') + ' class="bg-slate-800 border border-slate-700 text-white font-bold px-2.5 py-1.5 rounded-lg">+ Add</button>' +
                  '<button type="button" onclick="addToCart(\'' + item.id + '\', \'' + activeShop.id + '\', true)" ' + (!isOpen ? 'disabled style="opacity:0.4"' : '') + ' class="aff-btn px-3 py-1.5 rounded-lg">Buy</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') : '<p class="text-xs text-slate-400">Is shop ki products jald add hongi.</p>') +
        '</div>' +
      '</div>';
    return;
  }

  container.classList.remove('hidden');
  prodBox.classList.add('hidden');
  prodBox.innerHTML = '';
  if (backBtn) backBtn.classList.add('hidden');
  if (catBar) catBar.classList.remove('hidden');
  if (titleEl) titleEl.innerText = 'All Shops';
  if (subEl) subEl.innerText = 'Tap any shop to view its products & menu';

  if (!visibleShops.length) {
    container.innerHTML = '<div class="aff-card p-4 text-xs text-slate-400">Is waqt koi hotel/shop available nahi hai.</div>';
    return;
  }

  container.innerHTML = visibleShops.map(function (shop) {
    const countItems = menuList.filter(function (m) { return String(m.shop_id) === String(shop.id); }).length;
    const shopImg = shop.image_url || (window.DISH_PHOTO_BANK && window.DISH_PHOTO_BANK.defaultShop) || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=500&fit=crop';
    const isOpen = shop.is_open !== false;
    return (
      '<button type="button" onclick="openShopMenu(\'' + shop.id + '\')" class="aff-card p-3.5 flex gap-3 items-center text-left w-full hover:border-orange-500/60 transition">' +
        '<img src="' + shopImg + '" alt="' + shop.name + '" class="w-16 h-16 rounded-xl object-cover border border-slate-800 shrink-0" />' +
        '<div class="flex-1 min-w-0 text-xs">' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<h3 class="font-black text-sm text-white truncate">' + shop.name + '</h3>' +
            (shop.search_priority ? '<span class="bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded-full text-[10px] font-bold">⭐ Featured</span>' : '') +
            '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ' + (isOpen ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300') + '">' + (isOpen ? 'Open' : 'Closed') + '</span>' +
          '</div>' +
          '<p class="text-slate-400 mt-0.5">' + (shop.category || 'Restaurant') + ' • ' + cityName + ' • ' + countItems + ' items</p>' +
          (shop.offer_text ? '<p class="text-amber-300 font-bold mt-1">🎁 ' + shop.offer_text + '</p>' : '') +
        '</div>' +
        '<span class="text-orange-400 font-black text-xs shrink-0">Open →</span>' +
      '</button>'
    );
  }).join('');
}

function addToCart(dishId, shopId, goCheckout) {
  const menuList = Array.isArray(window.allMenu) ? window.allMenu : [];
  const shopsList = Array.isArray(window.allShops) ? window.allShops : [];
  let currentCart = Array.isArray(window.cart) ? window.cart : [];

  const dish = menuList.find(function (m) { return String(m.id) === String(dishId); });
  const shop = shopsList.find(function (s) { return String(s.id) === String(shopId); });
  if (!dish || !shop) return;

  if (currentCart.length && String(currentCart[0].shop_id) !== String(shopId)) {
    if (!confirm('Aapki cart mein pehle se "' + currentCart[0].shop_name + '" ke items hain. Kya naye shop "' + shop.name + '" ke liye cart clear karni hai?')) return;
    currentCart = [];
  }

  const existing = currentCart.find(function (c) { return String(c.dish_id) === String(dish.id); });
  if (existing) {
    existing.qty += 1;
  } else {
    currentCart.push({
      dish_id: dish.id,
      shop_id: shop.id,
      shop_name: shop.name,
      name: dish.name,
      price: Number(dish.price || 0),
      qty: 1
    });
  }
  window.cart = currentCart;
  renderCartAndSummary();
  showSuccessToast('Success');
  if (goCheckout) openCheckoutView();
}

function changeCartQty(idx, delta) {
  const currentCart = Array.isArray(window.cart) ? window.cart : [];
  if (!currentCart[idx]) return;
  currentCart[idx].qty += delta;
  if (currentCart[idx].qty <= 0) currentCart.splice(idx, 1);
  window.cart = currentCart;
  renderCartAndSummary();
}

function closeCheckoutModal() {
  window.cart = [];
  ['chk-name', 'chk-phone', 'chk-email', 'chk-address', 'cust-name', 'cust-phone', 'cust-address'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const areaEl = document.getElementById('chk-area');
  if (areaEl) areaEl.value = '';
  renderCartAndSummary();
}

function renderCartAndSummary() {
  const currentCart = Array.isArray(window.cart) ? window.cart : [];
  const listEl = document.getElementById('cart-items-list');
  const subEl = document.getElementById('cart-subtotal');
  const feeEl = document.getElementById('cart-delivery-fee');
  const totEl = document.getElementById('cart-total');
  const badgeEl = document.getElementById('cart-badge-count');

  const areaEl = document.getElementById('chk-area') || document.getElementById('cust-area');
  const areaName = (areaEl && areaEl.value) ? areaEl.value : '';
  const hasArea = Boolean(areaName);

  const subtotal = currentCart.reduce(function (sum, item) { return sum + Number(item.price || 0) * Number(item.qty || 1); }, 0);
  const deliveryFee = (currentCart.length && hasArea) ? (typeof getAreaFee === 'function' ? getAreaFee(areaName) : 50) : 0;
  const total = subtotal + deliveryFee;

  if (badgeEl) badgeEl.innerText = String(currentCart.reduce(function (s, i) { return s + i.qty; }, 0));
  if (subEl) subEl.innerText = 'Rs. ' + subtotal;
  if (feeEl) {
    feeEl.innerText = !currentCart.length ? 'Rs. 0' : (!hasArea ? 'Pehle area select karein' : ('Rs. ' + deliveryFee));
  }
  if (totEl) totEl.innerText = 'Rs. ' + total;

  if (!listEl) return;
  if (!currentCart.length) {
    listEl.innerHTML = '<p class="text-xs text-slate-400">Cart khali hai. Kisi shop par click kar ke item add karein.</p>';
    return;
  }

  listEl.innerHTML = currentCart.map(function (item, idx) {
    return (
      '<div class="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl p-2 text-xs">' +
        '<div>' +
          '<p class="font-bold text-white">' + item.name + ' <span class="text-slate-400 font-normal">(' + item.shop_name + ')</span></p>' +
          '<p class="text-slate-400">Rs. ' + item.price + ' x ' + item.qty + ' = <b class="text-orange-400">Rs. ' + (item.price * item.qty) + '</b></p>' +
        '</div>' +
        '<div class="flex items-center gap-1.5">' +
          '<button type="button" onclick="changeCartQty(' + idx + ', -1)" class="bg-slate-800 px-2 py-1 rounded font-bold">-</button>' +
          '<span class="font-bold px-1">' + item.qty + '</span>' +
          '<button type="button" onclick="changeCartQty(' + idx + ', 1)" class="bg-slate-800 px-2 py-1 rounded font-bold">+</button>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

async function placeCustomerOrder() {
  const currentCart = Array.isArray(window.cart) ? window.cart : [];
  const shopsList = Array.isArray(window.allShops) ? window.allShops : [];
  const database = window.db || (typeof db !== 'undefined' ? db : null);

  if (!currentCart.length) { alert('Pehle cart mein koi item add karein.'); return; }

  const nameEl = document.getElementById('chk-name') || document.getElementById('cust-name');
  const phoneEl = document.getElementById('chk-phone') || document.getElementById('cust-phone');
  const emailEl = document.getElementById('chk-email');
  const areaEl = document.getElementById('chk-area') || document.getElementById('cust-area');
  const addrEl = document.getElementById('chk-address') || document.getElementById('cust-address');

  const customer_name = (nameEl ? nameEl.value : '').trim();
  const rawPhone = phoneEl ? phoneEl.value : '';
  const customer_phone = (typeof normalizeDigits === 'function' ? normalizeDigits(rawPhone) : String(rawPhone)).trim();
  const customer_email = (emailEl ? emailEl.value : '').trim();
  const delivery_area = (areaEl ? areaEl.value : '').trim();
  const delivery_address = (addrEl ? addrEl.value : '').trim();

  if (!customer_name || !customer_phone) {
    alert('Customer Name aur Mobile Number lazmi likhein.');
    return;
  }
  if (!delivery_area) {
    alert('Pehle Location / Area select karein taake delivery charges show hon.');
    return;
  }
  if (!delivery_address) {
    alert('Complete Delivery Address lazmi likhein.');
    return;
  }

  if (typeof captureClientMeta === 'function') await captureClientMeta();

  const subtotal = currentCart.reduce(function (s, i) { return s + Number(i.price || 0) * Number(i.qty || 1); }, 0);
  const delivery_fee = typeof getAreaFee === 'function' ? getAreaFee(delivery_area) : 50;
  const total_amount = subtotal + delivery_fee;
  const shop_id = currentCart[0].shop_id;
  const shop_name = currentCart[0].shop_name;
  const shopObj = shopsList.find(function (s) { return String(s.id) === String(shop_id); });
  const commPct = getShopCommissionPercent(shopObj);
  const commission_amount = Math.round((subtotal * commPct) / 100);
  const items_summary = currentCart.map(function (i) { return i.name + ' x' + i.qty; }).join(', ');
  const order_no = 'AFF-' + Date.now().toString().slice(-6);

  if (!database) { alert('Database connection available nahi hai.'); return; }

  const res = await database.from('orders').insert([{
    order_no: order_no,
    shop_id: shop_id,
    shop_name: shop_name,
    customer_name: customer_name,
    customer_phone: customer_phone,
    customer_email: customer_email,
    delivery_area: delivery_area,
    delivery_address: delivery_address,
    items_summary: items_summary,
    subtotal: subtotal,
    delivery_fee: delivery_fee,
    commission_percent: commPct,
    commission_amount: commission_amount,
    total_amount: total_amount,
    status: 'Preparing',
    customer_ip: window.currentClientIp || '',
    customer_gps: window.currentClientGps || ''
  }]);

  if (res.error) { alert('Order submit error: ' + res.error.message); return; }

  try { localStorage.setItem('aff_last_phone', customer_phone); } catch (e) {}
  window.cart = [];
  if (addrEl) addrEl.value = '';
  renderCartAndSummary();
  if (typeof syncAllData === 'function') await syncAllData();
  showSuccessToast('Success');
  alert('Order ' + order_no + ' place ho gaya! Total: Rs. ' + total_amount);
  switchCustomerTab('orders');
}

async function submitCustomerOrder() {
  await placeCustomerOrder();
}

function renderOrdersTracking() {
  const box = document.getElementById('orders-tracking-list');
  if (!box) return;
  const ordersList = Array.isArray(window.allOrders) ? window.allOrders : [];
  let savedPhone = '';
  try { savedPhone = localStorage.getItem('aff_last_phone') || ''; } catch (e) {}
  const inpVal = document.getElementById('track-phone-input') ? document.getElementById('track-phone-input').value : savedPhone;
  const filterPhone = (typeof normalizeDigits === 'function' ? normalizeDigits(inpVal) : String(inpVal)).trim();

  const list = ordersList.filter(function (o) {
    return !filterPhone || String(o.customer_phone || '').indexOf(filterPhone) > -1;
  });

  if (!list.length) {
    box.innerHTML = '<p class="text-xs text-slate-400">Koi order record nahi mila.</p>';
    return;
  }

    box.innerHTML = list.map(function (o) {
    const oNo = o.order_no || ('AFF-' + String(o.id || '').slice(0, 6).toUpperCase());
    return (
      '<div class="aff-card p-3 text-xs space-y-1">' +
        '<div class="flex justify-between items-center">' +
          '<b class="text-orange-400">' + oNo + '</b>' +
          '<span class="px-2 py-0.5 rounded bg-slate-800 font-bold text-emerald-300">' + (o.status || 'Preparing') + '</span>' +
        '</div>' +
        '<p class="font-bold text-white">' + (o.shop_name || '') + ' — Rs. ' + (o.total_amount || 0) + '</p>' +
        '<p class="text-slate-300">' + (o.items_summary || '') + '</p>' +
        '<p class="text-slate-400">Area: <b>' + (o.delivery_area || '') + '</b> • Delivery: Rs. ' + (o.delivery_fee || 0) + '</p>' +
      '</div>'
    );
  }).join('');
}

function renderDealsSection() {
  const box = document.getElementById('deals-cards-list');
  if (!box) return;
  const shopsList = Array.isArray(window.allShops) ? window.allShops : [];
  const cfg = window.appConfig || {};
  const featured = shopsList.filter(function (s) {
    return !s.is_blocked && s.is_approved !== false && (s.offer_text || s.search_priority);
  });
  box.innerHTML = featured.length ? featured.map(function (s) {
    return (
      '<div class="aff-card p-3.5 text-xs space-y-1">' +
        '<p class="font-black text-sm text-orange-400">' + s.name + '</p>' +
        '<p class="text-amber-300 font-bold">' + (s.offer_text || 'Priority Partner Shop') + '</p>' +
        '<p class="text-slate-400">' + (s.category || 'Restaurant') + '</p>' +
      '</div>'
    );
  }).join('') : '<div class="aff-card p-3.5 text-xs text-slate-300">' + (cfg.deal_text || 'Aaj Ki Special Deals — Khangarh') + '</div>';
}

async function submitRiderSelfRegistration() {
  const database = window.db || (typeof db !== 'undefined' ? db : null);
  const full_name = (document.getElementById('reg-rd-name') ? document.getElementById('reg-rd-name').value : '').trim();
  const father_name = (document.getElementById('reg-rd-father') ? document.getElementById('reg-rd-father').value : '').trim();
  const rawPhone = document.getElementById('reg-rd-phone') ? document.getElementById('reg-rd-phone').value : '';
  const mobile_no = (typeof normalizeDigits === 'function' ? normalizeDigits(rawPhone) : String(rawPhone)).trim();
  const bike_no = (document.getElementById('reg-rd-bike') ? document.getElementById('reg-rd-bike').value : '').trim();
  const bike_company = (document.getElementById('reg-rd-company') ? document.getElementById('reg-rd-company').value : '').trim();

  if (!full_name || !father_name || !mobile_no || !bike_no || !bike_company) {
    alert('Rider Full Name, Father Name, Contact No, Bike No aur Bike Company lazmi hain.');
    return;
  }

  const self_photo_url = await readImageAsBase64(document.getElementById('reg-rd-self'));
  const id_card_url = await readImageAsBase64(document.getElementById('reg-rd-id'));
  const bike_photo_url = await readImageAsBase64(document.getElementById('reg-rd-bikeimg'));
  const dl_photo_url = await readImageAsBase64(document.getElementById('reg-rd-dl'));

  if (!self_photo_url || !id_card_url || !bike_photo_url || !dl_photo_url) {
    alert('Self Image, ID Card Image, Bike Image aur Driving Licence Image sab upload karna lazmi hain.');
    return;
  }
  if (!database) { alert('Database unavailable.'); return; }

  const res = await database.from('riders').insert([{
    full_name: full_name,
    father_name: father_name,
    mobile_no: mobile_no,
    bike_no: bike_no,
    bike_company: bike_company,
    self_photo_url: self_photo_url,
    id_card_url: id_card_url,
    bike_photo_url: bike_photo_url,
    dl_photo_url: dl_photo_url,
    fee_mode: 'percent',
    commission_percent: 80,
    area_fee: 50,
    is_approved: false,
    is_blocked: false
  }]);

  if (res.error) { alert('Rider registration error: ' + res.error.message); return; }
  if (typeof syncAllData === 'function') await syncAllData();
  showSuccessToast('Success');
  alert('Rider registration request submit ho gayi hai! Admin approval ke baad active hogi.');
}

async function submitHotelOwnerSelfRegistration() {
  const database = window.db || (typeof db !== 'undefined' ? db : null);
  const name = (document.getElementById('reg-sh-name') ? document.getElementById('reg-sh-name').value : '').trim();
  const owner_name = (document.getElementById('reg-sh-owner') ? document.getElementById('reg-sh-owner').value : '').trim();
  const rawPhone = document.getElementById('reg-sh-phone') ? document.getElementById('reg-sh-phone').value : '';
  const owner_phone = (typeof normalizeDigits === 'function' ? normalizeDigits(rawPhone) : String(rawPhone)).trim();
  const category = (document.getElementById('reg-sh-cat') && document.getElementById('reg-sh-cat').value.trim()) || 'restaurant';
  const owner_password = (document.getElementById('reg-sh-pass') ? document.getElementById('reg-sh-pass').value : '').trim();

  if (!name || !owner_name || !owner_phone || !owner_password) {
    alert('Shop/Hotel Name, Owner Name, Contact No aur Password lazmi hain.');
    return;
  }
  if (!database) { alert('Database unavailable.'); return; }

  const res = await database.from('shops').insert([{
    name: name,
    owner_name: owner_name,
    owner_phone: owner_phone,
    category: category,
    owner_password: owner_password,
    search_priority: false,
    is_approved: false,
    is_open: false,
    is_blocked: false
  }]);

  if (res.error) { alert('Hotel/Shop registration error: ' + res.error.message); return; }
  if (typeof syncAllData === 'function') await syncAllData();
  showSuccessToast('Success');
  alert('Hotel/Shop registration request submit ho gayi hai! Admin approval ke baad live hogi.');
}

function renderProfileSection() {
  const box = document.getElementById('profile-registration-box');
  if (!box) return;
  box.innerHTML = (
    '<div class="grid md:grid-cols-2 gap-4 text-xs">' +
      '<div class="aff-card p-4 space-y-2">' +
        '<h3 class="font-black text-sm text-orange-400">🛵 Rider Registration</h3>' +
        '<input id="reg-rd-name" placeholder="Rider Full Name *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-rd-father" placeholder="Father Name *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-rd-phone" placeholder="Contact No *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-rd-bike" placeholder="Bike No *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-rd-company" placeholder="Bike Company (e.g. Honda, Suzuki) *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<label class="block text-[11px] text-slate-300">Self Image * <input id="reg-rd-self" type="file" accept="image/*" class="w-full bg-slate-900 rounded-lg p-1 mt-1" /></label>' +
        '<label class="block text-[11px] text-slate-300">ID Card Image * <input id="reg-rd-id" type="file" accept="image/*" class="w-full bg-slate-900 rounded-lg p-1 mt-1" /></label>' +
        '<label class="block text-[11px] text-slate-300">Bike Image * <input id="reg-rd-bikeimg" type="file" accept="image/*" class="w-full bg-slate-900 rounded-lg p-1 mt-1" /></label>' +
        '<label class="block text-[11px] text-slate-300">Driving Licence (DL) Image * <input id="reg-rd-dl" type="file" accept="image/*" class="w-full bg-slate-900 rounded-lg p-1 mt-1" /></label>' +
        '<button type="button" onclick="submitRiderSelfRegistration()" class="w-full py-2.5 rounded-xl aff-btn">Submit Rider Registration</button>' +
      '</div>' +
      '<div class="aff-card p-4 space-y-2">' +
        '<h3 class="font-black text-sm text-orange-400">🏪 Hotel / Shop Owner Registration</h3>' +
        '<input id="reg-sh-name" placeholder="Hotel / Shop Name *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-sh-owner" placeholder="Owner Name *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-sh-phone" placeholder="Contact No *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-sh-cat" placeholder="Category (restaurant / fast food / grocery / pharmacy)" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<input id="reg-sh-pass" type="password" placeholder="Create Owner Password *" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />' +
        '<button type="button" onclick="submitHotelOwnerSelfRegistration()" class="w-full py-2.5 rounded-xl aff-btn">Submit Shop Registration</button>' +
      '</div>' +
    '</div>'
  );
}
(function () {
  const AFF_BOOST_BONUS_PER_ORDER = 50;
  const AFF_DEFAULT_AREAS = [
    { area: 'Khangarh City', fee: 50, minFree: 1500 },
    { area: 'Shahjamal Road', fee: 80, minFree: 2000 },
    { area: 'Kot Addu Bypass', fee: 120, minFree: 2500 }
  ];

  function getCustomerAreas() {
    const cfg = window.appConfig || {};
    if (Array.isArray(cfg.areas) && cfg.areas.length) return cfg.areas;
    if (cfg.area_fees_json) {
      try {
        const parsed = JSON.parse(cfg.area_fees_json);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      } catch (e) {}
    }
    return AFF_DEFAULT_AREAS;
  }

  function calculateAutoDelivery(areaName, subtotal, referralCode) {
    const areas = getCustomerAreas();
    const matched = areas.find(function (a) {
      return String(a.area || '').trim().toLowerCase() === String(areaName || '').trim().toLowerCase();
    }) || areas[0] || { area: 'Khangarh City', fee: 50, minFree: 1500 };

    const sub = Number(subtotal || 0);
    let baseFee = Number(matched.fee || 50);
    if (matched.minFree && sub >= Number(matched.minFree)) {
      baseFee = 0;
    }

    const cleanCode = String(referralCode || '').trim().toUpperCase();
    const hasBoost = cleanCode.length >= 3 && sub > 0;
    const boostBonus = hasBoost ? Math.min(AFF_BOOST_BONUS_PER_ORDER, Math.floor(sub * 0.1)) : 0;
    const finalFee = Math.max(0, baseFee - boostBonus);
    const grandTotal = Math.max(0, sub + finalFee);

    return {
      area: matched.area,
      baseFee: baseFee,
      boostBonus: boostBonus,
      finalFee: finalFee,
      grandTotal: grandTotal,
      referralCode: cleanCode
    };
  }

  function updateOrderTotalsPreview() {
    const areaEl = document.getElementById('cust-area') || document.getElementById('order-area');
    const refEl = document.getElementById('cust-referral-code') || document.getElementById('referral-code');
    const feeBox = document.getElementById('calc-delivery-fee');
    const bonusBox = document.getElementById('calc-boost-bonus');
    const totalBox = document.getElementById('calc-grand-total');

    const cartArr = Array.isArray(window.cart) ? window.cart : [];
    const subtotal = cartArr.reduce(function (sum, item) {
      return sum + (Number(item.price || 0) * Number(item.qty || 1));
    }, 0);

    const calc = calculateAutoDelivery(
      areaEl ? areaEl.value : '',
      subtotal,
      refEl ? refEl.value : ''
    );

    if (feeBox) feeBox.textContent = 'Rs. ' + calc.finalFee + (calc.baseFee !== calc.finalFee ? ' (Base Rs. ' + calc.baseFee + ')' : '');
    if (bonusBox) bonusBox.textContent = calc.boostBonus > 0 ? '+Rs. ' + calc.boostBonus + ' Boost Active' : 'Rs. 0';
    if (totalBox) totalBox.textContent = 'Rs. ' + calc.grandTotal;
    window.lastOrderCalc = calc;
    return calc;
  }

  function applyReferralBoost() {
    const refEl = document.getElementById('cust-referral-code') || document.getElementById('referral-code');
    const code = refEl ? String(refEl.value || '').trim().toUpperCase() : '';
    if (!code) {
      alert('Referral ya Boost code likhein (jaise AFF1211).');
      return;
    }
    try {
      localStorage.setItem('aff_saved_referral', code);
    } catch (e) {}
    const calc = updateOrderTotalsPreview();
    alert('Boost code "' + code + '" apply ho gaya! Aap aur aapke dost dono ke order par Rs. ' + calc.boostBonus + ' boost bonus benefit count hoga.');
  }

  function getMyReferralLink() {
    const phoneEl = document.getElementById('cust-phone') || document.getElementById('order-phone');
    const raw = (phoneEl && phoneEl.value ? phoneEl.value : 'FAHAD').replace(/\D/g, '').slice(-4) || '1211';
    const myCode = 'AFF' + raw;
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = baseUrl + '?ref=' + encodeURIComponent(myCode);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(function () {});
    }
    alert('Aapka Referral Boost Code: ' + myCode + '\nLink: ' + shareUrl);
  }

  function renderLiveOrderTracker(order) {
    const box = document.getElementById('live-order-tracker');
    if (!box) return;
    if (!order) {
      box.innerHTML = '<div class="text-xs text-slate-400">Koi active order select nahi hai. Apna order number ya phone search karein.</div>';
      return;
    }

    const steps = ['Pending', 'Preparing', 'On the Way', 'Delivered'];
    const curStatus = order.status || 'Preparing';
    const curIdx = Math.max(0, steps.indexOf(curStatus));

    const stepsHtml = steps.map(function (st, idx) {
      const done = idx <= curIdx;
      return (
        '<div class="flex-1 text-center py-1.5 px-2 rounded-lg text-[11px] font-bold border ' +
        (done ? 'bg-orange-500/20 border-orange-500 text-orange-300' : 'bg-slate-900 border-slate-800 text-slate-500') +
        '">' + st + '</div>'
      );
    }).join('');

    box.innerHTML =
      '<div class="space-y-2.5 text-xs">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<span class="font-black text-orange-400">Order #' + (order.order_no || String(order.id).slice(0, 8)) + '</span>' +
          '<span class="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">' + curStatus + '</span>' +
        '</div>' +
        '<div class="flex gap-1.5">' + stepsHtml + '</div>' +
        '<div class="text-slate-300">Shop: <b>' + (order.shop_name || '-') + '</b> • Area: <b>' + (order.delivery_area || '-') + '</b></div>' +
        '<div class="text-amber-300">Assigned Rider: <b>' + (order.rider_name || 'Rider assign ho raha hai...') + '</b>' + (order.rider_phone ? ' (' + order.rider_phone + ')' : '') + '</div>' +
        '<div class="text-emerald-300 font-bold">Total: Rs. ' + Number(order.total_amount || 0) + (order.boost_bonus ? ' • Boost Bonus: Rs. ' + order.boost_bonus : '') + '</div>' +
      '</div>';
  }

  async function refreshLiveOrderTracking() {
    const db = window.sb || window.supabaseClient;
    const qInput = document.getElementById('track-order-input');
    const queryVal = qInput ? String(qInput.value || '').trim() : '';
    let latestOrder = null;

    if (db) {
      try {
        const res = await db.from('orders').select('*').order('created_at', { ascending: false }).limit(10);
        if (!res.error && Array.isArray(res.data) && res.data.length) {
          if (queryVal) {
            latestOrder = res.data.find(function (o) {
              return String(o.order_no || '').toLowerCase().includes(queryVal.toLowerCase()) ||
                String(o.customer_phone || '').includes(queryVal) ||
                String(o.id || '').toLowerCase().includes(queryVal.toLowerCase());
            }) || null;
          } else {
            const lastNo = localStorage.getItem('aff_last_order_no') || '';
            latestOrder = res.data.find(function (o) { return lastNo && String(o.order_no) === lastNo; }) || res.data[0];
          }
        }
      } catch (e) {}
    }

    renderLiveOrderTracker(latestOrder);
  }

  function syncAppIconEverywhere() {
    const cfg = window.appConfig || {};
    const iconUrl = String(cfg.app_icon_url || cfg.logo_url || '').trim();
    if (!iconUrl) return;
    let link = document.querySelector('link[rel="apple-touch-icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'apple-touch-icon';
      document.head.appendChild(link);
    }
    link.href = iconUrl;
  }

  window.calculateAutoDelivery = calculateAutoDelivery;
  window.updateOrderTotalsPreview = updateOrderTotalsPreview;
  window.applyReferralBoost = applyReferralBoost;
  window.getMyReferralLink = getMyReferralLink;
  window.refreshLiveOrderTracking = refreshLiveOrderTracking;
  window.syncAppIconEverywhere = syncAppIconEverywhere;

  document.addEventListener('DOMContentLoaded', function () {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlRef = params.get('ref');
      const savedRef = urlRef || localStorage.getItem('aff_saved_referral') || '';
      const refEl = document.getElementById('cust-referral-code') || document.getElementById('referral-code');
      if (refEl && savedRef) refEl.value = savedRef.toUpperCase();
    } catch (e) {}

    const areaEl = document.getElementById('cust-area') || document.getElementById('order-area');
    const refEl2 = document.getElementById('cust-referral-code') || document.getElementById('referral-code');
    if (areaEl) areaEl.addEventListener('change', updateOrderTotalsPreview);
    if (refEl2) refEl2.addEventListener('input', updateOrderTotalsPreview);

    updateOrderTotalsPreview();
    refreshLiveOrderTracking();
    setInterval(refreshLiveOrderTracking, 15000);
  });
})();
                         
window.showSuccessToast = showSuccessToast;
window.triggerAppDownload = triggerAppDownload;
window.openWhatsAppAdmin = openWhatsAppAdmin;
window.openPartnerPortal = openPartnerPortal;
window.openCheckoutView = openCheckoutView;
window.switchCustomerTab = switchCustomerTab;
window.switchBottomTab = switchBottomTab;
window.openShopMenu = openShopMenu;
window.backToAllShops = backToAllShops;
window.selectCategory = selectCategory;
window.setCategoryFilter = setCategoryFilter;
window.resetShopFilter = resetShopFilter;
window.getShopCommissionPercent = getShopCommissionPercent;
window.renderShopsList = renderShopsList;
window.addToCart = addToCart;
window.changeCartQty = changeCartQty;
window.closeCheckoutModal = closeCheckoutModal;
window.renderCartAndSummary = renderCartAndSummary;
window.placeCustomerOrder = placeCustomerOrder;
window.submitCustomerOrder = submitCustomerOrder;
window.renderOrdersTracking = renderOrdersTracking;
window.renderDealsSection = renderDealsSection;
window.submitRiderSelfRegistration = submitRiderSelfRegistration;
window.submitHotelOwnerSelfRegistration = submitHotelOwnerSelfRegistration;
window.renderProfileSection = renderProfileSection;
  function placeOrderOnWhatsApp() {
  const cName = (document.getElementById('chk-name')?.value || '').trim();
  const cPhone = (document.getElementById('chk-phone')?.value || '').trim();
  const cArea = (document.getElementById('chk-area')?.value || '').trim();
  const cAddr = (document.getElementById('chk-address')?.value || '').trim();
  const items = Array.isArray(window.cart) ? window.cart : (typeof cart !== 'undefined' && Array.isArray(cart) ? cart : []);
  if (!items.length) { alert('Pehle cart mein koi item add karein.'); return; }
  if (!cName || !cPhone || !cAddr) { alert('Apna naam, mobile number aur address likhein.'); return; }

  let sub = 0;
  const lines = items.map(function (it, i) {
    const qty = Number(it.qty || 1);
    const pr = Number(it.price || 0);
    sub += qty * pr;
    return (i + 1) + '. ' + it.name + (it.variant_label ? ' (' + it.variant_label + ')' : '') + ' x' + qty + ' = Rs. ' + (qty * pr);
  });

  const waNum = '923117562049';
  const msg =
    '*AL FAHAD FOOD — New Order*\n' +
    'Customer: ' + cName + '\n' +
    'Phone: ' + cPhone + '\n' +
    'Area: ' + (cArea || 'Khangarh') + '\n' +
    'Address: ' + cAddr + '\n\n' +
    '*Items:*\n' + lines.join('\n') + '\n\n' +
    '*Items Total:* Rs. ' + sub;

  window.open('https://wa.me/' + waNum + '?text=' + encodeURIComponent(msg), '_blank');
}

window.placeOrderOnWhatsApp = placeOrderOnWhatsApp;

