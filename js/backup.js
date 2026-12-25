(() => {
  async function render() {
    const meta = await KNDb.get('meta', 'backup');
    const status = document.getElementById('backup-status');
    if (!meta?.lastBackupAt) {
      status.textContent = 'Belum pernah melakukan cadangan.';
    } else {
      const days = Math.floor((Date.now() - new Date(meta.lastBackupAt).getTime()) / 86400000);
      status.textContent = `Cadangan terakhir ${days > 0 ? `${days} hari` : 'hari ini'} yang lalu (${new Date(meta.lastBackupAt).toLocaleString('id-ID')}).`;
      if (days > 7) status.textContent += ' Segera buat cadangan baru.';
    }
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  document.getElementById('export-json-btn').addEventListener('click', async () => {
    const data = {
      app: 'Kemasan Nenek',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      products: await KNDb.getAll('products'),
      sales: await KNDb.getAll('sales'),
      meta: (await KNDb.getAll('meta')).filter(item => item.key !== 'authPin')
    };
    download(`kemasan-nenek-${KNApp.localDate()}.json`, JSON.stringify(data, null, 2), 'application/json');
    await KNDb.put('meta', { key: 'backup', lastBackupAt: new Date().toISOString() });
    await KNDb.put('meta', { key: 'schemaVersion', schemaVersion: 1 });
    KNApp.toast('File cadangan berhasil diekspor.');
    render();
  });

  document.getElementById('import-json-btn').addEventListener('click', () =>
    document.getElementById('import-json-input').click()
  );

  document.getElementById('import-json-input').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'Kemasan Nenek' || !Array.isArray(data.products) || !Array.isArray(data.sales)) {
        throw new Error('Format cadangan tidak dikenali.');
      }
      if (!confirm('Pulihkan cadangan ini? Semua data lama akan diganti.')) return;
      await KNDb.clearAndImport(data);
      KNApp.toast('Cadangan berhasil dipulihkan.');
      render();
    } catch (error) {
      KNApp.toast(error.message || 'Gagal membaca file cadangan.');
    } finally {
      event.target.value = '';
    }
  });

  document.getElementById('export-csv-btn').addEventListener('click', async () => {
    const sales = (await KNDb.getAll('sales')).filter(sale => sale.status === 'active');
    const rows = [['Tanggal', 'Transaksi', 'Omzet', 'HPP', 'Laba Kotor']];
    const grouped = {};
    sales.forEach(sale => {
      grouped[sale.localDate] ||= { count: 0, omzet: 0, hpp: 0 };
      grouped[sale.localDate].count += 1;
      grouped[sale.localDate].omzet += sale.total;
      grouped[sale.localDate].hpp += sale.totalCost;
    });
    Object.keys(grouped).sort().forEach(date => {
      const row = grouped[date];
      rows.push([date, row.count, row.omzet, row.hpp, row.omzet - row.hpp]);
    });
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    download(`laporan-kemasan-nenek-${KNApp.localDate()}.csv`, '\ufeff' + csv, 'text/csv;charset=utf-8');
  });

  document.getElementById('update-app-btn').addEventListener('click', async () => {
    if (!('serviceWorker' in navigator)) return KNApp.toast('Layanan pembaruan tidak tersedia.');
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return KNApp.toast('Service worker belum terpasang.');
    await registration.update();
    KNApp.toast('Pemeriksaan pembaruan selesai.');
  });

  window.KNBackup = { render };
})();
