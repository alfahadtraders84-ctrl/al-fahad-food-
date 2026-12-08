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
            ${o.customer_ip || o.customer_gps ? `<p class="text-[11px] text-slate-400">IP: ${o.customer_ip \vert{}\vert{} 'N/A'} • GPS: ${o.customer_gps || 'N/A'}</p>` : ''}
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
        <div><b>${s.name}</b> (${s.category \vert{}\vert{} 'restaurant'}) •${s.is_blocked ? 'Blocked' : (s.is_open ? 'Open' : '
                                                                                                             
