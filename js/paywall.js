/**
 * HBDin — Payment Gate & Activation Code System (Client-side)
 * Pelanggan dapat melihat demo, namun harus membayar & memasukkan kode aktivasi
 * sebelum dapat mengedit, menyalin link unik, atau membuka website perayaan.
 */
const Paywall = (() => {
  const CONFIG = {
    priceText: 'Rp 29.000',
    whatsappNumber: '6287796988772',
    bankInfo: 'Transfer DANA: 087796988772',
    secretSalt: 'RAYAKAN-2026-KEY'
  };

  const STORAGE_KEY_ORDER = 'rayakan_order_id';
  const STORAGE_KEY_UNLOCKED = 'rayakan_unlocked_code';

  // Generate deterministic activation code from an Order ID
  function generateActivationCode(orderId) {
    const clean = String(orderId || '').trim().toUpperCase();
    let hash = 0;
    const input = clean + '|' + CONFIG.secretSalt;
    for (let i = 0; i < input.length; i++) {
      hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
    }
    const suffix = (hash % 899999 + 100000).toString(36).toUpperCase();
    return `AKT-${suffix}`;
  }

  function getOrCreateOrderId() {
    let orderId = localStorage.getItem(STORAGE_KEY_ORDER);
    if (!orderId) {
      const rand = Math.floor(1000 + Math.random() * 9000);
      orderId = `RYK-${rand}`;
      localStorage.setItem(STORAGE_KEY_ORDER, orderId);
    }
    return orderId;
  }

  function isUnlocked() {
    const orderId = getOrCreateOrderId();
    const savedCode = localStorage.getItem(STORAGE_KEY_UNLOCKED);
    return savedCode && savedCode === generateActivationCode(orderId);
  }

  function verifyCode(inputCode, targetOrderId) {
    const orderId = targetOrderId || getOrCreateOrderId();
    const expected = generateActivationCode(orderId);
    if (String(inputCode || '').trim().toUpperCase() === expected) {
      localStorage.setItem(STORAGE_KEY_UNLOCKED, expected);
      return true;
    }
    return false;
  }

  function verifyLinkPayload(payload) {
    if (!payload || !payload.orderId || !payload.activationCode) return false;
    return payload.activationCode === generateActivationCode(payload.orderId);
  }

  function getWhatsAppUrl(recipientName, payerName) {
    const orderId = getOrCreateOrderId();
    const msg =
      `Halo Admin HBDin! Saya ingin konfirmasi pembayaran aktivasi website.\n` +
      `Nama Pembayar: *${payerName || '-'}*\n` +
      `Kode Order: *${orderId}*\n` +
      `Untuk: *${recipientName || '-'}*\n` +
      `Nominal: *${CONFIG.priceText}*\n` +
      `Metode: *DANA (087796988772)*\n\n` +
      `Berikut saya lampirkan bukti transfernya. Mohon kode aktivasinya ya kak.`;
    return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  }

  return {
    CONFIG,
    getOrCreateOrderId,
    isUnlocked,
    verifyCode,
    verifyLinkPayload,
    generateActivationCode,
    getWhatsAppUrl
  };
})();
