(() => {
  function activeSales(sales) {
    return sales.filter(sale => sale.status === 'active');
  }

  async function render() {
    const dateInput = document.getElementById('report-date');
    if (!dateInput.value) dateInput.value = KNApp.localDate();
    const period = document.getElementById('report-period').value;
    const selected = dateInput.value;
    const sales = activeSales(await KNDb.getAll('sales'));
    let filtered = [];
    if (period === 'daily') filtered = sales.filter(sale => sale.localDate === selected);
    if (period === 'monthly') filtered = sales.filter(sale => sale.localDate.startsWith(selected.slice(0, 7)));
    if (period === 'yearly') filtered = sales.filter(sale => sale.localDate.startsWith(selected.slice(0, 4)));

    const omzet = filtered.reduce((sum, sale) => sum + sale.total, 0);
    const hpp = filtered.reduce((sum, sale) => sum + sale.totalCost, 0);
    const profit = omzet - hpp;
    const productCounts = {};
    filtered.forEach(sale => sale.items.forEach(item => {
      productCounts[item.productId] ||= { name: item.name, qty: 0 };
      productCounts[item.productId].qty += item.qty;
    }));
    const best = Object.values(productCounts).sort((a, b) => b.qty - a.qty).slice(0, 5);

    let detailRows = '';
    if (period === 'daily') {
      detailRows = filtered.map(sale => `
        <tr>
          <td>${sale.createdAt.slice(11, 16)}</td>
          <td>${KNApp.rupiah(sale.total)}</td>
          <td>${KNApp.rupiah(sale.totalCost)}</td>
          <td>${KNApp.rupiah(sale.total - sale.totalCost)}</td>
          <td>
            <details class="report-sale-detail">
              <summary>Lihat</summary>
              <div class="report-sale-detail-content">
                ${sale.items.map(item => `
                  <div class="report-sale-item">
                    <div>
                      <strong>${KNProducts.escapeHtml(item.name)}</strong>
                      <div class="muted">${item.qty} × ${KNApp.rupiah(item.sellPrice)}</div>
                    </div>
                    <strong>${KNApp.rupiah(item.qty * item.sellPrice)}</strong>
                  </div>
                `).join('')}
                <div class="report-sale-total report-sale-summary"><span>HPP</span><strong>${KNApp.rupiah(sale.totalCost)}</strong></div>
                <div class="report-sale-total"><span>Laba kotor</span><strong>${KNApp.rupiah(sale.total - sale.totalCost)}</strong></div>
                <div class="report-sale-total"><span>Uang diterima</span><strong>${KNApp.rupiah(sale.paid)}</strong></div>
                <div class="report-sale-total"><span>Kembalian</span><strong>${KNApp.rupiah(sale.change)}</strong></div>
              </div>
            </details>
          </td>
        </tr>
      `).join('');
      detailRows = detailRows ? detailRows : '<tr><td colspan="5" class="muted">Tidak ada transaksi.</td></tr>';
    } else {
      const grouped = {};
      filtered.forEach(sale => {
        const key = period === 'monthly' ? sale.localDate : sale.localDate.slice(0, 7);
        grouped[key] ||= { omzet: 0, hpp: 0, transactions: 0 };
        grouped[key].omzet += sale.total;
        grouped[key].hpp += sale.totalCost;
        grouped[key].transactions += 1;
      });
      detailRows = Object.keys(grouped).sort().map(key => `
        <tr><td>${period === 'monthly' ? key.slice(-2) : key}</td><td>${grouped[key].transactions}</td><td>${KNApp.rupiah(grouped[key].omzet)}</td><td>${KNApp.rupiah(grouped[key].hpp)}</td><td>${KNApp.rupiah(grouped[key].omzet - grouped[key].hpp)}</td></tr>
      `).join('');
    }

    const dailyHeader = period === 'daily';
    document.getElementById('report-content').innerHTML = `
      <div class="report-summary">
        <div class="card"><div class="muted">Transaksi</div><strong>${filtered.length}</strong></div>
        <div class="card"><div class="muted">Omzet</div><strong>${KNApp.rupiah(omzet)}</strong></div>
        <div class="card"><div class="muted">Total HPP</div><strong>${KNApp.rupiah(hpp)}</strong></div>
        <div class="card"><div class="muted">Laba kotor</div><strong>${KNApp.rupiah(profit)}</strong></div>
      </div>
      <div class="card">
        <h3>Rincian ${period === 'daily' ? 'Harian' : period === 'monthly' ? 'per Hari' : 'per Bulan'}</h3>
        <table class="report-table">
          <thead><tr>${dailyHeader ? '<th>Waktu</th><th>Omzet</th><th>HPP</th><th>Laba</th><th>Detail</th>' : '<th>Periode</th><th>Transaksi</th><th>Omzet</th><th>HPP</th><th>Laba</th>'}</tr></thead>
          <tbody>${detailRows}</tbody>
        </table>
      </div>
      <div class="card">
        <h3>Produk terlaris</h3>
        ${best.length ? best.map((item, index) => `<div class="product-row"><span>${index + 1}. ${KNProducts.escapeHtml(item.name)}</span><strong>${item.qty}</strong></div>`).join('') : '<div class="muted">Belum ada penjualan.</div>'}
      </div>
    `;
  }

  document.getElementById('report-period').addEventListener('change', render);
  document.getElementById('report-date').addEventListener('change', render);
  window.KNReports = { render, activeSales };
})();
