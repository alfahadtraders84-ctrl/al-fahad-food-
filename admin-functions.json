const ADMIN_SESSION_KEY = 'aff_admin_session_v1';

function escAttr(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function portalLogin() {
  const u = document.getElementById('portal-user').value.trim();
  const p = document.getElementById('portal-pass').value.trim();
  if (u === 'Malik1211' && p === 'Malik@1211') {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    document.getElementById('portal-login-card').classList.add('hidden');
    document.getElementById('portal-dash').classList.remove('hidden');
    renderAdminAll();
  } else {
    alert('Invalid username or password.');
  }
}

function portalLogout() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  document.getElementById('portal-dash').classList.add('hidden');
  document.getElementById('portal-login-card').classList.remove('hidden');
  document.getElementById('portal-user').value = '';
  document.getElementById('portal-pass').value = '';
}

function switchAdminTab(tab) {
  document.querySelectorAll('.asec').forEach(el => el.classList.toggle('hidden', el.id !== 'asec-' + tab));
  document.querySelectorAll('.adm-tab').forEach(b => b.classList.toggle('adm-tab-active', b.dataset.atab === tab));
  renderAdminAll();
}

function updateOrderStatus(orderId, status) {
  state = loadState();
  const o = state.orders.find(x => x.id === orderId);
  if (!o) return;
  o.status = status;
  saveState();
  renderAdminAll();
}

function assignOrderRider(orderId, riderId) {
  state = loadState();
  const o = state.orders.find(x => x.id === orderId);
  if (!o) return;
  o.assignedRiderId = riderId || '';
  saveState();
}

function renderAdminAll() {
  state = loadState();
  if (typeof ensureRoleAuth === 'function') ensureRoleAuth();
  state.shopAccounts = Array.isArray(state.shopAccounts) ? state.shopAccounts : [];
  state.riderAccounts = Array.isArray(state.riderAccounts) ? state.riderAccounts : [];

  const rev = state.orders.reduce((s, o) => s + Number(o.total || 0), 0);
  document.getElementById('admin-stats-grid').innerHTML = [
    ['Orders', state.orders.length, 'text-orange-400'],
    ['Revenue', 'Rs. ' + rev, 'text-emerald-300'],
    ['Shops', state.shops.length, 'text-cyan-300'],
    ['Pending Apps', state.applications.filter(a => a.status === 'Pending').length, 'text-amber-300']
  ].map(x => `<div class="neon-card p-3"><div class="text-[10px] text-slate-400">${x[0]}</div><div class="text-base font-black ${x[2]}">${x[1]}</div></div>`).join('');

  const sOpts = state.shops.map(s => `<option value="${escAttr(s.id)}">${escAttr(s.name)}</option>`).join('');
  document.getElementById('nm-shop').innerHTML = sOpts;
  document.getElementById('adm-excel-shop').innerHTML = sOpts;
  document.getElementById('ns-cat').innerHTML = CATEGORIES.filter(c => c.id !== 'ALL').map(c => `<option value="${escAttr(c.id)}">${escAttr(c.label)}</option>`).join('');
  document.getElementById('set-notice').value = state.settings.notice || '';
  document.getElementById('cfg-brand').value = state.settings.brand || '';
  document.getElementById('cfg-wa').value = state.settings.wa || '';
  document.getElementById('cfg-free').value = state.settings.freeAbove ?? 1500;

  document.getElementById('adm-orders-wrap').innerHTML = state.orders.length
    ? state.orders.map(o => {
        const riderOptions = `<option value="">Unassigned</option>` + state.riders.map(r =>
          `<option value="${escAttr(r.id)}" ${o.assignedRiderId === r.id ? 'selected' : ''}>${escAttr(r.name)}</option>`
        ).join('');
        const statuses = ['Preparing', 'On the Way', 'Delivered', 'Cancelled'].map(st =>
          `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`
        ).join('');
        return `
          <div class="bg-slate-900 rounded-xl p-3 flex flex-wrap justify-between items-center gap-2">
            <div><b class="text-orange-400">#${escAttr(o.id)}</b> ${escAttr(o.name)} (${escAttr(o.phone)}) • Rs. ${Number(o.total || 0)}</div>
            <div class="flex gap-2">
              <select onchange="assignOrderRider('${escAttr(o.id)}',this.value)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-cyan-300">${riderOptions}</select>
              <select onchange="updateOrderStatus('${escAttr(o.id)}',this.value)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-white">${statuses}</select>
            </div>
          </div>`;
      }).join('')
    : '<div class="text-slate-400">Koi order nahi.</div>';

  document.getElementById('adm-shops-list').innerHTML = state.shops.map((s, i) => {
    const acc = state.shopAccounts.find(a => a.shopId === s.id) || { user: '', pass: '' };
    return `
      <div class="bg-slate-900 rounded-xl p-3 space-y-2">
        <div class="flex justify-between items-center">
          <span><b>${escAttr(s.name)}</b> (${escAttr(s.category)} • ${Number(s.comm || 10)}%)</span>
          <button type="button" onclick="deleteShopWithAuth(${i},'${escAttr(s.id)}')" class="text-rose-400 font-bold">Delete</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input id="su-${escAttr(s.id)}" value="${escAttr(acc.user)}" placeholder="Owner Username" class="inp" />
          <input id="sp-${escAttr(s.id)}" type="password" value="${escAttr(acc.pass)}" placeholder="Owner Password" class="inp" />
          <button type="button" onclick="setShopCredentials('${escAttr(s.id)}')" class="btn-em py-1.5">Save Owner Login</button>
        </div>
      </div>`;
  }).join('');

  document.getElementById('adm-riders-list').innerHTML = state.riders.map((r, i) => {
    const acc = state.riderAccounts.find(a => a.riderId === r.id) || { user: '', pass: '' };
    return `
      <div class="bg-slate-900 rounded-xl p-3 space-y-2">
        <div class="flex justify-between items-center">
          <span><b>${escAttr(r.name)}</b> • ${escAttr(r.phone)} • ${escAttr(r.bike || '')}</span>
          <button type="button" onclick="deleteRiderWithAuth(${i},'${escAttr(r.id)}')" class="text-rose-400 font-bold">Delete</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input id="ru-${escAttr(r.id)}" value="${escAttr(acc.user)}" placeholder="Rider Username" class="inp" />
          <input id="rp-${escAttr(r.id)}" type="password" value="${escAttr(acc.pass)}" placeholder="Rider Password" class="inp" />
          <button type="button" onclick="setRiderCredentials('${escAttr(r.id)}')" class="btn-em py-1.5">Save Rider Login</button>
        </div>
      </div>`;
  }).join('');

  document.getElementById('adm-deals-list').innerHTML = state.deals.map((d, i) => `
    <div class="bg-slate-900 rounded-xl p-2.5 flex justify-between">
      <span><b>${escAttr(d.title)}</b> — Rs. ${Number(d.price || 0)}</span>
      <button type="button" onclick="state.deals.splice(${i},1);saveState();renderAdminAll();" class="text-rose-400 font-bold">Delete</button>
    </div>`).join('');

  document.getElementById('adm-approvals-list').innerHTML = state.applications.length
    ? state.applications.map((a, i) => `
      <div class="bg-slate-900 rounded-xl p-2.5 flex justify-between items-center gap-2">
        <span><b>${escAttr(a.name)}</b> (${escAttr(a.role)}) [${escAttr(a.status)}]</span>
        <div class="flex gap-2">
          <button type="button" onclick="state.applications[${i}].status='Approved';saveState();renderAdminAll();" class="text-emerald-400 font-bold">Approve</button>
          <button type="button" onclick="state.applications.splice(${i},1);saveState();renderAdminAll();" class="text-rose-400 font-bold">Delete</button>
        </div>
      </div>`).join('')
    : '<div class="text-slate-400">Koi application nahi.</div>';

  document.getElementById('adm-areas-list').innerHTML = Object.entries(state.areas).map(([k, v]) => `
    <div class="bg-slate-900 rounded-xl p-2.5 flex justify-between">
      <span>${escAttr(k)} — Rs. ${Number(v || 0)}</span>
      <button type="button" onclick="removeArea('${escAttr(k)}')" class="text-rose-400 font-bold">Remove</button>
    </div>`).join('');

  document.getElementById('adm-hisab-wrap').innerHTML = state.orders.length
    ? state.orders.map(o => `<div class="bg-slate-900 rounded-xl p-2.5">#${escAttr(o.id)} • ${escAttr(o.name)} • Sub: Rs. ${Number(o.sub || 0)} • Fee: Rs. ${Number(o.fee || 0)} • <b>Total: Rs. ${Number(o.total || 0)}</b> (${escAttr(o.status)})</div>`).join('')
    : '<div class="text-slate-400">Koi hisab nahi.</div>';

  const menuRows = state.shops.flatMap(s => s.menu.map(m =>
    `<div class="bg-slate-900 rounded-xl p-2 flex justify-between text-[11px]"><span><b>${escAttr(m.name)}</b> — ${escAttr(s.name)}</span><span class="text-emerald-300">${m.variants.map(v => escAttr(v.label) + ':' + Number(v.price || 0)).join(', ')}</span></div>`
  ));
  document.getElementById('adm-menu-list').innerHTML = menuRows.join('') || '<div class="text-slate-400">Koi menu item nahi.</div>';
}

function removeArea(areaName) {
  state = loadState();
  delete state.areas[areaName];
  saveState();
  renderAdminAll();
}

function adminAddShop() {
  state = loadState();
  if (typeof ensureRoleAuth === 'function') ensureRoleAuth();
  const name = document.getElementById('ns-name').value.trim();
  const user = document.getElementById('ns-user').value.trim();
  const pass = document.getElementById('ns-pass').value.trim();
  if (!name || !user || !pass) { alert('Shop name, owner username aur password lazmi hain.'); return; }
  if (state.shopAccounts.some(a => a.user.toLowerCase() === user.toLowerCase())) { alert('Yeh owner username pehle se maujood hai.'); return; }
  const id = 's-' + Date.now();
  state.shops.push({
    id,
    name,
    category: document.getElementById('ns-cat').value,
    rating: 4.8,
    time: '30 min',
    comm: Number(document.getElementById('ns-comm').value || 10),
    menu: []
  });
  state.shopAccounts.push({ shopId: id, user, pass });
  saveState();
  ['ns-name', 'ns-user', 'ns-pass'].forEach(i => document.getElementById(i).value = '');
  renderAdminAll();
}

function adminAddRider() {
  state = loadState();
  if (typeof ensureRoleAuth === 'function') ensureRoleAuth();
  const name = document.getElementById('nr-name').value.trim();
  const phone = document.getElementById('nr-phone').value.trim();
  const user = document.getElementById('nr-user').value.trim();
  const pass = document.getElementById('nr-pass').value.trim();
  if (!name || !phone || !user || !pass) { alert('Rider name, phone, username aur password lazmi hain.'); return; }
  if (state.riderAccounts.some(a => a.user.toLowerCase() === user.toLowerCase())) { alert('Yeh rider username pehle se maujood hai.'); return; }
  const id = 'r-' + Date.now();
  state.riders.push({ id, name, phone, bike: document.getElementById('nr-bike').value.trim() });
  state.riderAccounts.push({ riderId: id, user, pass });
  saveState();
  ['nr-name', 'nr-phone', 'nr-bike', 'nr-user', 'nr-pass'].forEach(i => document.getElementById(i).value = '');
  renderAdminAll();
}

function setShopCredentials(shopId) {
  state = loadState();
  if (typeof ensureRoleAuth === 'function') ensureRoleAuth();
  const user = document.getElementById('su-' + shopId).value.trim();
  const pass = document.getElementById('sp-' + shopId).value.trim();
  if (!user || !pass) { alert('Username aur password dono likhein.'); return; }
  if (state.shopAccounts.some(a => a.shopId !== shopId && a.user.toLowerCase() === user.toLowerCase())) { alert('Yeh username kisi aur shop ke paas hai.'); return; }
  const idx = state.shopAccounts.findIndex(a => a.shopId === shopId);
  if (idx >= 0) state.shopAccounts[idx] = { shopId, user, pass };
  else state.shopAccounts.push({ shopId, user, pass });
  saveState();
  alert('Shop owner credentials save ho gaye.');
}

function setRiderCredentials(riderId) {
  state = loadState();
  if (typeof ensureRoleAuth === 'function') ensureRoleAuth();
  const user = document.getElementById('ru-' + riderId).value.trim();
  const pass = document.getElementById('rp-' + riderId).value.trim();
  if (!user || !pass) { alert('Username aur password dono likhein.'); return; }
  if (state.riderAccounts.some(a => a.riderId !== riderId && a.user.toLowerCase() === user.toLowerCase())) { alert('Yeh username kisi aur rider ke paas hai.'); return; }
  const idx = state.riderAccounts.findIndex(a => a.riderId === riderId);
  if (idx >= 0) state.riderAccounts[idx] = { riderId, user, pass };
  else state.riderAccounts.push({ riderId, user, pass });
  saveState();
  alert('Rider credentials save ho gaye.');
}

function deleteShopWithAuth(index, shopId) {
  state = loadState();
  state.shops.splice(index, 1);
  state.shopAccounts = (state.shopAccounts || []).filter(a => a.shopId !== shopId);
  saveState();
  renderAdminAll();
}

function deleteRiderWithAuth(index, riderId) {
  state = loadState();
  state.riders.splice(index, 1);
  state.riderAccounts = (state.riderAccounts || []).filter(a => a.riderId !== riderId);
  saveState();
  renderAdminAll();
}

function adminAddDeal() {
  state = loadState();
  const title = document.getElementById('nd-title').value.trim();
  const price = Number(document.getElementById('nd-price').value || 0);
  if (!title || price <= 0) return;
  state.deals.push({ id: 'd-' + Date.now(), title, desc: document.getElementById('nd-desc').value.trim(), price });
  saveState();
  ['nd-title', 'nd-desc', 'nd-price'].forEach(i => document.getElementById(i).value = '');
  renderAdminAll();
}

function saveNotice() {
  state = loadState();
  state.settings.notice = document.getElementById('set-notice').value.trim();
  saveState();
  alert('Notice save ho gaya!');
}

function adminAddArea() {
  state = loadState();
  const k = document.getElementById('na-name').value.trim();
  const v = Number(document.getElementById('na-fee').value || 0);
  if (!k) return;
  state.areas[k] = v;
  saveState();
  ['na-name', 'na-fee'].forEach(i => document.getElementById(i).value = '');
  renderAdminAll();
}

function saveSettings() {
  state = loadState();
  state.settings.brand = document.getElementById('cfg-brand').value.trim() || state.settings.brand;
  state.settings.wa = document.getElementById('cfg-wa').value.trim() || state.settings.wa;
  state.settings.freeAbove = Number(document.getElementById('cfg-free').value || 1500);
  saveState();
  alert('Settings save ho gayin!');
}

function adminAddMenuItem() {
  state = loadState();
  const s = state.shops.find(x => x.id === document.getElementById('nm-shop').value);
  const name = document.getElementById('nm-name').value.trim();
  const variants = parseVariants(document.getElementById('nm-var').value.trim(), Number(document.getElementById('nm-price').value || 0));
  if (!s || !name || !variants.length) { alert('Shop, Name aur Price/Variant likhein.'); return; }
  s.menu.push({ id: 'm-' + Date.now(), name, category: s.category, desc: document.getElementById('nm-desc').value.trim(), variants, image: makeFoodSvg(name, s.category) });
  saveState();
  ['nm-name', 'nm-var', 'nm-price', 'nm-desc'].forEach(i => document.getElementById(i).value = '');
  renderAdminAll();
  alert('Menu item add ho gaya!');
}

async function importMenuExcel() {
  if (typeof XLSX === 'undefined') { alert('Excel library load nahi hui.'); return; }
  state = loadState();
  const shop = state.shops.find(x => x.id === document.getElementById('adm-excel-shop').value);
  const f = document.getElementById('adm-excel-file').files[0];
  if (!shop || !f) { alert('Shop aur Excel file select karein.'); return; }
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  let added = 0;
  rows.forEach(r => {
    const n = {};
    Object.keys(r).forEach(k => { n[k.trim().toLowerCase()] = r[k]; });
    const name = String(n['product name'] || n['name'] || '').trim();
    const cat = String(n['category'] || n['catogery'] || shop.category).trim();
    const variants = parseVariants(
      String(n['variant'] || n['variant wise amount'] || '').trim(),
      Number(String(n['amount'] || n['price'] || 0).replace(/[^\d.]/g, '')) || 0
    );
    if (!name || !variants.length) return;
    shop.menu.push({ id: 'ex-' + Date.now() + '-' + added, name, category: cat, desc: String(n['description'] || '').trim(), variants, image: makeFoodSvg(name, cat) });
    added++;
  });
  saveState();
  document.getElementById('adm-excel-file').value = '';
  renderAdminAll();
  alert(added + ' products add ho gaye!');
}

function printHisabPdf() {
  const html = document.getElementById('adm-hisab-wrap').innerHTML;
  const win = window.open('', '_blank', 'width=850,height=650');
  if (!win) return;
  win.document.write(`<html><head><title>Hisab Statement</title><style>body{font-family:Arial;padding:20px}div{margin-bottom:8px;padding:8px;border:1px solid #ddd}</style></head><body><h2>${escAttr(state.settings.brand)} — Hisab Statement</h2>${html}<script>window.onload=()=>window.print();<\/script></body></html>`);
  win.document.close();
}

if (sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') {
  document.getElementById('portal-login-card').classList.add('hidden');
  document.getElementById('portal-dash').classList.remove('hidden');
  renderAdminAll();
}
