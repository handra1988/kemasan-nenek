(() => {
  async function render() {
    const dateInput = document.getElementById('history-date');
    if (!dateInput.value) dateInput.value = KNApp.localDate();
    const sales = (await KNDb.getAll('sales'))
      .filter(sale => sale.localDate === dateInput.value)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const list = document.getElementById('history-list');
    list.innerHTML = sales.length ? sales.map(sale => `
      <div class="sale-card">
        <div class="product-row">
          <div>
            <strong>${KNApp.rupiah(sale.total)}</strong>
            <div class="muted">${new Date(sale.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · ${sale.items.length} jenis barang</div>
          </div>
          <span class="status-badge ${sale.status === 'cancelled' ? 'cancelled' : ''}">${sale.status === 'cancelled' ? 'Batal' : 'Aktif'}</span>
        </div>
        <button class="secondary sale-detail" data-id="${sale.id}">Lihat Rincian</button>
      </div>
    `).join('') : '<div class="card muted">Tidak ada transaksi pada tanggal ini.</div>';
  }

  document.getElementById('history-date').addEventListener('change', render);

  document.getElementById('history-list').addEventListener('click', async event => {
    const button = event.target.closest('.sale-detail');
    if (!button) return;
    const sale = await KNDb.get('sales', button.dataset.id);
    const profit = sale.total - sale.totalCost;
    document.getElementById('sale-detail').innerHTML = `
      <h2>Rincian Transaksi</h2>
      <p class="muted">${new Date(sale.createdAt).toLocaleString('id-ID')}</p>
      ${sale.items.map(item => `
        <div class="cart-row">
          <div><strong>${KNProducts.escapeHtml(item.name)}</strong><div class="muted">${item.qty} × ${KNApp.rupiah(item.sellPrice)}</div></div>
          <strong>${KNApp.rupiah(item.qty * item.sellPrice)}</strong>
        </div>`).join('')}
      <div class="total-row"><span>Total</span><strong>${KNApp.rupiah(sale.total)}</strong></div>
      <div class="total-row"><span>HPP</span><strong>${KNApp.rupiah(sale.totalCost)}</strong></div>
      <div class="total-row"><span>Laba</span><strong>${KNApp.rupiah(profit)}</strong></div>
      <div class="total-row"><span>Uang diterima</span><strong>${KNApp.rupiah(sale.paid)}</strong></div>
      <div class="total-row"><span>Kembalian</span><strong>${KNApp.rupiah(sale.change)}</strong></div>
      ${sale.status === 'active' && sale.localDate === KNApp.localDate()
        ? '<button id="cancel-sale-btn" class="danger full">Batalkan Transaksi</button>'
        : ''}
    `;
    const dialog = document.getElementById('sale-detail-dialog');
    dialog.showModal();
    const cancelButton = document.getElementById('cancel-sale-btn');
    if (cancelButton) cancelButton.addEventListener('click', async () => {
      if (!confirm('Batalkan transaksi ini?')) return;
      sale.status = 'cancelled';
      await KNDb.put('sales', sale);
      dialog.close();
      KNApp.toast('Transaksi dibatalkan.');
      render();
    });
  });

  document.getElementById('sale-detail-close').addEventListener('click', () =>
    document.getElementById('sale-detail-dialog').close()
  );

  window.KNHistory = { render };
})();
