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
  const apk = (appConfig && appConfig.apk_url) ? String(appConfig.apk_url).trim() : '';
  if (apk) {
    window.open(apk, '_blank', 'noopener');
    return;
  }
  alert('Al Fahad Food Android App jald release hogi! Abhi aap web app se direct order kar sakte hain.');
}

function openWhatsAppAdmin() {
  const num = String((appConfig && appConfig.whatsapp_admin) || '923117562049').replace(/[^\d]/g, '');
  const msg = encodeURIComponent('Assalam-o-Alaikum Al Fahad Food (' + (selectedCity || 'Khangarh') + '), mujhe madad chahiye.');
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

function switchCustomerTab(tab) {
  currentTab = tab || 'home';
  ['home', 'orders', 'deals', 'profile'].forEach(function (t) {
    const sec = document.getElementById('tab-sec-' + t);
    if (sec) sec.classList.toggle('hidden', t !== currentTab);
    const navBtn = document.querySelector('[data-custtab="' + t + '"]');
    if (navBtn) navBtn.classList.toggle('active', t === currentTab);
  });
  if (currentTab === 'home') renderShopsList();
  if (currentTab === 'orders') renderOrdersTracking();
  if (currentTab === 'deals') renderDealsSection();
  if (currentTab === 'profile') renderProfileSection();
}

function selectCategory(cat) {
  selectedCategory = cat || 'All';
  document.querySelectorAll('[data-cat]').forEach(function (btn) {
    btn.classList.toggle('active', btn.getAttribute('data-cat') === selectedCategory);
  });
  renderShopsList();
}

function setCategoryFilter(cat) {
  selectCategory(cat);
}

function renderShopsList() {
  const container = document.getElementById('shops-list');
  if (!container) return;
  const searchInput = document.getElementById('shop-search-input');
  const searchVal = (searchInput && searchInput.value ? searchInput.value : '').trim().toLowerCase();

  const visibleShops = (allShops || [])
    .filter(function (s) { return !s.is_blocked && s.is_approved !== false; })
    .filter(function (s) {
      const cat = String(s.category || '').toLowerCase();
      const nm = String(s.name || '').toLowerCase();
      const catOk = selectedCategory === 'All' || cat.indexOf(selectedCategory.toLowerCase()) > -1;
      const qOk = !searchVal || nm.indexOf(searchVal) > -1 || cat.indexOf(searchVal) > -1;
      return catOk && qOk;
    })
    .sort(function (a, b) { return Number(Boolean(b.search_priority)) - Number(Boolean(a.search_priority)); });

  if (!visibleShops.length) {
    container.innerHTML = '<div class="aff-card p-4 text-xs text-slate-400">Is waqt koi hotel/shop available nahi hai.</div>';
    return;
  }

  container.innerHTML = visibleShops.map(function (shop) {
    const shopMenu = (allMenu || []).filter(function (m) { return m.shop_id === shop.id; });
    const shopImg = shop.image_url || DISH_PHOTO_BANK.defaultShop;
    const isOpen = shop.is_open !== false;
    return (
      '<div class="aff-card p-3.5 space-y-3">' +
        '<div class="flex gap-3 items-start">' +
          '<img src="' + shopImg + '" alt="' + shop.name + '" class="w-20 h-20 rounded-xl object-cover border border-slate-800 shrink-0" />' +
          '<div class="flex-1 min-w-0 text-xs">' +
            '<div class="flex flex-wrap items-center gap-1.5">' +
              '<h3 class="font-black text-sm text-white truncate">' + shop.name + '</h3>' +
              (shop.search_priority ? '<span class="bg-orange-500/20 text-orange-300 border border-orange-500/40 px-2 py-0.5 rounded-full text-[10px] font-bold">⭐ Featured</span>' : '') +
              '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ' + (isOpen ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300') + '">' + (isOpen ? 'Open' : 'Closed') + '</span>' +
            '</div>' +
            '<p class="text-slate-400 mt-0.5">' + (shop.category || 'Restaurant') + ' • ' + selectedCity + '</p>' +
            (shop.offer_text ? '<p class="text-amber-300 font-bold mt-1">🎁 ' + shop.offer_text + '</p>' : '') +
          '</div>' +
        '</div>' +
        '<div class="space-y-2 pt-2 border-t border-slate-800/80">' +
          (shopMenu.length ? shopMenu.map(function (item) {
            const dishImg = item.image_url || smartDishImage(item.name, '', shop.name);
            return (
              '<div class="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl p-2 text-xs">' +
                '<div class="flex items-center gap-2.5 min-w-0">' +
                  '<img src="' + dishImg + '" alt="' + item.name + '" class="w-12 h-12 rounded-lg object-cover shrink-0" />' +
                  '<div class="min-w-0">' +
                    '<p class="font-bold text-white truncate">' + item.name + '</p>' +
                    '<p class="text-orange-400 font-extrabold">Rs. ' + Number(item.price || 0) + '</p>' +
                  '</div>' +
                '</div>' +
                '<button type="button" onclick="addToCart(\'' + item.id + '\', \'' + shop.id + '\')" ' + (!isOpen ? 'disabled style="opacity:0.4"' : '') + ' class="aff-btn px-3 py-1.5 rounded-lg shrink-0">+ Add</button>' +
              '</div>'
            );
          }).join('') : '<p class="text-[11px] text-slate-400">Menu items jald update honge.</p>') +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function addToCart(dishId, shopId) {
  const dish = (allMenu || []).find(function (m) { return m.id === dishId; });
  const shop = (allShops || []).find(function (s) { return s.id === shopId; });
  if (!dish || !shop) return;

  if (cart.length && cart[0].shop_id !== shopId) {
    if (!confirm('Aapki cart mein pehle se "' + cart[0].shop_name + '" ke items hain. Kya naye shop "' + shop.name + '" ke liye cart clear karni hai?')) return;
    cart = [];
  }

  const existing = cart.find(function (c) { return c.dish_id === dish.id; });
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      dish_id: dish.id,
      shop_id: shop.id,
      shop_name: shop.name,
      name: dish.name,
      price: Number(dish.price || 0),
      qty: 1
    });
  }
  window.cart = cart;
  renderCartAndSummary();
}

function changeCartQty(idx, delta) {
  if (!cart[idx]) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  window.cart = cart;
  renderCartAndSummary();
}

function renderCartAndSummary() {
  const listEl = document.getElementById('cart-items-list');
  const subEl = document.getElementById('cart-subtotal');
  const feeEl = document.getElementById('cart-delivery-fee');
  const totEl = document.getElementById('cart-total');
  const badgeEl = document.getElementById('cart-badge-count');

  const areaEl = document.getElementById('cust-area');
  const defaultArea = (appConfig.areas && appConfig.areas[0] && appConfig.areas[0].area) ? appConfig.areas[0].area : 'Khangarh City';
  const areaName = (areaEl && areaEl.value) ? areaEl.value : defaultArea;

  const subtotal = cart.reduce(function (sum, item) { return sum + Number(item.price || 0) * Number(item.qty || 1); }, 0);
  const deliveryFee = cart.length ? getAreaFee(areaName) : 0;
  const total = subtotal + deliveryFee;

  if (badgeEl) badgeEl.innerText = String(cart.reduce(function (s, i) { return s + i.qty; }, 0));
  if (subEl) subEl.innerText = 'Rs. ' + subtotal;
  if (feeEl) feeEl.innerText = 'Rs. ' + deliveryFee;
  if (totEl) totEl.innerText = 'Rs. ' + total;

  if (!listEl) return;
  if (!cart.length) {
    listEl.innerHTML = '<p class="text-xs text-slate-400">Cart khali hai. Kisi hotel/shop se item add karein.</p>';
    return;
  }

  listEl.innerHTML = cart.map(function (item, idx) {
    return (
      '<div class="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-xl p-2 text-xs">' +
        '<div>' +
          '<p class="font-bold text-white">' + item.name + '</p>' +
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
  if (!cart.length) { alert('Pehle cart mein koi dish/item add karein.'); return; }
  const customer_name = (document.getElementById('cust-name')?.value || '').trim();
  const customer_phone = normalizeDigits(document.getElementById('cust-phone')?.value || '').trim();
  const defaultArea = (appConfig.areas && appConfig.areas[0] && appConfig.areas[0].area) ? appConfig.areas[0].area : 'Khangarh City';
  const delivery_area = document.getElementById('cust-area')?.value || defaultArea;
  const delivery_address = (document.getElementById('cust-address')?.value || '').trim();

  if (!customer_name || !customer_phone || !delivery_address) {
    alert('Customer Name, Mobile Number aur Delivery Address lazmi likhein.');
    return;
  }

  await captureClientMeta();

  const subtotal = cart.reduce(function (s, i) { return s + Number(i.price || 0) * Number(i.qty || 1); }, 0);
  const delivery_fee = getAreaFee(delivery_area);
  const total_amount = subtotal + delivery_fee;
  const commPct = Number(appConfig.commission_percent || 15);
  const commission_amount = Math.round((subtotal * commPct) / 100);
  const items_summary = cart.map(function (i) { return i.name + ' x' + i.qty; }).join(', ');
  const shop_id = cart[0].shop_id;
  const shop_name = cart[0].shop_name;
  const order_no = 'AFF-' + Date.now().toString().slice(-6);

  if (!db) { alert('Database connection available nahi hai.'); return; }

  const res = await db.from('orders').insert([{
    order_no: order_no,
    shop_id: shop_id,
    shop_name: shop_name,
    customer_name: customer_name,
    customer_phone: customer_phone,
    delivery_area: delivery_area,
    delivery_address: delivery_address,
    items_summary: items_summary,
    subtotal: subtotal,
    delivery_fee: delivery_fee,
    commission_amount: commission_amount,
    total_amount: total_amount,
    status: 'Preparing',
    customer_ip: currentClientIp,
    customer_gps: currentClientGps
  }]);

  if (res.error) { alert('Order submit error: ' + res.error.message); return; }

  try { localStorage.setItem('aff_last_phone', customer_phone); } catch (e) {}
  cart = [];
  window.cart = cart;
  if (document.getElementById('cust-address')) document.getElementById('cust-address').value = '';
  renderCartAndSummary();
  await syncAllData();
  alert('Order ' + order_no + ' place ho gaya! Total: Rs. ' + total_amount);
  switchCustomerTab('orders');
}

function renderOrdersTracking() {
  const box = document.getElementById('orders-tracking-list');
  if (!box) return;
  let savedPhone = '';
  try { savedPhone = localStorage.getItem('aff_last_phone') || ''; } catch (e) {}
  const filterPhone = normalizeDigits(document.getElementById('track-phone-input')?.value || savedPhone).trim();

  const list = (allOrders || []).filter(function (o) {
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
  const featured = (allShops || []).filter(function (s) {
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
  }).join('') : '<div class="aff-card p-3.5 text-xs text-slate-300">' + (appConfig.deal_text || 'Aaj Ki Special Deals — Khangarh') + '</div>';
}

async function submitRiderSelfRegistration() {
  const full_name = (document.getElementById('reg-rd-name')?.value || '').trim();
  const father_name = (document.getElementById('reg-rd-father')?.value || '').trim();
  const mobile_no = normalizeDigits(document.getElementById('reg-rd-phone')?.value || '').trim();
  const bike_no = (document.getElementById('reg-rd-bike')?.value || '').trim();
  const bike_company = (document.getElementById('reg-rd-company')?.value || '').trim();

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
  if (!db) { alert('Database unavailable.'); return; }

  const res = await db.from('riders').insert([{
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
  await syncAllData();
  alert('Rider registration request submit ho gayi hai! Admin approval ke baad active hogi.');
}

async function submitHotelOwnerSelfRegistration() {
  const name = (document.getElementById('reg-sh-name')?.value || '').trim();
  const owner_name = (document.getElementById('reg-sh-owner')?.value || '').trim();
  const owner_phone = normalizeDigits(document.getElementById('reg-sh-phone')?.value || '').trim();
  const category = (document.getElementById('reg-sh-cat')?.value || 'restaurant').trim();
  const owner_password = (document.getElementById('reg-sh-pass')?.value || '').trim();

  if (!name || !owner_name || !owner_phone || !owner_password) {
    alert('Shop/Hotel Name, Owner Name, Contact No aur Password lazmi hain.');
    return;
  }
  if (!db) { alert('Database unavailable.'); return; }

  const res = await db.from('shops').insert([{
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
  await syncAllData();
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
        '<button type="button" onclick="submitHotelOwnerSelfRegistration()" class="w-full 
    async function placeCustomerOrder() {
  if (!cart.length) { alert('Pehle cart mein koi dish/item add karein.'); return; }
  const customer_name = (document.getElementById('cust-name')?.value || '').trim();
  const customer_phone = normalizeDigits(document.getElementById('cust-phone')?.value || '').trim();
  const defaultArea = (appConfig.areas && appConfig.areas[0] && appConfig.areas[0].area) ? appConfig.areas[0].area : 'Khangarh City';
  const delivery_area = document.getElementById('cust-area')?.value || defaultArea;
  const delivery_address = (document.getElementById('cust-address')?.value || '').trim();

  if (!customer_name || !customer_phone || !delivery_address) {
    alert('Customer Name, Mobile Number aur Delivery Address lazmi likhein.');
    return;
  }

  await captureClientMeta();

  const subtotal = cart.reduce(function (s, i) { return s + Number(i.price || 0) * Number(i.qty || 1); }, 0);
  const delivery_fee = getAreaFee(delivery_area);
  const total_amount = subtotal + delivery_fee;
  const commPct = Number(appConfig.commission_percent || 15);
  const commission_amount = Math.round((subtotal * commPct) / 100);
  const items_summary = cart.map(function (i) { return i.name + ' x' + i.qty; }).join(', ');
  const shop_id = cart[0].shop_id;
  const shop_name = cart[0].shop_name;
  const order_no = 'AFF-' + Date.now().toString().slice(-6);

  if (!db) { alert('Database connection available nahi hai.'); return; }

  const res = await db.from('orders').insert([{
    order_no: order_no,
    shop_id: shop_id,
    shop_name: shop_name,
    customer_name: customer_name,
    customer_phone: customer_phone,
    delivery_area: delivery_area,
    delivery_address: delivery_address,
    items_summary: items_summary,
    subtotal: subtotal,
    delivery_fee: delivery_fee,
    commission_amount: commission_amount,
    total_amount: total_amount,
    status: 'Preparing',
    customer_ip: currentClientIp,
    customer_gps: currentClientGps
  }]);

  if (res.error) { alert('Order submit error: ' + res.error.message); return; }

  try { localStorage.setItem('aff_last_phone', customer_phone); } catch (e) {}
  cart = [];
  window.cart = cart;
  if (document.getElementById('cust-address')) document.getElementById('cust-address').value = '';
  renderCartAndSummary();
  await syncAllData();
  alert('Order ' + order_no + ' place ho gaya! Total: Rs. ' + total_amount);
  switchCustomerTab('orders');
}

function renderOrdersTracking() {
  const box = document.getElementById('orders-tracking-list');
  if (!box) return;
  let savedPhone = '';
  try { savedPhone = localStorage.getItem('aff_last_phone') || ''; } catch (e) {}
  const filterPhone = normalizeDigits(document.getElementById('track-phone-input')?.value || savedPhone).trim();

  const list = (allOrders || []).filter(function (o) {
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
  const featured = (allShops || []).filter(function (s) {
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
  }).join('') : '<div class="aff-card p-3.5 text-xs text-slate-300">' + (appConfig.deal_text || 'Aaj Ki Special Deals — Khangarh') + '</div>';
}

async function submitRiderSelfRegistration() {
  const full_name = (document.getElementById('reg-rd-name')?.value || '').trim();
  const father_name = (document.getElementById('reg-rd-father')?.value || '').trim();
  const mobile_no = normalizeDigits(document.getElementById('reg-rd-phone')?.value || '').trim();
  const bike_no = (document.getElementById('reg-rd-bike')?.value || '').trim();
  const bike_company = (document.getElementById('reg-rd-company')?.value || '').trim();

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
  if (!db) { alert('Database unavailable.'); return; }

  const res = await db.from('riders').insert([{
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
  await syncAllData();
  alert('Rider registration request submit ho gayi hai! Admin approval ke baad active hogi.');
}

async function submitHotelOwnerSelfRegistration() {
  const name = (document.getElementById('reg-sh-name')?.value || '').trim();
  const owner_name = (document.getElementById('reg-sh-owner')?.value || '').trim();
  const owner_phone = normalizeDigits(document.getElementById('reg-sh-phone')?.value || '').trim();
  const category = (document.getElementById('reg-sh-cat')?.value || 'restaurant').trim();
  const owner_password = (document.getElementById('reg-sh-pass')?.value || '').trim();

  if (!name || !owner_name || !owner_phone || !owner_password) {
    alert('Shop/Hotel Name, Owner Name, Contact No aur Password lazmi hain.');
    return;
  }
  if (!db) { alert('Database unavailable.'); return; }

  const res = await db.from('shops').insert([{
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
  await syncAllData();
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
  
