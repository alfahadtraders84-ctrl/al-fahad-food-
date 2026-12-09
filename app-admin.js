let pdfDraftRows = [];
const ORDER_STATUSES = ['Preparing', 'Ready to Collect', 'On the Way', 'Delivered', 'Return'];

function renderAdminStats() {
  const rev = (allOrders || []).filter(o => !['Return', 'Cancelled'].includes(o.status))
    .reduce((s, o) => s + Number(o.commission_amount || 0) + Number(appConfig.platform_fee || 0), 0);
  const el = id => document.getElementById(id);
  if (el('adm-stat-shops')) el('adm-stat-shops').innerText = (allShops || []).length;
  if (el('adm-stat-riders')) el('adm-stat-riders').innerText = (allRiders || []).length;
  if (el('adm-stat-orders')) el('adm-stat-orders').innerText = (allOrders || []).length;
  if (el('adm-stat-active')) el('adm-stat-active').innerText = (allOrders || []).filter(o => !['Delivered', 'Return', 'Cancelled'].includes(o.status)).length;
  if (el('adm-stat-revenue')) el('adm-stat-revenue').innerText = `Rs. ${rev}`;
}

function openAdminTab(tab) {
  currentAdminTab = tab || 'orders';
  document.querySelectorAll('#admin-tabs-bar [data-admtab]').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-admtab') === currentAdminTab);
  });
  const ws = document.getElementById('admin-tab-workspace');
  if (!ws) return;

  if (currentAdminTab === 'orders') {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Orders (${allOrders.length})</h3>` + (allOrders.map(o => `
      <div class="p-3 rounded-xl border ${o.is_flagged ? 'bg-rose-950/60 border-rose-500 ring-1 ring-rose-500' : 'bg-slate-900 border-slate-800'} space-y-2">
        ${o.is_flagged ? `<div class="bg-rose-600 text-white px-2.5 py-1.5 rounded-lg font-extrabold flex flex-wrap justify-between items-center gap-2">
          <span>🚨 ${o.flag_reason || 'Repeat Return IP/Location — Admin Review'}</span>
          <button onclick="approveFlaggedOrder('${o.id}')" class="bg-white text-rose-700 px-2.5 py-1 rounded font-black">✅ Put Out to Restaurant</button>
        </div>` : ''}
        <div class="flex flex-wrap justify-between gap-2">
          <div>
            <b>${o.customer_name}</b> (${o.customer_phone}) • ${o.shop_name} • Rs. <b>${o.total_amount}</b>
            <p class="text-slate-300">${o.delivery_area || ''} — ${o.delivery_address || ''}</p>
            <p class="text-slate-400">${o.items_summary} • Status: <b class="text-orange-400">${o.status}</b></p>
            ${o.customer_ip || o.customer_gps ? `<p class="text-[11px] text-slate-400">IP: ${o.customer_ip || 'N/A'} • GPS: ${o.customer_gps || 'N/A'}</p>` : ''}
            ${o.return_photo_url ? `<div class="mt-1 flex items-center gap-2"><img src="${o.return_photo_url}" class="w-14 h-14 rounded-lg object-cover border border-rose-500" /><span class="text-rose-300 text-[11px]">📍 Return GPS: ${o.return_gps || ''}</span></div>` : ''}
          </div>
          <div class="flex flex-wrap gap-1.5 items-center">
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
          <p class="font-bold text-rose-400">📸 Return Proof: Delivery Address Pic + Land Location Lazmi</p>
          <input id="ret-file-${o.id}" type="file" accept="image/*" capture="environment" class="w-full bg-slate-900 rounded p-1" />
          <button onclick="submitReturnWithProof('${o.id}')" class="bg-rose-600 px-3 py-1.5 rounded-lg font-bold">Capture GPS & Confirm Return</button>
        </div>
      </div>`).join('') || '<p class="text-slate-400">Abhi koi order nahi aaya.</p>');
  } else if (currentAdminTab === 'settlements') {
    const valid = allOrders.filter(o => !['Return', 'Cancelled'].includes(o.status));
    const shopRows = allShops.map(s => {
      const ords = valid.filter(o => o.shop_id === s.id && !o.shop_settled);
      const gross = ords.reduce((sum, o) => sum + Number(o.subtotal || 0), 0);
      const comm = ords.reduce((sum, o) => sum + Number(o.commission_amount || 0), 0);
      return { shop: s, count: ords.length, gross, comm, payable: Math.max(0, gross - comm) };
    });
    const riderRows = allRiders.map(r => {
      const ords = valid.filter(o => o.assigned_rider_id === r.id && o.status === 'Delivered' && !o.rider_settled);
      const fees = ords.reduce((sum, o) => sum + Number(o.delivery_fee || 0), 0);
      const pct = Number(r.commission_percent || 80);
      const payable = Math.round((fees * pct) / 100);
      return { rider: r, count: ords.length, fees, adminComm: Math.max(0, fees - payable), payable };
    });
    ws.innerHTML = `<div id="print-summary-area" class="space-y-4">
      <div class="flex justify-between items-center"><h3 class="font-extrabold text-sm text-orange-400">💰 Shop & Rider Hisab Summary</h3><button onclick="printAdminSummary()" class="bg-sky-600 px-3 py-1.5 rounded-xl font-bold">🖨️ Print Summary</button></div>
      <h4 class="font-bold text-amber-300">🏪 Hotels / Shops</h4>
      ${shopRows.map(x => `<div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-wrap justify-between items-center gap-2">
        <div><b>${x.shop.name}</b> (${x.count} orders) • Collection: <b>Rs. ${x.gross}</b> • Commission: <b class="text-rose-400">Rs. ${x.comm}</b> • Pay Shop: <b class="text-emerald-400">Rs. ${x.payable}</b></div>
        <button onclick="payShopAdmin('${x.shop.id}','${String(x.shop.name).replace(/'/g, "\\'")}',${x.gross},${x.comm},${x.payable})" class="bg-emerald-600 px-3 py-1.5 rounded-lg font-bold" ${x.count === 0 ? 'disabled style="opacity:0.4"' : ''}>💸 Pay Rs. ${x.payable}</button>
      </div>`).join('') || '<p class="text-slate-400">Koi shop nahi.</p>'}
      <h4 class="font-bold text-sky-300 pt-2 border-t border-slate-800">🛵 Riders</h4>
      ${riderRows.map(x => `<div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex flex-wrap justify-between items-center gap-2">
        <div><b>${x.rider.full_name}</b> (${x.count} delivered) • Fees: <b>Rs. ${x.fees}</b> • Admin Comm: <b class="text-rose-400">Rs. ${x.adminComm}</b> • Pay Rider: <b class="text-emerald-400">Rs. ${x.payable}</b></div>
        <button onclick="payRiderAdmin('${x.rider.id}','${String(x.rider.full_name).replace(/'/g, "\\'")}',${x.fees},${x.adminComm},${x.payable})" class="bg-emerald-600 px-3 py-1.5 rounded-lg font-bold" ${x.count === 0 ? 'disabled style="opacity:0.4"' : ''}>💸 Pay Rs. ${x.payable}</button>
      </div>`).join('') || '<p class="text-slate-400">Koi rider nahi.</p>'}
    </div>`;
  } else if (currentAdminTab === 'hotels') {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Hotels & Shops</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="new-sh-name" placeholder="Shop Name *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-phone" placeholder="Mobile *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-cat" placeholder="Category (restaurant / fast food / grocery / pharmacy)" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-offer" placeholder="Offer Text" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-sh-img" placeholder="Shop Image URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 sm:col-span-2" />
      </div>
      <button onclick="createShopAdm()" class="aff-btn px-4 py-2 rounded-xl">+ Add Shop</button>
      ${allShops.map(s => `<div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex justify-between items-center gap-2">
        <div><b>${s.name}</b> (${s.category || 'restaurant'}) • ${s.is_open ? 'Open' : 'Closed'}</div>
        <div class="flex gap-1.5">
          <button onclick="db.from('shops').update({is_open:${!s.is_open}}).eq('id','${s.id}').then(syncAllData)" class="bg-slate-700 px-2.5 py-1 rounded font-bold">${s.is_open ? 'Close' : 'Open'}</button>
          <button onclick="db.from('shops').update({is_blocked:${!s.is_blocked},is_open:${s.is_blocked}}).eq('id','${s.id}').then(syncAllData)" class="${s.is_blocked ? 'bg-emerald-600' : 'bg-rose-600'} px-2.5 py-1 rounded font-bold">${s.is_blocked ? 'Unblock' : 'Block'}</button>
        </div>
      </div>`).join('')}`;
  } else if (currentAdminTab === 'menu') {
    const selShopId = document.getElementById('m-shop-sel')?.value || (allShops[0] && allShops[0].id) || '';
    const shopDishes = allMenu.filter(m => !selShopId || m.shop_id === selShopId);
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Menu, PDF Review & Bulk Delete</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <select id="m-shop-sel" onchange="openAdminTab('menu')" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">${allShops.map(s => `<option value="${s.id}" ${s.id === selShopId ? 'selected' : ''}>${s.name}</option>`).join('')}</select>
        <input id="m-dish-img" placeholder="Custom Image URL (optional)" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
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
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Riders (${allRiders.length})</h3>
      <div class="grid sm:grid-cols-3 gap-2">
        <input id="new-r-name" placeholder="Rider Name *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-r-phone" placeholder="Mobile No *" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="new-r-bike" placeholder="Bike No" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="addRiderAdm()" class="aff-btn px-4 py-2 rounded-xl">+ Add Rider</button>` +
      (allRiders.map(r => `<div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex justify-between items-center"><div><b>${r.full_name}</b> (${r.mobile_no}) • Share: ${r.commission_percent || 80}%</div>${!r.is_approved ? `<button onclick="db.from('riders').update({is_approved:true}).eq('id','${r.id}').then(syncAllData)" class="bg-emerald-600 px-2.5 py-1 rounded font-bold">Approve</button>` : '<span class="text-emerald-400 font-bold">Approved</span>'}</div>`).join('') || '<p class="text-slate-400">No riders.</p>');
  } else if (currentAdminTab === 'delivery_fees') {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Cities & Area-Wise Delivery Charges</h3>
      <input id="cfg-cities" value="${(appConfig.cities || []).join(', ')}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      <textarea id="cfg-areas" rows="4" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2">${(appConfig.areas || []).map(a => `${a.area} = ${a.fee}`).join('\n')}</textarea>
      <button onclick="saveAreasAndCities()" class="aff-btn px-4 py-2 rounded-xl">Save Areas & Cities</button>`;
  } else if (currentAdminTab === 'financials') {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Logo, APK & Commission</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="cfg-logo" value="${appConfig.logo_url || ''}" placeholder="Logo URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-apk" value="${appConfig.apk_url || ''}" placeholder="APK Download URL" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-comm" type="number" value="${appConfig.commission_percent || 15}" placeholder="Shop Commission %" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-call" value="${appConfig.call_phone || ''}" placeholder="Call Phone" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="saveFinancialCfg()" class="aff-btn px-4 py-2 rounded-xl">Save</button>`;
  } else {
    ws.innerHTML = `<h3 class="font-extrabold text-sm text-orange-400">Deals & Ads</h3>
      <div class="grid sm:grid-cols-2 gap-2">
        <input id="cfg-deal" value="${appConfig.deal_text || ''}" placeholder="Deal Text" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
        <input id="cfg-banner" value="${appConfig.banner_text || ''}" placeholder="Banner Text" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
      </div>
      <button onclick="saveMarketingCfg()" class="aff-btn px-4 py-2 rounded-xl">Save Deals</button>`;
  }
}

async function addRiderAdm() {
  const full_name = document.getElementById('new-r-name').value.trim();
  const mobile_no = document.getElementById('new-r-phone').value.trim();
  const bike_no = document.getElementById('new-r-bike').value.trim();
  if (!full_name || !mobile_no) return alert('Rider Name aur Mobile lazmi hain.');
  const { error } = await db.from('riders').insert([{ full_name, mobile_no, bike_no, is_approved: true }]);
  if (error) return alert('Rider error: ' + error.message);
  await syncAllData();
}

async function approveFlaggedOrder(orderId) {
  const ord = allOrders.find(o => o.id === orderId);
  await db.from('orders').update({ is_flagged: false, status: 'Preparing' }).eq('id', orderId);
  await syncAllData();
  if (ord) {
    const wa = encodeURIComponent(`🍔 *Al Fahad Food*\nOrder: ${ord.id.slice(0, 8)}\nCustomer: ${ord.customer_name} (${ord.customer_phone})\nAddress: ${ord.delivery_address}\nTotal: Rs. ${ord.total_amount}`);
    window.open(`https://wa.me/${appConfig.whatsapp_admin || '923117562049'}?text=${wa}`, '_blank');
  }
}

async function handleOrderStatusChange(orderId, newStatus) {
  if (newStatus === 'Return') { document.getElementById('ret-box-' + orderId)?.classList.remove('hidden'); return; }
  await db.from('orders').update({ status: newStatus }).eq('id', orderId);
  await syncAllData();
}

async function submitReturnWithProof(orderId) {
  const f = document.getElementById('ret-file-' + orderId);
  if (!f?.files?.length) return alert('Delivery address ki photo upload karna lazmi hai.');
  const photo = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f.files[0]); });
  let gps = 'GPS unavailable';
  if (navigator.geolocation) gps = await new Promise(res => navigator.geolocation.getCurrentPosition(p => res(`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`), () => res('GPS denied'), { timeout: 5000 }));
  await db.from('orders').update({ status: 'Return', return_photo_url: photo, return_gps: gps }).eq('id', orderId);
  await syncAllData();
}

async function payShopAdmin(shopId, shopName, gross, comm, payable) {
  if (!confirm(`${shopName} ko Rs. ${payable} pay karna hai?`)) return;
  await db.from('payouts').insert([{ entity_type: 'shop', entity_id: shopId, entity_name: shopName, gross_amount: gross, commission_amount: comm, net_paid: payable, note: 'Shop payout' }]);
  await db.from('orders').update({ shop_settled: true }).eq('shop_id', shopId).eq('shop_settled', false);
  await syncAllData();
}

async function payRiderAdmin(riderId, riderName, fees, adminComm, payable) {
  if (!confirm(`Rider ${riderName} ko Rs. ${payable} pay karna hai?`)) return;
  await db.from('payouts').insert([{ entity_type: 'rider', entity_id: riderId, entity_name: riderName, gross_amount: fees, commission_amount: adminComm, net_paid: payable, note: 'Rider payout' }]);
  await db.from('orders').update({ rider_settled: true }).eq('assigned_rider_id', riderId).eq('status', 'Delivered').eq('rider_settled', false);
  await syncAllData();
}

function printAdminSummary() {
  const area = document.getElementById('print-summary-area'); if (!area) return;
  const w = window.open('', '_blank');
  w.document.write(`<html><body style="font-family:sans-serif;padding:20px"><h2>AL FAHAD FOOD — Hisab Summary</h2>${area.innerHTML}</body></html>`);
  w.document.close(); w.print();
}

async function saveAreasAndCities() {
  const cities = document.getElementById('cfg-cities').value.split(',').map(s => s.trim()).filter(Boolean);
  const areas = document.getElementById('cfg-areas').value.split('\n').map(l => { const m = l.trim().match(/^(.+?)\s*(?:=|:|-|\s)\s*(\d+)\s*$/); return m ? { area: m[1].trim(), fee: Number(m[2]) } : null; }).filter(Boolean);
  if (await persistSettingsPatch({ cities: cities.length ? cities : ['Khangarh'], areas: areas.length ? areas : appConfig.areas })) alert('✅ Saved!');
}

async function saveFinancialCfg() {
  if (await persistSettingsPatch({ logo_url: document.getElementById('cfg-logo').value.trim() || appConfig.logo_url, apk_url: document.getElementById('cfg-apk').value.trim(), commission_percent: Number(document.getElementById('cfg-comm').value) || 15, call_phone: document.getElementById('cfg-call').value.trim() || appConfig.call_phone })) alert('✅ Saved!');
}

async function saveMarketingCfg() {
  if (await persistSettingsPatch({ deal_text: document.getElementById('cfg-deal').value.trim(), banner_text: document.getElementById('cfg-banner').value.trim() })) alert('✅ Saved!');
}

async function createShopAdm() {
  const name = document.getElementById('new-sh-name').value.trim(), owner_phone = document.getElementById('new-sh-phone').value.trim(), category = document.getElementById('new-sh-cat').value.trim() || 'restau
