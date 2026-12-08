function switchBottomTab(tab) {
  ['home', 'orders', 'cart', 'profile', 'admin'].forEach(t => {
    const el = document.getElementById('view-' + t);
    if (el) el.classList.toggle('hidden', t !== tab);
    const nav = document.getElementById('bnav-' + t);
    if (nav) nav.className = t === tab ? 'text-orange-400 font-bold py-1' : 'text-slate-400 py-1';
  });
  if (tab === 'cart') renderCartView();
  if (tab === 'orders') renderOrdersView();
  if (tab === 'profile') renderProfileView();
  if (tab === 'admin' && typeof adminUnlocked !== 'undefined' && adminUnlocked) {
    if (typeof renderAdminStats === 'function') renderAdminStats();
    if (typeof openAdminTab === 'function') openAdminTab(currentAdminTab);
  }
}

function focusSearchTab() {
  switchBottomTab('home');
  setTimeout(() => {
    const inp = document.getElementById('home-search-input');
    if (inp) inp.focus();
  }, 100);
}

function setCategoryFilter(cat, btnEl) {
  selectedCategory = cat;
  document.querySelectorAll('.aff-cat-pill').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderShopsList();
}

function resetShopFilter() {
  selectedCategory = 'All';
  const inp = document.getElementById('home-search-input');
  if (inp) inp.value = '';
  document.querySelectorAll('.aff-cat-pill').forEach((b, i) => b.classList.toggle('active', i === 0));
  closeShopMenu();
  renderShopsList();
}

function renderShopsList() {
  const grid = document.getElementById('shops-grid');
  if (!grid) return;
  const q = ((document.getElementById('home-search-input')?.value) || '').toLowerCase().trim();
  const list = (allShops || []).filter(s => {
    if (s.is_blocked) return false;
    const catMatch = selectedCategory === 'All' || (s.category || '').toLowerCase().includes(selectedCategory.toLowerCase());
    const qMatch = !q
      || (s.name || '').toLowerCase().includes(q)
      || (s.category || '').toLowerCase().includes(q)
      || (s.offer_text || '').toLowerCase().includes(q);
    return catMatch && qMatch;
  });

  grid.innerHTML = list.map(s => `
    <div onclick="openShopMenu('${s.id}')" class="aff-card overflow-hidden cursor-pointer">
      <div class="relative">
        <img src="${s.image_url || DISH_PHOTO_BANK.defaultShop}" class="w-full h-44 object-cover" />
        <span class="absolute top-3 left-3 bg-black/75 text-white text-xs font-bold px-2.5 py-1 rounded-full border border-white/15">
          ${s.category || 'restaurant'}
        </span>
      </div>
      <div class="p-3.5 space-y-1.5">
        <div class="flex justify-between items-center">
          <h4 class="font-extrabold text-base">${s.name}</h4>
          <span class="text-xs font-bold ${s.is_open ? 'text-emerald-400' : 'text-rose-400'}">${s.is_open ? 'Open' : 'Closed'}</span>
        </div>
        <p class="text-xs text-slate-400">${s.offer_text || 'Fresh & fast local service'}</p>
        <div class="flex justify-between items-center pt-1 text-xs font-bold">
          <span>⭐ 4.5</span>
          <span class="text-slate-300">🕒 ${s.delivery_time || '30-45 min'}</span>
          <span class="text-orange-400">${s.offer_text ? 'Deal' : 'Order'}</span>
        </div>
      </div>
    </div>
  `).join('') || '<p class="text-xs text-slate-400">No shops found.</p>';
}

function openShopMenu(shopId) {
  const shop = (allShops || []).find(s => s.id === shopId);
  if (!shop || shop.is_blocked) return;
  if (!shop.is_open) return alert('Yeh shop abhi closed hai.');
  if (selectedShop && selectedShop.id !== shopId) cart = [];
  selectedShop = shop;
  updateCartBadges();

  document.getElementById('shops-grid').classList.add('hidden');
  document.getElementById('shop-menu-panel').classList.remove('hidden');
  document.getElementById('active-shop-title').innerText = shop.name;
  document.getElementById('active-shop-deal').innerText = shop.offer_text || '';

  const items = (allMenu || []).filter(m => m.shop_id === shopId && m.is_available !== false);
  document.getElementById('shop-menu-grid').innerHTML = items.map(it => {
    const safeName = String(it.name || '').replace(/'/g, "\\'");
    return `
      <div class="aff-card p-3 flex items-center justify-between gap-3">
        <img src="${it.image_url || smartDishImage(it.name)}" class="w-16 h-16 rounded-xl object-cover shrink-0" />
        <div class="flex-1">
          <p class="font-bold text-sm">${it.name}</p>
          <p class="text-xs text-slate-400">${it.description || ''}</p>
          <p class="text-orange-400 font-extrabold text-sm mt-0.5">Rs. ${it.price}</p>
        </div>
        <button onclick="addToCart('${it.id}', '${safeName}', ${Number(it.price) || 0}, '${shop.id}')" class="aff-btn px-3 py-2 rounded-xl text-xs">+ Add</button>
      </div>
    `;
  }).join('') || '<p class="text-xs text-slate-400">No items available.</p>';
}

function closeShopMenu() {
  selectedShop = null;
  document.getElementById('shop-menu-panel').classList.add('hidden');
  document.getElementById('shops-grid').classList.remove('hidden');
}

function addToCart(id, name, price, shopId) {
  if (!selectedShop && shopId) selectedShop = (allShops || []).find(s => s.id === shopId) || null;
  cart.push({ id, name, price: Number(price) || 0 });
  updateCartBadges();
}

function updateCartBadges() {
  const badge = document.getElementById('top-cart-badge');
  if (badge) badge.innerText = cart.length;
}

function renderCartView() {
  const empty = document.getElementById('cart-empty-box');
  const box = document.getElementById('cart-items-box');
  if (!empty || !box) return;
  if (!cart.length) {
    empty.classList.remove('hidden');
    box.classList.add('hidden');
    return;
  }
  empty.classList.add('hidden');
  box.classList.remove('hidden');
  const sub = cart.reduce((s, i) => s + (Number(i.price) || 0), 0);
  box.innerHTML = `
    ${cart.map((i, idx) => `
      <div class="flex justify-between py-1.5 border-b border-slate-800">
        <span>${i.name}</span>
        <span>Rs. ${i.price} <button onclick="cart.splice(${idx},1);updateCartBadges();renderCartView()" class="text-rose-400 ml-2">✕</button></span>
      </div>
    `).join('')}
    <div class="flex justify-between font-extrabold text-sm pt-2">
      <span>Items Total</span>
      <span class="text-orange-400">Rs. ${sub}</span>
    </div>
    <button onclick="openCheckoutModal()" class="w-full py-2.5 rounded-xl aff-btn">Proceed to Checkout</button>
  `;
}

function openCheckoutModal() {
  if (!cart.length) return alert('Cart khali hai.');
  if (typeof applyConfigToUI === 'function') applyConfigToUI();
  document.getElementById('chk-name').value = userProfile.name || '';
  document.getElementById('chk-phone').value = userProfile.phone || '';
  document.getElementById('chk-email').value = userProfile.email || '';
  updateCheckoutTotal();
  document.getElementById('checkout-modal').classList.remove('hidden');
}

function closeCheckoutModal() {
  document.getElementById('checkout-modal').classList.add('hidden');
}

function updateCheckoutTotal() {
  const sub = cart.reduce((s, i) => s + (Number(i.price) || 0), 0);
  const sel = document.getElementById('chk-area');
  const opt = sel && sel.options[sel.selectedIndex];
  const fee = opt ? (Number(opt.getAttribute('data-fee')) || 0) : 50;
  document.getElementById('chk-sub-val').innerText = sub;
  document.getElementById('chk-fee-val').innerText = fee;
  document.getElementById('chk-tot-val').innerText = sub + fee;
}

async function getClientNetworkAndGps() {
  let ip = '';
  try {
    const r = await fetch('https://api.ipify.org?format=json');
    const j = await r.json();
    ip = j.ip || '';
  } catch (_) {}

  let gps = '';
  if (navigator.geolocation) {
    gps = await new Promise(res => {
      navigator.geolocation.getCurrentPosition(
        p => res(`${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`),
        () => res(''),
        { timeout: 4000 }
      );
    });
  }
  return { ip, gps };
}

async function submitCustomerOrder() {
  const name = document.getElementById('chk-name').value.trim();
  const phone = document.getElementById('chk-phone').value.trim();
  const email = document.getElementById('chk-email').value.trim();
  const address = document.getElementById('chk-address').value.trim();
  const sel = document.getElementById('chk-area');
  const area = sel.value || 'Khangarh City';
  const fee = sel.options[sel.selectedIndex] ? (Number(sel.options[sel.selectedIndex].getAttribute('data-fee')) || 0) : 50;
  if (!name || !phone || !email || !address) return alert('Name, Mobile No, Email aur Address lazmi hain.');

  const { ip, gps } = await getClientNetworkAndGps();
  const normAddr = address.toLowerCase().replace(/\s+/g, ' ');
  const priorReturn = (allOrders || []).find(o =>
    o.status === 'Return' && (
      (ip && o.customer_ip === ip) ||
      (gps && (o.customer_gps === gps || o.return_gps === gps)) ||
      (o.delivery_address && o.delivery_address.toLowerCase().replace(/\s+/g, ' ').trim() === normAddr) ||
      (o.customer_phone === phone)
    )
  );

  const isFlagged = Boolean(priorReturn);
  const flagReason = isFlagged
    ? `Repeat Return Match (${priorReturn.customer_name || priorReturn.customer_phone || 'Previous Return'})`
    : '';

  const sub = cart.reduce((s, i) => s + (Number(i.price) || 0), 0);
  const comm = Math.round((sub * Number(appConfig.commission_percent || 15)) / 100);
  const shopObj = selectedShop || (allShops || []).find(s => !s.is_blocked);

  const { data, error } = await db.from('orders').insert([{
    shop_id: shopObj ? shopObj.id : null,
    shop_name: shopObj ? shopObj.name : 'Al Fahad Food',
    customer_name: name,
    customer_phone: phone,
    customer_email: email,
    delivery_area: area,
    delivery_address: address,
    customer_ip: ip,
    customer_gps: gps,
    is_flagged: isFlagged,
    flag_reason: flagReason,
    items_summary: cart.map(i => i.name).join(', '),
    subtotal: sub,
    delivery_fee: fee,
    commission_amount: comm,
    shop_net_amount: Math.max(0, sub - comm),
    total_amount: sub + fee,
    status: isFlagged ? 'Admin Review' : 'Preparing'
  }]).select().single();

  if (error) return alert('Order error: ' + error.message);

  userProfile = { ...userProfile, name, phone, email };
  localStorage.setItem('aff_profile', JSON.stringify(userProfile));
  localStorage.setItem('aff_my_phone', phone);
  cart = [];
  updateCartBadges();
  closeCheckoutModal();
  await syncAllData();
  switchBottomTab('orders');

  if (!isFlagged) {
    const wa = encodeURIComponent(`🍔 *Al Fahad Food*\nOrder: ${data.id.slice(0, 8)}\nCustomer: ${name} (${phone})\nArea: ${area}\nAddress: ${address}\nTotal: Rs. ${sub + fee}`);
    window.open(`https://wa.me/${appConfig.whatsapp_admin || '923000000000'}?text=${wa}`, '_blank');
  } else {
    alert('Yeh location/IP pehle Return record mein aaya hai, is liye order pehle Admin Review mein bheja gaya hai.');
  }
}

function renderOrdersView() {
  const listEl = document.getElementById('customer-orders-list');
  const emptyEl = document.getElementById('customer-orders-empty');
  if (!listEl || !emptyEl) return;

  const myPhone = localStorage.getItem('aff_my_phone') || userProfile.phone;
  const mine = myPhone
    ? (allOrders || []).filter(o => o.customer_phone === myPhone)
    : (allOrders || []).slice(0, 5);

  emptyEl.classList.toggle('hidden', mine.length > 0);
  listEl.innerHTML = mine.map(o => `
    <div class="aff-card p-3 flex justify-between items-center gap-2">
      <div>
        <b>${o.shop_name}</b> • ${o.delivery_area || ''}
        <p class="text-slate-400">${o.items_summary} — Rs. ${o.total_amount}</p>
      </div>
      <span class="text-orange-400 font-bold shrink-0">${o.status}</span>
    </div>
  `).join('');
}

function renderProfileView() {
  const nameEl = document.getElementById('profile-name-txt');
  const emailEl = document.getElementById('profile-email-txt');
  if (nameEl) nameEl.innerText = userProfile.name || 'AL FAHAD';
  if (emailEl) emailEl.innerText = userProfile.email || 'alfahad12food@gmail.com';

  const myOrders = (allOrders || []).filter(o => o.customer_phone && o.customer_phone === userProfile.phone);
  const active = myOrders.filter(o => o.status !== 'Delivered' && o.status !== 'Return');
  const spent = myOrders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
  setTxt('stat-total-orders', myOrders.length);
  setTxt('stat-active-orders', active.length);
  setTxt('stat-total-spent', `Rs.${(spent / 1000).toFixed(1)}k`);
  setTxt('stat-wallet', `Rs.${((Number(userProfile.wallet) || 0) / 1000).toFixed(1)}k`);
  setTxt('profile-history-empty', myOrders.length ? `${myOrders.length} orders placed` : 'No orders yet');
  setTxt('profile-wallet-detail', `Wallet: Rs. ${userProfile.wallet || 0} • Referral Bonus: Rs. ${appConfig.referral_bonus || 50}`);
}

function openProfileEditModal() {
  const n = prompt('Name:', userProfile.name); if (n === null) return;
  const p = prompt('Mobile:', userProfile.phone); if (p === null) return;
  const e = prompt('Email:', userProfile.email); if (e === null) return;
  userProfile = { ...userProfile, name: n.trim() || 'AL FAHAD', phone: p.trim(), email: e.trim() };
  localStorage.setItem('aff_profile', JSON.stringify(userProfile));
  renderProfileView();
}

bootApp();
