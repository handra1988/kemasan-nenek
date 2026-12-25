(() => {
  let cart = [];

  async function render() {
    await renderProducts();
    renderCart();
  }

  async function renderProducts() {
    const query = document.getElementById('product-search').value.trim().toLowerCase();
    const products = (await KNDb.getAll('products')).filter(product =>
      product.active && (!query || `${product.name} ${product.category || ''}`.toLowerCase().includes(query))
    ).sort((a, b) => a.name.localeCompare(b.name, 'id'));
    const list = document.getElementById('pos-product-list');
    list.innerHTML = products.length
      ? products.map(product => `
        <button class="pos-product" data-id="${product.id}">
          <strong>${KNProducts.escapeHtml(product.name)}</strong>
          <span> — ${KNApp.rupiah(product.sellPrice)} / ${KNProducts.escapeHtml(product.unit)}</span>
        </button>`).join('')
      : '<div class="muted">Produk aktif tidak ditemukan.</div>';
  }

  function renderCart() {
    const list = document.getElementById('cart-list');
    list.innerHTML = cart.length ? cart.map((item, index) => `
      <div class="cart-row">
        <div><strong>${KNProducts.escapeHtml(item.name)}</strong><div class="muted">${KNApp.rupiah(item.sellPrice)}</div></div>
        <div class="qty-control">
          <button data-index="${index}" class="minus" aria-label="Kurangi">−</button>
          <input data-index="${index}" class="cart-qty" type="number" min="1" step="1" value="${item.qty}">
          <button data-index="${index}" class="plus" aria-label="Tambah">+</button>
        </div>
      </div>
    `).join('') : '<div class="muted">Keranjang kosong.</div>';
    updateTotals();
  }

  function total() {
    return cart.reduce((sum, item) => sum + item.sellPrice * item.qty, 0);
  }

  function parseMoney(value) {
    return Number(String(value).replace(/[^0-9]/g, '')) || 0;
  }

  function updateTotals() {
    const paidInput = document.getElementById('paid-input');
    const paid = parseMoney(paidInput.value);
    paidInput.value = paidInput.value ? `Rp${paid.toLocaleString('id-ID')}` : '';
    const totalValue = total();
    document.getElementById('cart-total').textContent = KNApp.rupiah(totalValue);
    document.getElementById('change-total').textContent = KNApp.rupiah(Math.max(0, paid - totalValue));
  }

  document.getElementById('product-search').addEventListener('input', renderProducts);
  document.getElementById('pos-product-list').addEventListener('click', async event => {
    const button = event.target.closest('.pos-product');
    if (!button) return;
    const product = await KNDb.get('products', button.dataset.id);
    if (!product || !product.active) return;
    const item = cart.find(row => row.productId === product.id);
    if (item) item.qty += 1;
    else cart.push({
      productId: product.id,
      name: product.name,
      qty: 1,
      sellPrice: product.sellPrice,
      costPrice: product.costPrice
    });
    renderCart();
  });

  document.getElementById('cart-list').addEventListener('click', event => {
    const minus = event.target.closest('.minus');
    const plus = event.target.closest('.plus');
    if (minus) {
      const index = Number(minus.dataset.index);
      cart[index].qty -= 1;
      if (cart[index].qty < 1) cart.splice(index, 1);
    }
    if (plus) cart[Number(plus.dataset.index)].qty += 1;
    if (minus || plus) renderCart();
  });

  document.getElementById('cart-list').addEventListener('change', event => {
    if (!event.target.classList.contains('cart-qty')) return;
    const index = Number(event.target.dataset.index);
    const qty = Math.floor(Number(event.target.value));
    if (qty < 1) cart.splice(index, 1);
    else cart[index].qty = qty;
    renderCart();
  });

  document.getElementById('paid-input').addEventListener('input', updateTotals);

  document.getElementById('save-sale-btn').addEventListener('click', async () => {
    if (!cart.length) return KNApp.toast('Keranjang masih kosong.');
    const paid = parseMoney(document.getElementById('paid-input').value);
    const totalValue = total();
    if (paid < totalValue) return KNApp.toast('Uang diterima kurang dari total.');
    const now = new Date();
    const sale = {
      id: crypto.randomUUID ? crypto.randomUUID() : `s-${Date.now()}-${Math.random()}`,
      createdAt: now.toISOString(),
      localDate: KNApp.localDate(now),
      items: cart.map(item => ({ ...item })),
      total: totalValue,
      totalCost: cart.reduce((sum, item) => sum + item.costPrice * item.qty, 0),
      paid,
      change: paid - totalValue,
      status: 'active'
    };
    await KNDb.put('sales', sale);
    cart = [];
    document.getElementById('paid-input').value = '';
    renderCart();
    KNApp.toast('Transaksi tersimpan.');
  });

  window.KNPos = { render };
})();
