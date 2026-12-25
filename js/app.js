(() => {
  const views = [...document.querySelectorAll('.view')];
  const navButtons = [...document.querySelectorAll('.nav-btn')];

  function rupiah(value) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  }

  function localDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function showView(name) {
    views.forEach(view => view.classList.toggle('active', view.id === `${name}-view`));
    navButtons.forEach(button => button.classList.toggle('active', button.dataset.view === name));
    if (name === 'products') window.KNProducts.render();
    if (name === 'pos') window.KNPos.render();
    if (name === 'history') window.KNHistory.render();
    if (name === 'reports') window.KNReports.render();
    if (name === 'backup') window.KNBackup.render();
  }

  navButtons.forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
  window.KNApp = { rupiah, localDate, toast, showView };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
  }
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }

  window.KNAuth.initialize(() => {
    document.getElementById('auth-screen').hidden = true;
    document.getElementById('app-shell').hidden = false;
    showView('pos');
  });
})();
