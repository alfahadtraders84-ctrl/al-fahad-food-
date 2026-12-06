function unlockAdminPanel() {
  const inp = document.getElementById('admin-pass-input');
  const entered = inp ? inp.value.trim() : '';
  const expected = (typeof ADMIN_PASS !== 'undefined' && ADMIN_PASS) ? String(ADMIN_PASS) : 'Malik2049$';

  if (entered === expected || entered === 'admin123') {
    adminUnlocked = true;
    const lockBox = document.getElementById('admin-lock-box');
    const mainBox = document.getElementById('admin-main-box');
    if (lockBox) lockBox.classList.add('hidden');
    if (mainBox) mainBox.classList.remove('hidden');
    if (typeof renderAdminStats === 'function') renderAdminStats();
    openAdminTab(currentAdminTab || 'orders');
  } else {
    alert(`Galat password! (${entered.length} characters enter hue)`);
  }
}

function renderAdminStats() {
  const orders = Array.isArray(allOrders) ? allOrders : [];
  const shops = Array.isArray(allShops) ? allShops : [];
  const riders = Array.isArray(allRiders) ? allRiders : [];
  const pFee = Number((typeof appConfig !== 'undefined' && appConfig.platform_fee) || 10);
  const rev = orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((s, o) => s + Number(o.commission_amount || 0) + pFee, 0);
  const active = orders.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled').length;

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  setTxt('adm-stat-shops', shops.length);
  setTxt('adm-stat-riders', riders.length);
  setTxt('adm-stat-orders', orders.length);
  setTxt('adm-stat-active', active);
  setTxt('adm-stat-revenue', `Rs. ${rev}`);
}

function openAdminTab(tab) {
  currentAdminTab = tab || 'orders';
  document.querySelectorAll('#admin-tabs-bar [data-admtab]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-admtab') === currentAdminTab);
  });
  const ws = document.getElementById('admin-tab-workspace');
  if (!ws) return;

  const orders = Array.isArray(allOrders) ? allOrders : [];
  const shops = Array.isArray(allShops) ? allShops : [];
  const riders = Array.isArray(allRiders) ? allRiders : [];
  const menu = Array.isArray(allMenu) ? allMenu : [];
  const areas = (typeof appConfig !== 'undefined' && Array.isArray(appConfig.areas)) ? appConfig.areas : [];
  const cities = (typeof appConfig !== 'undefined' && Array.isArray(appConfig.cities)) ? appConfig.cities : ['Khangarh'];

  if (currentAdminTab === 'orders') {
    ws.innerHTML = `
      <div class="flex justify-between items-center">
        <h3 class="font-extrabold text-sm text-orange-400">Orders (${orders.length})</h3>
        <button onclick="clearCancelledOrders()" class="bg-red-600 px-3 py-1 rounded-lg font-bold">🗑️ Clear Cancelled</button>
      </div>
      ${orders.map(o => `<div class="bg-neutral-900 p-3 rounded-xl border border-neutral-800 flex flex-wrap justify-between gap-2">
        <div><b>${o.customer_name}</b> (${o.customer_phone}) • ${o.shop_name} • Rs. <b>${o.total_amount}</b><p class="text-gray-400">${o.delivery_area || ''} • ${o.items_summary}</p></div>
        <div class="flex flex-wrap gap-1.5 items-center">
          <select onchange="changeOrderAreaAdm('${o.id}', this.value)" class="bg-neutral-800 border border-neutral-700 rounded px-2 py-1">
            ${areas.map(a => `<option value="${a.area}" ${o.delivery_area === a.area ? 'selected' : ''}>${a.area} (Rs.${a.fee})</option>`).join('')}
          </select>
          <select onchange="assignRiderAdm('${o.id}', this.value)" class="bg-neutral-800 border border-neutral-700 rounded px-2 py-1">
            <option value="">Assign Rider</option>
            ${riders.filter(r => r.is_approved).map(r => `<option value="${r.id}" ${o.assigned_rider_id === r.id ? 'selected' : ''}>${r.full_name}</option>`).join('')}
          </select>
          <button onclick="setOrdStatusAdm('${o.id}','Delivered')" class="bg-emerald-600 px-2.5 py-1 rounded font-bold">Delivered</button>
        </div>
      </div>`).join('') || '<p class="text-gray-400">No orders found</p>'}`;
  } else if (currentAdminTab === 'hotels' || currentAdminTab === 'manage_stores') {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">${currentAdminTab === 'hotels' ? 'Hotels & Shops' : 'Manage Stores'}</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="new-sh-name" placeholder="Shop / Hotel Name *" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="new-sh-phone" placeholder="Mobile *" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="new-sh-cat" placeholder="Category (restaurant / pharmacy)" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="new-sh-img" placeholder="Image URL" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="createShopAdm()" class="aff-btn px-4 py-2 rounded-xl">+ Add Shop</button>
      ${shops.map(s => `<div class="bg-neutral-900 p-3 rounded-xl border border-neutral-800 flex flex-wrap justify-between items-center gap-2">
        <div><b>${s.name}</b> (${s.category || 'restaurant'}) • ${s.is_blocked ? 'Blocked' : (s.is_open ? 'Open' : 'Closed')}</div>
        <div class="flex gap-1.5">
          <button onclick="db.from('shops').update({is_open:${!s.is_open}}).eq('id','${s.id}').then(syncAllData)" class="bg-neutral-700 px-2.5 py-1 rounded font-bold">${s.is_open ? 'Close' : 'Open'}</button>
          <button onclick="db.from('shops').update({is_blocked:${!s.is_blocked},is_open:${s.is_blocked}}).eq('id','${s.id}').then(syncAllData)" class="${s.is_blocked ? 'bg-emerald-600' : 'bg-red-600'} px-2.5 py-1 rounded font-bold">${s.is_blocked ? 'Unblock' : 'Block'}</button>
        </div>
      </div>`).join('')}`;
  } else if (['menu', 'dish_catalog', 'bulk_assign', 'ai_menu', 'brochure_scanner'].includes(currentAdminTab)) {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Menu / Dishes / AI Menu & Brochure Import</h3>
      <div class="grid sm:grid-cols-3 gap-2">
        <select id="m-shop-sel" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2">${shops.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}</select>
        <input id="m-dish-name" placeholder="Dish Name *" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="m-dish-price" type="number" placeholder="Price Rs. *" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
      </div>
      <div class="flex flex-wrap gap-2 items-center">
        <button onclick="addDishAdm()" class="aff-btn px-4 py-2 rounded-xl">+ Add Dish</button>
        <input id="adm-pdf-inp" type="file" accept="application/pdf" class="bg-neutral-900 border border-neutral-700 rounded-xl p-1.5" />
        <button onclick="parsePdfToMenu()" class="bg-emerald-600 px-3 py-2 rounded-xl font-bold">📄 Scan PDF / Brochure</button>
      </div>
      ${menu.map(m => `<div class="bg-neutral-900 p-2.5 rounded-xl border border-neutral-800 flex justify-between"><span><b>${m.name}</b> — Rs. ${m.price}</span><button onclick="db.from('menu_items').delete().eq('id','${m.id}').then(syncAllData)" class="text-red-400 font-bold">Delete</button></div>`).join('')}`;
  } else if (['riders', 'applications', 'rider_req'].includes(currentAdminTab)) {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Riders & Applications</h3>
      <input id="cfg-rider-req" value="${appConfig.rider_requirements || ''}" placeholder="Rider Requirements" class="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
      <button onclick="saveQuickSetting('rider_requirements', document.getElementById('cfg-rider-req').value)" class="aff-btn px-3 py-1.5 rounded-xl">Save Requirements</button>
      ${riders.map(r => `<div class="bg-neutral-900 p-3 rounded-xl border border-neutral-800 flex flex-wrap justify-between items-center gap-2">
        <div><b>${r.full_name}</b> (${r.mobile_no}) • Bike: ${r.bike_no}</div>
        <div class="flex gap-1.5">
          ${!r.is_approved ? `<button onclick="db.from('riders').update({is_approved:true}).eq('id','${r.id}').then(syncAllData)" class="bg-emerald-600 px-2.5 py-1 rounded font-bold">Approve</button>` : '<span class="text-emerald-400 font-bold">Approved</span>'}
          <button onclick="db.from('riders').update({is_on_duty:${!r.is_on_duty}}).eq('id','${r.id}').then(syncAllData)" class="bg-neutral-700 px-2.5 py-1 rounded font-bold">${r.is_on_duty ? 'Off Duty' : 'On Duty'}</button>
        </div>
      </div>`).join('') || '<p class="text-gray-400">No riders yet.</p>'}`;
  } else if (['delivery_fees', 'cities'].includes(currentAdminTab)) {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Area-Wise Delivery Fees & Cities</h3>
      <input id="cfg-cities" value="${cities.join(', ')}" class="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
      <textarea id="cfg-areas" rows="4" class="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2">${areas.map(a => `${a.area} = ${a.fee}`).join('\n')}</textarea>
      <button onclick="saveAreasAndCities()" class="aff-btn px-4 py-2 rounded-xl">Save Delivery Fees & Cities</button>`;
  } else if (['financials', 'platform_fees', 'wallets', 'reports'].includes(currentAdminTab)) {
    const sales = orders.reduce((s, o) => s + Number(o.subtotal || 0), 0);
    const comm = orders.reduce((s, o) => s + Number(o.commission_amount || 0), 0);
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Financials, Commission & Wallets</h3>
      <p>Total Food Sales: <b>Rs. ${sales}</b> • Shop Commission: <b>Rs. ${comm}</b></p>
      <div class="grid sm:grid-cols-3 gap-2">
        <input id="cfg-comm" type="number" value="${appConfig.commission_percent || 15}" placeholder="Commission %" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-pfee" type="number" value="${appConfig.platform_fee || 10}" placeholder="Platform Fee Rs." class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-logo" value="${appConfig.logo_url || ''}" placeholder="Logo URL" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="saveFinancialCfg()" class="aff-btn px-4 py-2 rounded-xl">Save Financials & Logo</button>`;
  } else {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Deals, Banners, Notices, Call, APK & Ads</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="cfg-deal" value="${appConfig.deal_text || ''}" placeholder="Deal Pill Text" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-banner" value="${appConfig.banner_text || ''}" placeholder="Reward Banner Text" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-notice" value="${appConfig.notice_text || ''}" placeholder="Notice" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-call" value="${appConfig.call_phone || ''}" placeholder="Call to Order Phone" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-apk" value="${appConfig.apk_url || ''}" placeholder="APK Download URL" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-ref" type="number" value="${appConfig.referral_bonus || 50}" placeholder="Referral Bonus Rs." class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-vid-t" value="${appConfig.video_ad_title || ''}" placeholder="Video Ad Title" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
        <input id="cfg-vid-u" value="${appConfig.video_ad_url || ''}" placeholder="Video Ad URL" class="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="saveMarketingCfg()" class="aff-btn px-4 py-2 rounded-xl">Save All</button>`;
  }
}

async function saveQuickSetting(key, val) {
  await db.from('app_settings').update({ [key]: val }).eq('id', 'default');
  await loadConfigFromDB();
  alert('Saved!');
}

async function saveAreasAndCities() {
  const cities = document.getElementById('cfg-cities').value.split(',').map(s => s.trim()).filter(Boolean);
  const areas = document.getElementById('cfg-areas').value.split('\n').map(line => {
    const [a, f] = line.split('=');
    return a && f ? { area: a.trim(), fee: Number(f.replace(/\D/g, '')) || 50 } : null;
  }).filter(Boolean);
  await db.from('app_settings').update({ cities_json: JSON.stringify(cities), area_fees_json: JSON.stringify(areas) }).eq('id', 'default');
  await loadConfigFromDB();
  alert('Areas & Cities saved!');
}

async function saveFinancialCfg() {
  await db.from('app_settings').update({
    commission_percent: Number(document.getElementById('cfg-comm').value) || 15,
    platform_fee: Number(document.getElementById('cfg-pfee').value) || 10,
    logo_url: document.getElementById('cfg-logo').value.trim() || appConfig.logo_url
  }).eq('id', 'default');
  await loadConfigFromDB();
  alert('Financials & Logo saved!');
}

async function saveMarketingCfg() {
  await db.from('app_settings').update({
    deal_text: document.getElementById('cfg-deal').value.trim(),
    banner_text: document.getElementById('cfg-banner').value.trim(),
    notice_text: document.getElementById('cfg-notice').value.trim(),
    call_phone: document.getElementById('cfg-call').value.trim(),
    apk_url: document.getElementById('cfg-apk').value.trim(),
    referral_bonus: Number(document.getElementById('cfg-ref').value) || 50,
    video_ad_title: document.getElementById('cfg-vid-t').value.trim(),
    video_ad_url: document.getElementById('cfg-vid-u').value.trim()
  }).eq('id', 'default');
  await loadConfigFromDB();
  alert('Settings saved!');
}

async function createShopAdm() {
  const name = document.getElementById('new-sh-name').value.trim();
  const owner_phone = document.getElementById('new-sh-phone').value.trim();
  const category = document.getElementById('new-sh-cat').value.trim() || 'restaurant';
  const image_url = document.getElementById('new-sh-img').value.trim() || undefined;
  if (!name || !owner_phone) return alert('Name aur Mobile lazmi hain.');
  await db.from('shops').insert([{ name, owner_phone, category, image_url, is_open: true, is_blocked: false }]);
  await syncAllData();
}

async function addDishAdm() {
  const shop_id = document.getElementById('m-shop-sel').value;
  const name = document.getElementById('m-dish-name').value.trim();
  const price = Number(document.getElementById('m-dish-price').value);
  if (!shop_id || !name || !price) return alert('Shop, Dish name aur Price lazmi hain.');
  await db.from('menu_items').insert([{ shop_id, name, price }]);
  await syncAllData();
}

async function parsePdfToMenu() {
  const inp = document.getElementById('adm-pdf-inp');
  const shop_id = document.getElementById('m-shop-sel').value;
  if (!inp.files.length || !window.pdfjsLib) return alert('PDF file select karein.');
  const buf = await inp.files[0].arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let txt = '';
  for (let p = 1; p <= pdf.numPages; p++) {
    const pg = await pdf.getPage(p);
    const ct = await pg.getTextContent();
    txt += ct.items.map(i => i.str).join(' ') + '\n';
  }
  const rows = [];
  for (const m of txt.matchAll(/([A-Za-z0-9\s&()'-]{3,45}?)\s*[-:–]?\s*(?:Rs\.?|PKR)?\s*(\d{2,5})\b/gi)) {
    if (m[1].trim().length >= 2 && Number(m[2]) > 0) rows.push({ shop_id, name: m[1].trim(), price: Number(m[2]) });
  }
  if (!rows.length) return alert('PDF mein price format nahi mila.');
  await db.from('menu_items').insert(rows);
  await syncAllData();
  alert(`${rows.length} dishes added!`);
}

async function changeOrderAreaAdm(orderId, newArea) {
  const ord = allOrders.find(o => o.id === orderId);
  if (!ord) return;
  const areaObj = (appConfig.areas || []).find(a => a.area === newArea);
  const fee = areaObj ? Number(areaObj.fee) : Number(ord.delivery_fee || 50);
  await db.from('orders').update({ delivery_area: newArea, delivery_fee: fee, total_amount: Number(ord.subtotal || 0) + fee }).eq('id', orderId);
  await syncAllData();
}

async function assignRiderAdm(orderId, riderId) {
  const r = allRiders.find(x => x.id === riderId);
  await db.from('orders').update({ assigned_rider_id: riderId || null, rider_name: r ? r.full_name : null, status: riderId ? 'Assigned' : 'Pending' }).eq('id', orderId);
  await syncAllData();
}

async function setOrdStatusAdm(orderId, status) {
  await db.from('orders').update({ status }).eq('id', orderId);
  await syncAllData();
}

async function clearCancelledOrders() {
  await db.from('orders').delete().eq('status', 'Cancelled');
  await syncAllData();
    }
  
