function switchBottomTab(tab) {
  ['home', 'orders', 'cart', 'profile', 'partner', 'admin'].forEach(t => {
    const el = document.getElementById('view-' + t);
    if (el) el.classList.toggle('hidden', t !== tab);
    const nav = document.getElementById('bnav-' + t);
    if (nav) nav.className = t === tab ? 'text-orange-400 font-bold py-1' : 'text-slate-400 py-1';
  });
  if (tab === 'cart') renderCartView();
  if (tab === 'orders') renderOrdersView();
  if (tab === 'profile') renderProfileView();
  if (tab === 'admin' && adminUnlocked) { renderAdminStats(); openAdminTab(currentAdminTab); }
}

function focusSearchTab() { switchBottomTab('home'); setTimeout(() => document.getElementById('home-search-input')?.focus(), 100); }
function setCategoryFilter(cat, btnEl) {
  selectedCategory = cat;
  document.querySelectorAll('.aff-cat-pill').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderShopsList();
}
function resetShopFilter() {
  selectedCategory = 'All';
  document.getElementById('home-search-input').value = '';
  document.querySelectorAll('.aff-cat-pill').forEach((b, i) => b.classList.toggle('active', i === 0));
  closeShopMenu();
  renderShopsList();
}

function renderShopsList() {
  const grid = document.getElementById('shops-grid');
  if (!grid) return;
  const q = (document.getElementById('home-search-input')?.value || '').toLowerCase().trim();
  const list = allShops.filter(s => !s.is_blocked &&
    (selectedCategory === 'All' || (s.category || '').toLowerCase().includes(selectedCategory.toLowerCase())) &&
    (!q || (s.name || '').toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q)));
  grid.innerHTML = list.map(s => `
    <div onclick="openShopMenu('${s.id}')" class="aff-card overflow-hidden cursor-pointer">
      <img src="${s.image_url || DISH_PHOTO_BANK.defaultShop}" class="w-full h-44 object-cover" />
      <div class="p-3.5 space-y-1">
        <div class="flex justify-between"><h4 class="font-extrabold text-base">${s.name}</h4><span class="text-xs font-bold ${s.is_open ? 'text-emerald-400' : 'text-rose-400'}">${s.is_open ? 'Open' : 'Closed'}</span></div>
        <p class="text-xs text-slate-400">${s.category || 'restaurant'} • ${s.offer_text || 'Fresh & fast'}</p>
      </div>
    </div>`).join('') || '<p class="text-xs text-slate-400">No shops found.</p>';
}

function openShopMenu(shopId) {
  const shop = allShops.find(s => s.id === shopId);
  if (!shop || shop.is_blocked) return;
  if (!shop.is_open) return alert('Yeh shop abhi closed hai.');
  if (selectedShop && selectedShop.id !== shopId) cart = [];
  selectedShop = shop;
  updateCartBadges();
  document.getElementById('shops-grid').classList.add('hidden');
  document.getElementById('shop-menu-panel').classList.remove('hidden');
  document.getElementById('active-shop-title').innerText = shop.name;
  document.getElementById('active-shop-deal').innerText = shop.offer_text || '';
  const items = allMenu.filter(m => m.shop_id === shopId && m.is_available !== false);
  document.getElementById('shop-menu-grid').innerHTML = items.map(it => `
    <div class="aff-card p-3 flex items-center justify-between gap-3">
      <img src="${it.image_url || smartDishImage(it.name)}" class="w-16 h-16 rounded-xl object-cover shrink-0" />
      <div class="flex-1"><p class="font-bold text-sm">${it.name}</p><p class="text-orange-400 font-extrabold text-sm">Rs. ${it.price}</p></div>
      <button onclick="addToCart('${it.id}','${String(it.name).replace(/'/g,"\\'")}',${Number(it.price)||0},'${shop.id}')" class="aff-btn px-3 py-2 rounded-xl text-xs">+ Add</button>
    </div>`).join('') || '<p class="text-xs text-slate-400">No items.</p>';
}

function closeShopMenu() { selectedShop = null; document.getElementById('shop-menu-panel').classList.add('hidden'); document.getElementById('shops-grid').classList.remove('hidden'); }
function addToCart(id, name, price, shopId) { if (!selectedShop && shopId) selectedShop = allShops.find(s => s.id === shopId) || null; cart.push({ id, name, price: Number(price) || 0 }); updateCartBadges(); }
function updateCartBadges() { const b = document.getElementById('top-cart-badge'); if (b) b.innerText = cart.length; }

function renderCartView() {
  const empty = document.getElementById('cart-empty-box'), box = document.getElementById('cart-items-box');
  if (!cart.length) { empty.classList.remove('hidden'); box.classList.add('hidden'); return; }
  empty.classList.add('hidden'); box.classList.remove('hidden');
  const sub = cart.reduce((s, i) => s + i.price, 0);
  box.innerHTML = `${cart.map((i, idx) => `<div class="flex justify-between py-1.5 border-b border-slate-800"><span>${i.name}</span><span>Rs. ${i.price} <button onclick="cart.splice(${idx},1);updateCartBadges();renderCartView()" class="text-rose-400 ml-2">✕</button></span></div>`).join('')}
    <div class="flex justify-between font-extrabold text-sm pt-2"><span>Items Total</span><span class="text-orange-400">Rs. ${sub}</span></div>
    <button onclick="openCheckoutModal()" class="w-full py-2.5 rounded-xl aff-btn">Proceed to Checkout</button>`;
}

function openCheckoutModal() {
  if (!cart.length) return alert('Cart khali hai.');
  applyConfigToUI();
  document.getElementById('chk-name').value = userProfile.name || '';
  document.getElementById('chk-phone').value = userProfile.phone || '';
  document.getElementById('chk-email').value = userProfile.email || '';
  updateCheckoutTotal();
  document.getElementById('checkout-modal').classList.remove('hidden');
}
function closeCheckoutModal() { document.getElementById('checkout-modal').classList.add('hidden'); }
function updateCheckoutTotal() {
  const sub = cart.reduce((s, i) => s + i.price, 0);
  const opt = document.getElementById('chk-area').options[document.getElementById('chk-area').selectedIndex];
  const fee = opt ? (Number(opt.getAttribute('data-fee')) || 0) : 50;
  document.getElementById('chk-sub-val').innerText = sub;
  document.getElementById('chk-fee-val').innerText = fee;
  document.getElementById('chk-tot-val').innerText = sub + fee;
}

async function getClientNetworkAndGps() {
  let ip = '';
  try { const j = await (await fetch('https://api.ipify.org?format=json')).json(); ip = j.ip || ''; } catch (_) {}
  let gps = '';
  if (navigator.geolocation) {
    gps = await new Promise(res => navigator.geolocation.getCurrentPosition(p => res(`${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`), () => res(''), { timeout: 4000 }));
  }
  return { ip, gps };
}

async function submitCustomerOrder() {
  const name = document.getElementById('chk-name').value.trim(), phone = document.getElementById('chk-phone').value.trim(),
    email = document.getElementById('chk-email').value.trim(), address = document.getElementById('chk-address').value.trim();
  const sel = document.getElementById('chk-area'), area = sel.value || 'Khangarh City';
  const fee = sel.options[sel.selectedIndex] ? (Number(sel.options[sel.selectedIndex].getAttribute('data-fee')) || 0) : 50;
  if (!name || !phone || !email || !address) return alert('Name, Mobile No, Email aur Address lazmi hain.');
  const { ip, gps } = await getClientNetworkAndGps();
  const normAddr = address.toLowerCase().replace(/\s+/g, ' ');
  const priorReturn = allOrders.find(o => o.status === 'Return' && ((ip && o.customer_ip === ip) || (gps && (o.customer_gps === gps || o.return_gps === gps)) || (o.delivery_address && o.delivery_address.toLowerCase().trim() === normAddr) || o.customer_phone === phone));
  const isFlagged = Boolean(priorReturn);
  const sub = cart.reduce((s, i) => s + i.price, 0);
  const comm = Math.round((sub * Number(appConfig.commission_percent || 15)) / 100);
  const shopObj = selectedShop || allShops.find(s => !s.is_blocked);
  const { data, error } = await db.from('orders').insert([{
    shop_id: shopObj ? shopObj.id : null, shop_name: shopObj ? shopObj.name : 'Al Fahad Food',
    customer_name: name, customer_phone: phone, customer_email: email, delivery_area: area, delivery_address: address,
    customer_ip: ip, customer_gps: gps, is_flagged: isFlagged,
    flag_reason: isFlagged ? `Repeat Return Alert (${priorReturn.customer_name || phone})` : '',
    items_summary: cart.map(i => i.name).join(', '), subtotal: sub, delivery_fee: fee,
    commission_amount: comm, shop_net_amount: Math.max(0, sub - comm), total_amount: sub + fee,
    status: isFlagged ? 'Admin Review' : 'Preparing'
  }]).select().single();
  if (error) return alert('Order error: ' + error.message);
  userProfile = { ...userProfile, name, phone, email };
  localStorage.setItem('aff_profile', JSON.stringify(userProfile));
  localStorage.setItem('aff_my_phone', phone);
  cart = []; updateCartBadges(); closeCheckoutModal(); await syncAllData(); switchBottomTab('orders');
  if (!isFlagged) {
    const wa = encodeURIComponent(`🍔 *Al Fahad Food*\nOrder: ${data.id.slice(0,8)}\nCustomer: ${name} (${phone})\nAddress: ${address}\nTotal: Rs. ${sub + fee}`);
    window.open(`https://wa.me/${appConfig.whatsapp_admin || '923117562049'}?text=${wa}`, '_blank');
  } else { alert('Repeat return location/IP detect hua hai; order pehle Admin Review mein gaya hai.'); }
}

function openPartnerPortal() { switchBottomTab('partner'); const p = localStorage.getItem('aff_partner_phone') || userProfile.phone || ''; if (p && document.getElementById('partner-phone-inp')) document.getElementById('partner-phone-inp').value = p; }
function loadPartnerStatement() {
  const role = document.getElementById('partner-role-sel').value, phone = document.getElementById('partner-phone-inp').value.trim(), box = document.getElementById('partner-statement-box');
  if (!phone) return alert('Mobile number darj karein.');
  localStorage.setItem('aff_partner_phone', phone);
  if (role === 'shop') {
    const shop = allShops.find(s => (s.owner_phone || '').trim() === phone);
    if (!shop) { box.innerHTML = '<div class="aff-card p-4 text-rose-400">Shop nahi mili.</div>'; return; }
    const unpaid = allOrders.filter(o => o.shop_id === shop.id && !o.shop_settled && !['Return','Cancelled'].includes(o.status));
    const gross = unpaid.reduce((s, o) => s + Number(o.subtotal || 0), 0), comm = unpaid.reduce((s, o) => s + Number(o.commission_amount || 0), 0);
    const hist = allPayouts.filter(p => p.entity_type === 'shop' && p.entity_id === shop.id);
    box.innerHTML = `<div class="aff-card p-4 space-y-2"><div class="flex justify-between"><h3 class="font-black text-orange-400">🏪 ${shop.name} Hisab</h3><button onclick="window.print()" class="bg-slate-800 px-3 py-1 rounded-lg">🖨️ Print</button></div><p>Collection: <b>Rs. ${gross}</b> • Commission: <b class="text-rose-400">Rs. ${comm}</b> • Payable: <b class="text-emerald-400">Rs. ${Math.max(0,gross-comm)}</b></p></div>
      <div class="aff-card p-4 space-y-1.5"><h4 class="font-bold text-sky-400">Paid History</h4>${hist.map(h => `<div class="bg-slate-900 p-2 rounded flex justify-between"><span>${new Date(h.created_at).toLocaleDateString()}</span><b class="text-emerald-400">Rs. ${h.net_paid}</b></div>`).join('') || '<p class="text-slate-400">No payouts yet.</p>'}</div>`;
  } else {
    const rider = allRiders.find(r => (r.mobile_no || '').trim() === phone);
    if (!rider) { box.innerHTML = '<div class="aff-card p-4 text-rose-400">Rider nahi mila.</div>'; return; }
    const unpaid = allOrders.filter(o => o.assigned_rider_id === rider.id && o.status === 'Delivered' && !o.rider_settled);
    const fees = unpaid.reduce((s, o) => s + Number(o.delivery_fee || 0), 0), pct = Number(rider.commission_percent || 80), earn = Math.round((fees * pct) / 100);
    const hist = allPayouts.filter(p => p.entity_type === 'rider' && p.entity_id === rider.id);
    box.innerHTML = `<div class="aff-card p-4 space-y-2"><div class="flex justify-between"><h3 class="font-black text-sky-400">🛵 ${rider.full_name} Hisab</h3><button onclick="window.print()" class="bg-slate-800 px-3 py-1 rounded-lg">🖨️ Print</button></div><p>Delivery Fees: <b>Rs. ${fees}</b> • Admin Share: <b class="text-rose-400">Rs. ${Math.max(0,fees-earn)}</b> • Rider Payable: <b class="text-emerald-400">Rs. ${earn}</b></p></div>
      <div class="aff-card p-4 space-y-1.5"><h4 class="font-bold text-sky-400">Paid History</h4>${hist.map(h => `<div class="bg-slate-900 p-2 rounded flex justify-between"><span>${new Date(h.created_at).toLocaleDateString()}</span><b class="text-emerald-400">Rs. ${h.net_paid}</b></div>`).join('') || '<p class="text-slate-400">No payouts yet.</p>'}</div>`;
  }
}

function renderOrdersView() {
  const myPhone = localStorage.getItem('aff_my_phone') || userProfile.phone;
  const mine = myPhone ? allOrders.filter(o => o.customer_phone === myPhone) : allOrders.slice(0, 5);
  document.getElementById('customer-orders-empty').classList.toggle('hidden', mine.length > 0);
  document.getElementById('customer-orders-list').innerHTML = mine.map(o => `<div class="aff-card p-3 flex justify-between"><div><b>${o.shop_name}</b> • ${o.delivery_area || ''}<p class="text-slate-400">${o.items_summary} — Rs. ${o.total_amount}</p></div><span class="text-orange-400 font-bold">${o.status}</span></div>`).join('');
}

function renderProfileView() {
  document.getElementById('profile-name-txt').innerText = userProfile.name || 'AL FAHAD';
  document.getElementById('profile-email-txt').innerText = userProfile.email || 'alfahad12food@gmail.com';
  const myOrders = allOrders.filter(o => o.customer_phone && o.customer_phone === userProfile.phone);
  const spent = myOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  document.getElementById('stat-total-orders').innerText = myOrders.length;
  document.getElementById('stat-active-orders').innerText = myOrders.filter(o => !['Delivered','Return'].includes(o.status)).length;
  document.getElementById('stat-total-spent').innerText = `Rs.${(spent / 1000).toFixed(1)}k`;
  document.getElementById('stat-wallet').innerText = `Rs.${(Number(userProfile.wallet || 0) / 1000).toFixed(1)}k`;
  document.getElementById('profile-history-empty').innerText = myOrders.length ? `${myOrders.length} orders` : 'No orders yet';
  document.getElementById('profile-wallet-detail').innerText = `Wallet: Rs. ${userProfile.wallet || 0}`;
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
    
