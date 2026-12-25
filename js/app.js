(() => {
  const views = [...document.querySelectorAll('.view')];
  const navButtons = [...document.querySelectorAll('.nav-btn')];
  const installButton = document.getElementById('install-app-btn');
  const installHelpDialog = document.getElementById('install-help-dialog');
  let installPrompt = null;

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

  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function showInstallHelp() {
    const title = document.getElementById('install-help-title');
    const intro = document.getElementById('install-help-intro');
    const steps = document.getElementById('install-help-steps');
    let instructions;

    if (isIos) {
      title.textContent = 'Tambahkan ke Layar Utama';
      intro.textContent = 'Di iPhone 15, pasang aplikasi dari Safari agar dapat dibuka seperti aplikasi biasa.';
      instructions = [
        'Buka halaman ini di Safari.',
        'Ketuk tombol Bagikan (ikon kotak dengan panah ke atas).',
        'Pilih Tambahkan ke Layar Utama, lalu ketuk Tambah.'
      ];
    } else if (isAndroid) {
      title.textContent = 'Pasang aplikasi di Android';
      intro.textContent = 'Jika pemasangan otomatis tidak muncul, tambahkan aplikasi dari menu Chrome.';
      instructions = [
        'Ketuk menu tiga titik di Chrome.',
        'Pilih Instal aplikasi atau Tambahkan ke layar utama.',
        'Konfirmasi pemasangan.'
      ];
    } else {
      title.textContent = 'Tambahkan aplikasi ke perangkat';
      intro.textContent = 'Gunakan menu browser untuk menambahkan aplikasi ke layar utama.';
      instructions = [
        'Buka menu browser atau menu berbagi.',
        'Pilih Instal aplikasi atau Tambahkan ke layar utama.',
        'Konfirmasi pemasangan.'
      ];
    }

    steps.replaceChildren(...instructions.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    installHelpDialog.showModal();
  }

  installButton.hidden = isStandalone();
  installButton.addEventListener('click', async () => {
    if (!installPrompt) return showInstallHelp();

    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      installPrompt = null;
      if (outcome === 'accepted') installButton.hidden = true;
    } catch (error) {
      console.error('Gagal membuka pemasangan aplikasi:', error);
      toast('Pemasangan aplikasi tidak dapat dibuka. Coba menu browser.');
    }
  });
  document.getElementById('install-help-close').addEventListener('click', () => installHelpDialog.close());

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installButton.hidden = true;
  });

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
