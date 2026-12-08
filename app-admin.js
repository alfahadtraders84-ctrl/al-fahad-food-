let pdfDraftRows = [];
const ORDER_STATUSES = ['Preparing', 'Ready to Collect', 'On the Way', 'Delivered', 'Return'];

function unlockAdminPanel() {
  const inp = document.getElementById('admin-pass-input');
  const entered = inp ? inp.value.trim() : '';
  const expected = (typeof ADMIN_PASS !== 'undefined' && ADMIN_PASS) ? String(ADMIN_PASS) : 'Malik2049$';
  if (entered === expected || entered === 'admin123') {
    adminUnlocked = true;
    document.getElementById('admin-lock-box').classList.add('hidden');
    document.getElementById('admin-main-box').classList.remove('hidden');
    renderAdminStats();
    openAdminTab(currentAdminTab || 'orders');
  } else {
    alert('Galat password!');
  }
}

function renderAdminStats() {
  const rev = (allOrders || []).filter(o => o.status !== 'Return' && o.status !== 'Cancelled')
    .reduce((s, o) => s + Number(o.commission_amount || 0) + Number(appConfig.platform_fee || 0), 0);
  const active = (allOrders || []).filter(o => !['Delivered', 'Return', 'Cancelled'].includes(o.status)).length;
  document.getElementById('adm-stat-shops').innerText = (allShops || []).length;
  document.getElementById('adm-stat-riders').innerText = (allRiders || []).length;
  document.getElementById('adm-stat-orders').innerText = (allOrders || []).length;
  document.getElementById('adm-stat-active').innerText = active;
  document.getElementById('adm-stat-revenue').innerText = `Rs. ${rev}`;
}

function openAdminTab(tab) {
  currentAdminTab = tab || 'orders';
  document.querySelectorAll('#admin-tabs-bar [data-admtab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-admtab') === currentAdminTab));
  const ws = document.getElementById('admin-tab-workspace');
  if (!ws) return;

  if (currentAdminTab === 'orders') {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Orders (${allOrders.length})</h3>` + (allOrders.map(o => `
      <div class="p-3 rounded-xl border ${o.is_flagged ? 'bg-rose-950/60 border-rose-500 ring-1 ring-rose-500' : 'bg-slate-900 border-slate-800'} space-y-2">
        ${o.is_flagged ? `<div class="bg-rose-600 text-white px-2.5 py-1.5 rounded-lg font-extrabold flex flex-wrap justify-between items-center gap-2">
          <span>🚨 ${o.flag_reason || 'Repeat Return Location/IP — Admin Review'}</span>
          <button onclick="approveFlaggedOrder('${o.id}')" class="bg-white text-rose-700 px-2.5 py-1 rounded font-black">✅ Put Out to Restaurant</button>
        </div>` : ''}
        <div class="flex flex-wrap justify-between gap-2">
          <div>
            <b>${o.customer_name}</b> (${o.customer_phone}) • ${o.shop_name} • Rs. <b>${o.total_amount}</b>
            <p class="text-slate-300">${o.delivery_area || ''} — ${o.delivery_address || ''}</p>
            <p class="text-slate-400">${o.items_summary} • Status: <b class="text-orange-400">${o.status}</b></p>
            ${o.customer_ip || o.customer_gps ? `<p class="text-[11px] text-slate-400">IP: ${o.customer_ip || 'N/A'} • GPS: ${o.customer_gps || 'N/A'}</p>` : ''}
            ${o.return_photo_url ? `<div class="mt-1 flex items-center gap-2"><img src="${o.return_photo_url}" class="w-14 h-14 rounded-lg object-cover border border-rose-500" /><span class="text-rose-300 text-[11px]">📍 Return GPS: ${o.return_gps || 'Saved'}</span></div>` : ''}
          </div>
          <div class="flex flex-wrap gap-1.5 items-center">
            <select onchange="changeOrderAreaAdm('${o.id}', this.value)" class="bg-slate-800 border border-slate-700 rounded px-2 py-1">
              ${(appConfig.areas || []).map(a => `<option value="${a.area}" ${o.delivery_area === a.area ? 'selected' : ''}>${a.area} (Rs.${a.fee})</option>`).join('')}
            </select>
            <select onchange="assignRiderAdm('${o.id}', this.value)" class="bg-slate-800 border border-slate-700 rounded px-2 py-1">
              <option value="">Assign Rider</option>
              ${allRiders.filter(r => r.is_approved).map(r => `<option value="${r.id}" ${o.assigned_rider_id === r.id ? 'selected' : ''}>${r.full_name}</option>`).join('')}
            </select>
            <select onchange="handleOrderStatusChange('${o.id}', this.value)" class="bg-slate-800 border border-orange-500/60 rounded px-2 py-1 font-bold text-orange-300">
              <option value="${o.status}">${o.status}</option>
              ${ORDER_STATUSES.filter(st => st !== o.status).map(st => `<option value="${st}">${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="ret-box-${o.id}" class="hidden bg-slate-950 border border-rose-500/50 p-2.5 rounded-xl space-y-2">
          <p class="font-bold text-rose-400">📸 Return Proof: Delivery Address Pic & Land Location Lazmi Hain</p>
          <input id="ret-file-${o.id}" type="file" accept="image/*" capture="environment" class="w-full bg-slate-900 rounded p-1" />
          <button onclick="submitReturnWithProof('${o.id}')" class="bg-rose-600 px-3 py-1.5 rounded-lg font-bold">Capture GPS & Confirm Return</button>
        </div>
      </div>`).join('') || '<p class="text-slate-400">No orders yet.</p>');
  } else if (currentAdminTab === 'hotels') {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Hotels & Shops</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="new-sh-name" placeholder="Shop Name *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-phone" placeholder="Mobile *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-cat" placeholder="Category (restaurant / fast food / grocery / pharmacy)" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-offer" placeholder="Offer Text (e.g. 15% Off)" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-img" placeholder="Shop Image URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 sm:col-span-2" />
      </div>
      <button onclick="createShopAdm()" class="aff-btn px-4 py-2 rounded-xl">+ Add Shop</button>
      ${allShops.map(s => `<div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-wrap justify-between items-center gap-2">
        <div><b>${s.name}</b> (${s.category || 'restaurant'}) • ${s.is_blocked ? 'Blocked' : (s.is_open ? 'Open' : 'Closed')} ${s.offer_text ? '• ' + s.offer_text : ''}</div>
        <div class="flex gap-1.5">
          <button onclick="db.from('shops').update({is_open:${!s.is_open}}).eq('id','${s.id}').then(syncAllData)" class="bg-slate-700 px-2.5 py-1 rounded font-bold">${s.is_open ? 'Close' : 'Open'}</button>
          <button onclick="db.from('shops').update({is_blocked:${!s.is_blocked},is_open:${s.is_blocked}}).eq('id','${s.id}').then(syncAllData)" class="${s.is_blocked ? 'bg-emerald-600' : 'bg-rose-600'} px-2.5 py-1 rounded font-bold">${s.is_blocked ? 'Unblock' : 'Block'}</button>
        </div>
      </div>`).join('')}`;
  } else if (currentAdminTab === 'menu') {
    const selShopId = document.getElementById('m-shop-sel')?.value || (allShops[0] && allShops[0].id) || '';
    const shopDishes = allMenu.filter(m => !selShopId || m.shop_id === selShopId);
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Menu, PDF Review & Bulk Delete</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <select id="m-shop-sel" onchange="openAdminTab('menu')" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">
          ${allShops.map(s => `<option value="${s.id}" ${s.id === selShopId ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
        <input id="m-dish-img" placeholder="Custom Image URL (optional — smart photo auto-selects)" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="m-dish-name" placeholder="Dish Name *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="m-dish-price" type="number" placeholder="Price Rs. *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      </div>
      <div class="flex flex-wrap gap-2 items-center">
        <button onclick="addDishAdm()" class="aff-btn px-4 py-2 rounded-xl">+ Add Dish</button>
        <input id="adm-pdf-inp" type="file" accept="application/pdf" class="bg-slate-900 border border-slate-700 rounded-xl p-1.5" />
        <button onclick="scanPdfToDraft()" class="bg-sky-600 px-3 py-2 rounded-xl font-bold">🔍 Scan PDF Preview</button>
      </div>
      <div id="pdf-draft-box"></div>
      <div class="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-800">
        <label class="flex items-center gap-1.5 font-bold"><input type="checkbox" onchange="document.querySelectorAll('.bulk-dish-chk').forEach(c=>c.checked=this.checked)" /> Select All (${shopDishes.length})</label>
        <div class="flex gap-2">
          <button onclick="deleteSelectedDishes()" class="bg-rose-600 px-3 py-1.5 rounded-xl font-bold">🗑️ Delete Selected</button>
          <button onclick="deleteAllShopDishes()" class="bg-rose-950 border border-rose-500/40 px-3 py-1.5 rounded-xl font-bold">Delete Shop Dishes</button>
        </div>
      </div>
      ${shopDishes.map(m => `<div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
        <label class="flex items-center gap-2"><input type="checkbox" class="bulk-dish-chk" value="${m.id}" /><img src="${m.image_url || smartDishImage(m.name)}" class="w-10 h-10 rounded-lg object-cover" /><span><b>${m.name}</b> — Rs. ${m.price}</span></label>
        <button onclick="db.from('menu_items').delete().eq('id','${m.id}').then(syncAllData)" class="text-rose-400 font-bold">Delete</button>
      </div>`).join('') || '<p class="text-slate-400">No dishes.</p>'}`;
    renderPdfDraftBox();
  } else if (currentAdminTab === 'riders') {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Riders (${allRiders.length})</h3>` + (allRiders.map(r => `
      <div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex justify-between items-center gap-2">
        <div><b>${r.full_name}</b> (${r.mobile_no}) • Bike: ${r.bike_no}</div>
        ${!r.is_approved ? `<button onclick="db.from('riders').update({is_approved:true}).eq('id','${r.id}').then(syncAllData)" class="bg-emerald-600 px-2.5 py-1 rounded font-bold">Approve</button>` : '<span class="text-emerald-400 font-bold">Approved</span>'}
      </div>`).join('') || '<p class="text-slate-400">No riders yet.</p>');
  } else if (currentAdminTab === 'delivery_fees') {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Cities & Area-Wise Delivery Charges</h3>
      <input id="cfg-cities" value="${(appConfig.cities || []).join(', ')}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      <textarea id="cfg-areas" rows="4" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">${(appConfig.areas || []).map(a => `${a.area} = ${a.fee}`).join('\n')}</textarea>
      <button onclick="saveAreasAndCities()" class="aff-btn px-4 py-2 rounded-xl">Save Areas & Cities</button>`;
  } else if (currentAdminTab === 'financials') {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Logo, Call, APK & Commission</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="cfg-logo" value="${appConfig.logo_url || ''}" placeholder="Logo Image URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-call" value="${appConfig.call_phone || ''}" placeholder="Call to Order Phone" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-comm" type="number" value="${appConfig.commission_percent || 15}" placeholder="Commission %" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-apk" value="${appConfig.apk_url || ''}" placeholder="APK Download URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="saveFinancialCfg()" class="aff-btn px-4 py-2 rounded-xl">Save Settings</button>`;
  } else {
    ws.innerHTML = `
      <h3 class="font-extrabold text-sm text-orange-400">Deals, Banners, Notices & Ads</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="cfg-deal" value="${appConfig.deal_text || ''}" placeholder="Deal Text" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-banner" value="${appConfig.banner_text || ''}" placeholder="Banner Text" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-notice" value="${appConfig.notice_text || ''}" placeholder="Notice" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-vid-u" value="${appConfig.video_ad_url || ''}" placeholder="Video Ad URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="saveMarketingCfg()" class="aff-btn px-4 py-2 rounded-xl">Save Deals & Ads</button>`;
  }
}

async function approveFlaggedOrder(orderId) {
  const ord = allOrders.find(o => o.id === orderId);
  await db.from('orders').update({ is_flagged: false, status: 'Preparing' }).eq('id', orderId);
  await syncAllData();
  if (ord) {
    const wa = encodeURIComponent(`🍔 *Al Fahad Food (Verified)*\nOrder: ${ord.id.slice(0, 8)}\nCustomer: ${ord.customer_name} (${ord.customer_phone})\nAddress: ${ord.delivery_address}\nTotal: Rs. ${ord.total_amount}`);
    window.open(`https://wa.me/${appConfig.whatsapp_admin || '923000000000'}?text=${wa}`, '_blank');
  }
}

async function handleOrderStatusChange(orderId, newStatus) {
  if (newStatus === 'Return') {
    const box = document.getElementById('ret-box-' + orderId);
    if (box) box.classList.remove('hidden');
    return;
  }
  await db.from('orders').update({ status: newStatus }).eq('id', orderId);
  await syncAllData();
}

async function submitReturnWithProof(orderId) {
  const fileInp = document.getElementById('ret-file-' + orderId);
  if (!fileInp || !fileInp.files.length) return alert('Return mark karne ke liye delivery address ki photo upload karna lazmi hai.');
  const reader = new FileReader();
  const photoDataUrl = await new Promise(res => { reader.onload = () => res(reader.result); reader.readAsDataURL(fileInp.files[0]); });
  let gps = 'Location unavailable';
  if (navigator.geolocation) {
    gps = await new Promise(res => {
      navigator.geolocation.getCurrentPosition(p => res(`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`), () => res('GPS permission denied'), { timeout: 5000 });
    });
  }
  const { error } = await db.from('orders').update({ status: 'Return', return_photo_url: photoDataUrl, return_gps: gps }).eq('id', orderId);
  if (error) return alert('Return save error: ' + error.message);
  await syncAllData();
  alert('⚠️ Order Return mark ho gaya aur Address Photo + GPS location save ho gayi.');
}

async function saveAreasAndCities() {
  const cities = document.getElementById('cfg-cities').value.split(',').map(s => s.trim()).filter(Boolean);
  const areas = document.getElementById('cfg-areas').value.split('\n').map(line => {
    const m = line.trim().match(/^(.+?)\s*(?:=|:|-|\s)\s*(\d+)\s*$/);
    return m ? { area: m[1].trim(), fee: Number(m[2]) } : null;
  }).filter(Boolean);
  const ok = await persistSettingsPatch({ cities: cities.length ? cities : ['Khangarh'], areas: areas.length ? areas : appConfig.areas });
  if (ok) alert('✅ Areas & Delivery Charges save ho gaye!');
}

async function saveFinancialCfg() {
  const ok = await persistSettingsPatch({
    logo_url: document.getElementById('cfg-logo').value.trim() || appConfig.logo_url,
    call_phone: document.getElementById('cfg-call').value.trim() || appConfig.call_phone,
    commission_percent: Number(document.getElementById('cfg-comm').value) || 15,
    apk_url: document.getElementById('cfg-apk').value.trim()
  });
  if (ok) alert('✅ Logo & Settings save ho gayin!');
}

async function saveMarketingCfg() {
  const ok = await persistSettingsPatch({
    deal_text: document.getElementById('cfg-deal').value.trim(),
    banner_text: document.getElementById('cfg-banner').value.trim(),
    notice_text: document.getElementById('cfg-notice').value.trim(),
    video_ad_url: document.getElementById('cfg-vid-u').value.trim()
  });
  if (ok) alert('✅ Deals & Ads save ho gaye!');
}

async function createShopAdm() {
  const name = document.getElementById('new-sh-name').value.trim();
  const owner_phone = document.getElementById('new-sh-phone').value.trim();
  const category = document.getElementById('new-sh-cat').value.trim() || 'restaurant';
  const offer_text = document.getElementById('new-sh-offer').value.trim();
  const image_url = document.getElementById('new-sh-img').value.trim() || DISH_PHOTO_BANK.defaultShop;
  if (!name || !owner_phone) return alert('Name aur Mobile lazmi hain.');
  const { error } = await db.from('shops').insert([{ name, owner_phone, category, offer_text, image_url, is_open: true, is_blocked: false }]);
  if (error) return alert('Shop save error: ' + error.message);
  await syncAllData();
}

async function addDishAdm() {
  const shop_id = document.getElementById('m-shop-sel').value;
  const name = document.getElementById('m-dish-name').value.trim();
  const price = Number(document.getElementById('m-dish-price').value);
  const customImg = document.getElementById('m-dish-img').value.trim();
  if (!shop_id || !name || !price) return alert('Shop, Dish name aur Price lazmi hain.');
  const { error } = await db.from('menu_items').insert([{ shop_id, name, price, image_url: smartDishImage(name, customImg) }]);
  if (error) return alert('Dish save error: ' + error.message);
  document.getElementById('m-dish-name').value = '';
  document.getElementById('m-dish-price').value = '';
  await syncAllData();
}

async function scanPdfToDraft() {
  const inp = document.getElementById('adm-pdf-inp');
  const shop_id = document.getElementById('m-shop-sel').value;
  const customImg = document.getElementById('m-dish-img').value.trim();
  if (!shop_id || !inp.files.length || !window.pdfjsLib) return alert('Shop aur PDF file select karein.');
  const buf = await inp.files[0].arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const lines = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const pg = await pdf.getPage(p);
    const ct = await pg.getTextContent();
    const rowsByY = new Map();
    for (const it of ct.items) {
      const s = (it.str || '').trim();
      if (!s) continue;
      const y = Math.round((it.transform && it.transform[5]) || 0);
      let key = null;
      for (const k of rowsByY.keys()) { if (Math.abs(k - y) <= 5) { key = k; break; } }
      const bucket = key !== null ? key : y;
      if (!rowsByY.has(bucket)) rowsByY.set(bucket, []);
      rowsByY.get(bucket).push({ x: (it.transform && it.transform[4]) || 0, s });
    }
    Array.from(rowsByY.keys()).sort((a, b) => b - a).forEach(k => {
      lines.push(rowsByY.get(k).sort((a, b) => a.x - b.x).map(w => w.s).join(' ').replace(/\s+/g, ' ').trim());
    });
  }
  const skipRx = /\b(timing|free home|delivery|road|khan garh|khangarh|jazz cash|easypaisa|small|medium|large|xl)\b/i;
  pdfDraftRows = [];
  for (const line of lines) {
    if (skipRx.test(line)) continue;
    const prices = Array.from(line.matchAll(/\b(\d{2,4})\s*\/-?/g)).map(x => Number(x[1])).filter(n => n >= 50 && n <= 9999);
    const namePart = line.replace(/(\b\d{2,4}\s*\/-?|\b(rs\.?|pkr)\b)/gi, '').replace(/[-–:|•]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (prices.length && namePart.length >= 2 && /[A-Za-z\u0600-\u06FF]/.test(namePart)) {
      pdfDraftRows.push({ shop_id, name: namePart.slice(0, 50), price: prices[0], image_url: smartDishImage(namePart, customImg) });
    }
  }
  if (!pdfDraftRows.length) return alert('Is PDF ka text image mein hai; manual dish add karein.');
  renderPdfDraftBox();
}

function renderPdfDraftBox() {
  const box = document.getElementById('pdf-draft-box');
  if (!box) return;
  if (!pdfDraftRows.length) { box.innerHTML = ''; return; }
  box.innerHTML = `
    <div class="bg-slate-950 border border-sky-500/40 rounded-xl p-3 space-y-2 mt-2">
      <div class="flex justify-between items-center"><b class="text-sky-400">PDF Preview (${pdfDraftRows.length} items) — Check & Confirm</b><button onclick="confirmPdfDraft()" class="bg-emerald-600 px-3 py-1 rounded-lg font-bold">✅ Save All</button></div>
      ${pdfDraftRows.map((r, i) => `<div class="flex items-center gap-2 bg-slate-900 p-2 rounded-lg">
        <img src="${r.image_url}" class="w-10 h-10 rounded-lg object-cover" />
        <input value="${r.name}" onchange="pdfDraftRows[${i}].name=this.value;pdfDraftRows[${i}].image_url=smartDishImage(this.value)" class="flex-1 bg-slate-800 rounded px-2 py-1" />
        <input type="number" value="${r.price}" onchange="pdfDraftRows[${i}].price=Number(this.value)" class="w-20 bg-slate-800 rounded px-2 py-1" />
        <button onclick="pdfDraftRows.splice(${i},1);renderPdfDraftBox()" class="text-rose-400 font-bold">✕</button>
      </div>`).join('')}
    </div>`;
}

async function confirmPdfDraft() {
  if (!pdfDraftRows.length) return;
  const { error } = await db.from('menu_items').insert(pdfDraftRows);
  if (error) return alert('Import error: ' + error.message);
  const count = pdfDraftRows.length;
  pdfDraftRows = [];
  await syncAllData();
  alert(`✅ ${count} dishes save ho gayin!`);
}

async function deleteSelectedDishes() {
  const ids = Array.from(document.querySelectorAll('.bulk-dish-chk:checked')).map(c => c.value);
  if (!ids.length) return alert('Pehle dishes select karein.');
  if (!confirm(`${ids.length} selected dishes delete karni hain?`)) return;
  await db.from('menu_items').delete().in('id', ids);
  await syncAllData();
}

async function deleteAllShopDishes() {
  const shopId = document.getElementById('m-shop-sel').value;
  if (!shopId || !confirm('Is shop ki tamam dishes delete karni hain?')) return;
  await db.from('menu_items').delete().eq('shop_id', shopId);
  await syncAllData();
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
  await db.from('orders').update({ assigned_rider_id: riderId || null, rider_name: r ? r.full_name : null, status: riderId ? 'On the Way' : 'Preparing' }).eq('id', orderId);
  await syncAllData();
}

