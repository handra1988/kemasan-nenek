(() => {
  const dialog = document.getElementById('product-dialog');
  const form = document.getElementById('product-form');

  async function render() {
    const products = await KNDb.getAll('products');
    const list = document.getElementById('product-list');
    const sorted = products.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    if (!sorted.length) {
      list.innerHTML = '<div class="card muted">Belum ada produk.</div>';
      return;
    }
    list.innerHTML = sorted.map(product => `
      <div class="card">
        <div class="product-row">
          <div>
            <strong>${escapeHtml(product.name)}</strong>
            ${product.category ? `<div class="muted">${escapeHtml(product.category)}</div>` : ''}
            <div>${KNApp.rupiah(product.sellPrice)} / ${escapeHtml(product.unit)}</div>
            ${product.active ? '' : '<span class="status-badge cancelled">Nonaktif</span>'}
          </div>
          <div>
            <button class="secondary edit-product" data-id="${product.id}">Ubah</button>
            ${product.active
              ? `<button class="danger toggle-product" data-id="${product.id}">Nonaktifkan</button>`
              : `<button class="primary toggle-product" data-id="${product.id}">Aktifkan</button>`}
          </div>
        </div>
      </div>
    `).join('');
  }

  function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function openForm(product) {
    document.getElementById('product-dialog-title').textContent = product ? 'Ubah Produk' : 'Tambah Produk';
    document.getElementById('product-id').value = product?.id || '';
    document.getElementById('product-name').value = product?.name || '';
    document.getElementById('product-category').value = product?.category || '';
    document.getElementById('product-unit').value = product?.unit || 'pcs';
    document.getElementById('product-sell-price').value = product?.sellPrice ?? '';
    document.getElementById('product-cost-price').value = product?.costPrice ?? '';
    dialog.showModal();
  }

  document.getElementById('add-product-btn').addEventListener('click', () => openForm());
  document.getElementById('product-cancel').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', async event => {
    event.preventEvent?.();
    event.preventDefault();
    const id = document.getElementById('product-id').value;
    const existing = id ? await KNDb.get('products', id) : null;
    const product = {
      id: id || (crypto.randomUUID ? crypto.randomUUID() : `p-${Date.now()}-${Math.random()}`),
      name: document.getElementById('product-name').value.trim(),
      category: document.getElementById('product-category').value.trim(),
      unit: document.getElementById('product-unit').value.trim(),
      sellPrice: Number(document.getElementById('product-sell-price').value),
      costPrice: Number(document.getElementById('product-cost-price').value),
      active: existing ? existing.active : true
    };
    if (!product.name || !product.unit || !Number.isFinite(product.sellPrice) || product.sellPrice < 0 ||
        !Number.isFinite(product.costPrice) || product.costPrice < 0) {
      KNApp.toast('Isi nama, satuan, dan harga dengan benar.');
      return;
    }
    await KNDb.put('products', product);
    dialog.close();
    KNApp.toast('Produk tersimpan.');
    render();
  });

  document.getElementById('product-list').addEventListener('click', async event => {
    const edit = event.target.closest('.edit-product');
    const toggle = event.target.closest('.toggle-product');
    if (edit) openForm(await KNDb.get('products', edit.dataset.id));
    if (toggle) {
      const product = await KNDb.get('products', toggle.dataset.id);
      product.active = !product.active;
      await KNDb.put('products', product);
      KNApp.toast(product.active ? 'Produk diaktifkan.' : 'Produk dinonaktifkan.');
      render();
    }
  });

  window.KNProducts = { render, escapeHtml };
})();
