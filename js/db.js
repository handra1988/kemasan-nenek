(() => {
  const DB_NAME = 'kemasan-nenek-db';
  const DB_VERSION = 1;
  let dbPromise;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('products')) db.createObjectStore('products', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('sales')) db.createObjectStore('sales', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  function request(storeName, mode, operation) {
    return open().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const result = operation(store);
      result.onsuccess = () => resolve(result.result);
      result.onerror = () => reject(result.error);
    }));
  }

  async function getAll(storeName) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function put(storeName, value) {
    return request(storeName, 'readwrite', store => store.put(value));
  }
  function get(storeName, key) {
    return request(storeName, 'readonly', store => store.get(key));
  }
  function remove(storeName, key) {
    return request(storeName, 'readwrite', store => store.delete(key));
  }
  async function clearAndImport(data) {
    const authPin = await get('meta', 'authPin');
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['products', 'sales', 'meta'], 'readwrite');
      ['products', 'sales', 'meta'].forEach(name => tx.objectStore(name).clear());
      (data.products || []).forEach(value => tx.objectStore('products').put(value));
      (data.sales || []).forEach(value => tx.objectStore('sales').put(value));
      (data.meta || []).filter(value => value.key !== 'authPin').forEach(value => tx.objectStore('meta').put(value));
      if (authPin) tx.objectStore('meta').put(authPin);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  window.KNDb = { open, getAll, get, put, remove, clearAndImport };
})();
