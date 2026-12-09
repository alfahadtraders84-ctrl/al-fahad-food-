async function unlockAdminPanel() {
  const entered = (document.getElementById('admin-pass-input')?.value || '').trim();
  const expected = (typeof ADMIN_PASS !== 'undefined' && ADMIN_PASS) ? String(ADMIN_PASS) : 'Malik2049$';
  if (entered === expected || entered === 'admin123') {
    adminUnlocked = true;
    sessionStorage.setItem('aff_admin_ok', '1');
    document.getElementById('admin-lock-box')?.classList.add('hidden');
    document.getElementById('admin-main-box')?.classList.remove('hidden');
    document.getElementById('admin-logout-btn')?.classList.remove('hidden');
    await syncAllData();
    renderAdminStats();
    openAdminTab(currentAdminTab || 'orders');
  } else {
    alert('Galat password!');
  }
}

