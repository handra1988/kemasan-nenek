(() => {
  const PIN_LENGTH = 6;
  const PIN_ITERATIONS = 150000;
  const authScreen = document.getElementById('auth-screen');
  const appShell = document.getElementById('app-shell');
  const setupCard = document.getElementById('pin-setup-card');
  const loginCard = document.getElementById('pin-login-card');
  const authMessage = document.getElementById('auth-message');
  const setupForm = document.getElementById('pin-setup-form');
  const loginForm = document.getElementById('pin-login-form');
  const changeForm = document.getElementById('pin-change-form');
  let unlockApp;

  function setAuthMessage(message) {
    authMessage.textContent = message;
  }

  function clearInputs(ids) {
    ids.forEach(id => { document.getElementById(id).value = ''; });
  }

  function isValidPin(pin) {
    return new RegExp(`^[0-9]{${PIN_LENGTH}}$`).test(pin);
  }

  function toHex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function fromHex(value) {
    if (typeof value !== 'string' || !/^(?:[0-9a-f]{2}){16}$/i.test(value)) {
      throw new Error('Data PIN tidak valid.');
    }
    return Uint8Array.from(value.match(/.{2}/g), byte => parseInt(byte, 16));
  }

  async function hashPin(pin, salt, iterations) {
    const key = await window.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(pin),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await window.crypto.subtle.deriveBits({
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256'
    }, key, 256);
    return toHex(new Uint8Array(bits));
  }

  async function savePin(pin) {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const record = {
      key: 'authPin',
      salt: toHex(salt),
      hash: await hashPin(pin, salt, PIN_ITERATIONS),
      iterations: PIN_ITERATIONS
    };
    await KNDb.put('meta', record);
  }

  async function verifyPin(pin) {
    const record = await KNDb.get('meta', 'authPin');
    if (!record) return false;
    if (!Number.isInteger(record.iterations) || record.iterations < 10000 || record.iterations > 1000000) {
      throw new Error('Pengaturan PIN tidak valid.');
    }
    return await hashPin(pin, fromHex(record.salt), record.iterations) === record.hash;
  }

  function showSetup() {
    authScreen.hidden = false;
    setupCard.hidden = false;
    loginCard.hidden = true;
    clearInputs(['pin-setup-input', 'pin-setup-confirm', 'pin-login-input']);
    setAuthMessage('');
  }

  function showLogin() {
    authScreen.hidden = false;
    setupCard.hidden = true;
    loginCard.hidden = false;
    clearInputs(['pin-setup-input', 'pin-setup-confirm', 'pin-login-input']);
    setAuthMessage('');
  }

  function setProfileMessage(message, isError = false) {
    const element = document.getElementById('profile-pin-message');
    element.textContent = message;
    element.className = isError ? 'auth-error' : 'muted';
  }

  setupForm.addEventListener('submit', async event => {
    event.preventDefault();
    const pin = document.getElementById('pin-setup-input').value;
    const confirmation = document.getElementById('pin-setup-confirm').value;
    if (!isValidPin(pin)) return setAuthMessage('PIN harus terdiri dari 6 digit angka.');
    if (pin !== confirmation) return setAuthMessage('Konfirmasi PIN tidak cocok.');
    try {
      await savePin(pin);
      clearInputs(['pin-setup-input', 'pin-setup-confirm']);
      unlockApp();
    } catch (error) {
      setAuthMessage(`PIN gagal disimpan: ${error.message}`);
    }
  });

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const input = document.getElementById('pin-login-input');
    const pin = input.value;
    if (!isValidPin(pin)) return setAuthMessage('PIN harus terdiri dari 6 digit angka.');
    try {
      if (!await verifyPin(pin)) {
        input.value = '';
        setAuthMessage('PIN salah. Silakan coba lagi.');
        return;
      }
      input.value = '';
      unlockApp();
    } catch (error) {
      setAuthMessage(`PIN gagal diverifikasi: ${error.message}`);
    }
  });

  changeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const currentPin = document.getElementById('pin-current-input').value;
    const newPin = document.getElementById('pin-new-input').value;
    const confirmation = document.getElementById('pin-new-confirm').value;
    if (![currentPin, newPin, confirmation].every(isValidPin)) {
      setProfileMessage('Semua PIN harus terdiri dari 6 digit angka.', true);
      return;
    }
    if (newPin !== confirmation) {
      setProfileMessage('Konfirmasi PIN baru tidak cocok.', true);
      return;
    }
    if (currentPin === newPin) {
      setProfileMessage('PIN baru harus berbeda dari PIN saat ini.', true);
      return;
    }
    try {
      if (!await verifyPin(currentPin)) {
        setProfileMessage('PIN saat ini salah.', true);
        return;
      }
      await savePin(newPin);
      clearInputs(['pin-current-input', 'pin-new-input', 'pin-new-confirm']);
      setProfileMessage('PIN berhasil diubah.');
    } catch (error) {
      setProfileMessage(`PIN gagal diubah: ${error.message}`, true);
    }
  });

  document.getElementById('lock-app-btn').addEventListener('click', () => {
    clearInputs(['pin-current-input', 'pin-new-input', 'pin-new-confirm']);
    appShell.hidden = true;
    showLogin();
    setAuthMessage('Aplikasi dikunci.');
  });

  window.KNAuth = {
    async initialize(onUnlock) {
      unlockApp = onUnlock;
      appShell.hidden = true;
      authScreen.hidden = false;
      if (!window.crypto?.subtle) {
        setAuthMessage('PIN membutuhkan koneksi aman (HTTPS) atau localhost.');
        return;
      }
      try {
        if (await KNDb.get('meta', 'authPin')) showLogin();
        else showSetup();
      } catch (error) {
        setAuthMessage(`Pengaturan PIN gagal dibaca: ${error.message}`);
      }
    }
  };
})();
