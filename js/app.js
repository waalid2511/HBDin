/**
 * Rayakan — Main Application Controller
 * Handles Studio Customizer, Live Preview, Shareable Link Encoding,
 * Photo Gallery, Interactive Gift Box, and Guestbook.
 */
(() => {
  const DEMO_STATE = {
    id: 'demo-' + Math.random().toString(36).slice(2, 8),
    recipientName: 'Alya Putri',
    age: '23',
    senderName: 'Sahabatmu, Raka',
    message:
      'Selamat ulang tahun yang ke-23! Semoga tahun ini penuh dengan tawa, petualangan baru, kesehatan, dan semua impian yang selama ini kamu kejar segera terwujud. Terima kasih sudah selalu jadi teman terbaik!',
    theme: 'pastel',
    music: 'happy_birthday',
    customMusicUrl: '',
    cakeWish: 'Make a wish! Semoga semua harapan baikmu tahun ini terkabul.',
    giftTitle: 'Voucher Traktir Makan Malam',
    giftMessage:
      'Kamu berhak menukarkan kado ini untuk makan malam spesial di restoran favoritmu kapan pun kamu mau. Tunjukkan halaman ini ke pengirim ya.',
    enableCake: true,
    enableGift: true,
    enableGallery: true,
    photos: [
      {
        url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=75',
        caption: 'Momen seru kita bersama'
      },
      {
        url: 'https://images.unsplash.com/photo-1464349153735-7db50ed83c84?auto=format&fit=crop&w=600&q=75',
        caption: 'Selalu bahagia terus ya'
      }
    ]
  };

  const EMPTY_STATE = {
    id: 'hbd-' + Math.random().toString(36).slice(2, 8),
    recipientName: '',
    age: '',
    senderName: '',
    message: '',
    theme: 'pastel',
    music: 'happy_birthday',
    customMusicUrl: '',
    cakeWish: '',
    giftTitle: '',
    giftMessage: '',
    enableCake: true,
    enableGift: true,
    enableGallery: true,
    photos: []
  };

  let state = structuredClone(DEMO_STATE);
  let hasPaymentProof = false;
  let giftTapCount = 0;
  let giftOpened = false;
  let balloonsPopped = 0;
  let isSharedLinkLocked = false;

  // ---------- Compact Payload & Compression ----------
  function compactPayload(obj, orderId, activationCode) {
    const c = { o: orderId, k: activationCode };
    if (obj.recipientName) c.n = obj.recipientName;
    if (obj.age) c.a = obj.age;
    if (obj.senderName) c.s = obj.senderName;
    if (obj.message) c.m = obj.message;
    if (obj.theme && obj.theme !== 'pastel') c.t = obj.theme;
    if (obj.music && obj.music !== 'happy_birthday') c.u = obj.music;
    if (obj.music === 'custom_url' && obj.customMusicUrl) c.cu = obj.customMusicUrl;
    if (obj.cakeWish) c.w = obj.cakeWish;
    if (obj.giftTitle) c.gt = obj.giftTitle;
    if (obj.giftMessage) c.gm = obj.giftMessage;
    const flags = (obj.enableCake ? 1 : 0) | (obj.enableGift ? 2 : 0) | (obj.enableGallery ? 4 : 0);
    if (flags !== 7) c.f = flags;
    if (obj.photos && obj.photos.length > 0) {
      c.p = obj.photos.map((p) => (p.caption ? [p.url, p.caption] : [p.url]));
    }
    return c;
  }

  function expandPayload(raw) {
    // Support both compact (short keys) and legacy full-key payloads
    if (raw.recipientName !== undefined || raw.activationCode !== undefined) {
      return raw;
    }
    const flags = raw.f !== undefined ? raw.f : 7;
    return {
      recipientName: raw.n || '',
      age: raw.a || '',
      senderName: raw.s || '',
      message: raw.m || '',
      theme: raw.t || 'pastel',
      music: raw.u || 'happy_birthday',
      customMusicUrl: raw.cu || '',
      cakeWish: raw.w || '',
      giftTitle: raw.gt || '',
      giftMessage: raw.gm || '',
      enableCake: Boolean(flags & 1),
      enableGift: Boolean(flags & 2),
      enableGallery: Boolean(flags & 4),
      photos: Array.isArray(raw.p) ? raw.p.map((item) => ({ url: item[0], caption: item[1] || '' })) : [],
      orderId: raw.o,
      activationCode: raw.k
    };
  }

  function bytesToBase64Url(bytes) {
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function encodeState(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    return bytesToBase64Url(bytes);
  }

  function decodeState(str) {
    const bytes = base64UrlToBytes(str);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  async function encodeCompressed(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream !== 'undefined') {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return { prefix: '#z=', data: bytesToBase64Url(compressed) };
    }
    return { prefix: '#c=', data: bytesToBase64Url(bytes) };
  }

  async function decodeCompressed(hash) {
    if (hash.startsWith('#z=') && typeof DecompressionStream !== 'undefined') {
      const bytes = base64UrlToBytes(hash.slice(3));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const decompressed = new Uint8Array(await new Response(ds.readable).arrayBuffer());
      return JSON.parse(new TextDecoder().decode(decompressed));
    }
    return decodeState(hash.slice(3));
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3200);
  }

  // ---------- Load Initial State ----------
  async function loadInitialState() {
    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);

    if (hash.startsWith('#z=') || hash.startsWith('#c=')) {
      try {
        const raw = await decodeCompressed(hash);
        const decoded = expandPayload(raw);
        state = { ...structuredClone(EMPTY_STATE), ...decoded };
        isSharedLinkLocked = !Paywall.verifyLinkPayload(decoded);
        enterCelebrationOnlyMode();
        return;
      } catch (e) {
        console.warn('Gagal membaca data link:', e);
      }
    }

    if (Paywall.isUnlocked()) {
      const draft = localStorage.getItem('rayakan_draft');
      if (draft) {
        try {
          state = { ...structuredClone(EMPTY_STATE), ...JSON.parse(draft) };
        } catch (e) {
          state = structuredClone(EMPTY_STATE);
        }
      } else {
        state = structuredClone(EMPTY_STATE);
      }
    } else {
      state = structuredClone(DEMO_STATE);
    }

    if (params.get('view') === '1') {
      enterCelebrationOnlyMode();
    }
  }

  function saveDraft() {
    try {
      localStorage.setItem('rayakan_draft', JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors
    }
  }

  function enterCelebrationOnlyMode() {
    document.body.classList.add('celebration-only');
    const backBtn = document.getElementById('btn-open-studio');
    if (backBtn) backBtn.style.display = 'inline-flex';
    setTimeout(() => {
      PartyFX.launchConfetti(90);
      PartyFX.spawnBalloons(6, handleBalloonPop);
    }, 450);
  }

  function exitCelebrationOnlyMode() {
    document.body.classList.remove('celebration-only');
    const backBtn = document.getElementById('btn-open-studio');
    if (backBtn) backBtn.style.display = 'none';
  }

  function handleBalloonPop() {
    balloonsPopped++;
    showToast(`Balon meletus (${balloonsPopped} balon)`);
  }

  // ---------- Render Celebration View ----------
  function renderCelebration() {
    // Theme
    document.documentElement.setAttribute('data-theme', state.theme || 'pastel');

    // Hero
    const ageEl = document.getElementById('view-age');
    ageEl.textContent = state.age ? `Merayakan Usia ke-${state.age}` : 'Hari Spesialmu';
    ageEl.style.display = state.age ? 'inline-block' : 'none';

    document.getElementById('view-title').textContent = state.recipientName
      ? `Selamat Ulang Tahun, ${state.recipientName}!`
      : 'Selamat Ulang Tahun!';
    document.getElementById('view-message').textContent = state.message || '';
    document.getElementById('view-sender').textContent = state.senderName ? `— Dari ${state.senderName}` : '';

    // Music label
    const trackNames = {
      happy_birthday: 'Lagu: Happy Birthday',
      music_box: 'Lagu: Music Box',
      party_upbeat: 'Lagu: Party Upbeat',
      romantic_piano: 'Lagu: Romantic Piano',
      jazz_lounge: 'Lagu: Jazz Lounge',
      retro_arcade: 'Lagu: Retro 8-Bit',
      chill_lofi: 'Lagu: Chill Lo-Fi',
      celebration_fanfare: 'Lagu: Fanfare',
      custom_url: 'Lagu: Custom Audio',
      none: 'Musik: Nonaktif'
    };
    const musicLabel = document.getElementById('music-label');
    if (musicLabel) musicLabel.textContent = trackNames[state.music] || 'Putar Musik';
    BirthdayAudio.setTrack(state.music, state.customMusicUrl);

    // Cake Section
    const cakeSec = document.getElementById('section-cake');
    cakeSec.style.display = state.enableCake ? 'block' : 'none';
    document.getElementById('wish-unlocked-banner').textContent = state.cakeWish;

    // Gift Section
    const giftSec = document.getElementById('section-gift');
    giftSec.style.display = state.enableGift ? 'block' : 'none';
    document.getElementById('view-gift-title').textContent = state.giftTitle;
    document.getElementById('view-gift-message').textContent = state.giftMessage;

    // Gallery Section
    const gallerySec = document.getElementById('section-gallery');
    gallerySec.style.display = state.enableGallery && state.photos.length > 0 ? 'block' : 'none';
    const galleryGrid = document.getElementById('view-gallery-grid');
    galleryGrid.innerHTML = '';
    state.photos.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'polaroid-card';
      card.innerHTML = `
        <img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.caption || 'Kenangan')}" loading="lazy" />
        <div class="polaroid-caption">${escapeHtml(p.caption || '')}</div>
      `;
      galleryGrid.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Editor Sync ----------
  function syncEditorFromState() {
    document.getElementById('input-recipient').value = state.recipientName;
    document.getElementById('input-age').value = state.age;
    document.getElementById('input-sender').value = state.senderName;
    document.getElementById('input-message').value = state.message;
    document.getElementById('input-music').value = state.music;
    document.getElementById('input-custom-music-url').value = state.customMusicUrl || '';
    document.getElementById('custom-music-url-group').style.display =
      state.music === 'custom_url' ? 'block' : 'none';
    document.getElementById('input-cake-wish').value = state.cakeWish;
    document.getElementById('input-gift-title').value = state.giftTitle;
    document.getElementById('input-gift-message').value = state.giftMessage;

    document.getElementById('toggle-cake').checked = state.enableCake;
    document.getElementById('toggle-gift').checked = state.enableGift;
    document.getElementById('toggle-gallery').checked = state.enableGallery;

    document.querySelectorAll('.theme-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.theme === state.theme);
    });

    renderEditorPhotos();
  }

  function renderEditorPhotos() {
    const container = document.getElementById('editor-photo-list');
    container.innerHTML = '';
    state.photos.forEach((p, index) => {
      const row = document.createElement('div');
      row.className = 'editor-photo-item';
      row.innerHTML = `
        <img src="${escapeHtml(p.url)}" alt="Foto" />
        <input type="text" class="form-control" value="${escapeHtml(p.caption)}" placeholder="Keterangan foto..." data-idx="${index}" />
        <button class="btn btn-secondary btn-sm" type="button" data-del="${index}" title="Hapus">✕</button>
      `;
      row.querySelector('input').addEventListener('input', (e) => {
        state.photos[index].caption = e.target.value;
        saveDraft();
        renderCelebration();
      });
      row.querySelector('[data-del]').addEventListener('click', () => {
        state.photos.splice(index, 1);
        saveDraft();
        renderEditorPhotos();
        renderCelebration();
      });
      container.appendChild(row);
    });
  }

  function bindEditorEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });

    // Text inputs
    const bindings = [
      ['input-recipient', 'recipientName'],
      ['input-age', 'age'],
      ['input-sender', 'senderName'],
      ['input-message', 'message'],
      ['input-music', 'music'],
      ['input-custom-music-url', 'customMusicUrl'],
      ['input-cake-wish', 'cakeWish'],
      ['input-gift-title', 'giftTitle'],
      ['input-gift-message', 'giftMessage']
    ];
    bindings.forEach(([id, key]) => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => {
        state[key] = el.value;
        if (key === 'music') {
          document.getElementById('custom-music-url-group').style.display =
            el.value === 'custom_url' ? 'block' : 'none';
        }
        saveDraft();
        renderCelebration();
      });
    });

    // Checkboxes
    const toggles = [
      ['toggle-cake', 'enableCake'],
      ['toggle-gift', 'enableGift'],
      ['toggle-gallery', 'enableGallery']
    ];
    toggles.forEach(([id, key]) => {
      const el = document.getElementById(id);
      el.addEventListener('change', () => {
        state[key] = el.checked;
        saveDraft();
        renderCelebration();
      });
    });

    // Theme cards
    document.querySelectorAll('.theme-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.theme = card.dataset.theme;
        document.querySelectorAll('.theme-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        saveDraft();
        renderCelebration();
      });
    });

    // Photo URL add
    document.getElementById('btn-add-photo-url').addEventListener('click', () => {
      const urlInput = document.getElementById('input-photo-url');
      const url = urlInput.value.trim();
      if (!url) return;
      state.photos.push({ url, caption: 'Momen Spesial' });
      urlInput.value = '';
      saveDraft();
      renderEditorPhotos();
      renderCelebration();
    });

    // Photo File Upload (auto-compressed via canvas)
    const fileInput = document.getElementById('input-photo-file');
    document.getElementById('photo-upload-box').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      Array.from(e.target.files).forEach((file) => {
        compressImage(file, 520, 0.72, (dataUrl) => {
          state.photos.push({ url: dataUrl, caption: 'Kenangan Manis' });
          saveDraft();
          renderEditorPhotos();
          renderCelebration();
        });
      });
      fileInput.value = '';
    });

    // Header Actions
    document.getElementById('btn-preview-full').addEventListener('click', () => {
      if (!Paywall.isUnlocked()) {
        openPaywallModal(false);
        return;
      }
      enterCelebrationOnlyMode();
    });

    document.getElementById('btn-open-studio').addEventListener('click', () => {
      exitCelebrationOnlyMode();
    });

    document.getElementById('btn-copy-link').addEventListener('click', copyShareableLink);
    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      state = structuredClone(Paywall.isUnlocked() ? EMPTY_STATE : DEMO_STATE);
      saveDraft();
      syncEditorFromState();
      renderCelebration();
      BirthdayCake.renderCandles(5);
      showToast('Pengaturan dikembalikan ke awal');
    });
  }

  function compressImage(file, maxWidth, quality, callback) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  async function copyShareableLink() {
    if (!Paywall.isUnlocked()) {
      openPaywallModal(false);
      return;
    }

    const orderId = Paywall.getOrCreateOrderId();
    const activationCode = Paywall.generateActivationCode(orderId);
    let compact = compactPayload(state, orderId, activationCode);
    let result = await encodeCompressed(compact);

    if (result.data.length > 14000 && compact.p) {
      const externalOnly = compact.p.filter((item) => !item[0].startsWith('data:'));
      compact = { ...compact, p: externalOnly.length ? externalOnly : undefined };
      result = await encodeCompressed(compact);
      showToast('Foto upload terlalu besar untuk URL. Gunakan link URL foto agar link tetap pendek.');
    }

    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const nameSlug = (state.recipientName || 'Spesial')
      .trim()
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 28);
    const shareUrl = `${baseUrl}?untuk=${encodeURIComponent(nameSlug)}${result.prefix}${result.data}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
    } else {
      prompt('Salin link perayaan ini:', shareUrl);
    }

    // 1 Kode Aktivasi = 1 Kali Ucapan: tandai kode terpakai dan kunci kembali studio
    Paywall.consumeCurrentOrder();
    state = structuredClone(DEMO_STATE);
    syncEditorFromState();
    renderCelebration();
    updatePaywallUI();
    showToast('Link berhasil disalin. Kode sudah terpakai (1 kode untuk 1 ucapan).');
  }

  // ---------- Interactive Celebration Controls ----------
  function bindCelebrationEvents() {
    // Music toggle
    const musicBtn = document.getElementById('btn-toggle-music');
    musicBtn.addEventListener('click', () => {
      if (state.music === 'none') {
        showToast('Musik dinonaktifkan pada pengaturan tema');
        return;
      }
      if (state.music === 'custom_url' && !state.customMusicUrl) {
        showToast('Masukkan URL file audio MP3/OGG di panel Tema terlebih dahulu');
        return;
      }
      const playing = BirthdayAudio.toggle(state.music, state.customMusicUrl);
      musicBtn.classList.toggle('playing', playing);
    });

    // Launch confetti + balloons
    document.getElementById('btn-party-pop').addEventListener('click', () => {
      PartyFX.launchConfetti(100);
      PartyFX.spawnBalloons(6, handleBalloonPop);
      BirthdayAudio.playSparkle();
    });

    // Cake buttons
    BirthdayCake.renderCandles(5);
    document.getElementById('btn-blow-candles').addEventListener('click', () => {
      BirthdayCake.blowAll();
    });

    document.getElementById('btn-relight-candles').addEventListener('click', () => {
      BirthdayCake.renderCandles(5);
    });

    const micBtn = document.getElementById('btn-mic-blow');
    micBtn.addEventListener('click', () => {
      BirthdayCake.startMicDetection((active, msg) => {
        micBtn.textContent = active ? 'Matikan Mikrofon' : 'Tiup Pakai Mikrofon';
        if (msg) showToast(msg);
      });
    });

    // Gift box
    const giftBtn = document.getElementById('gift-box-btn');
    const giftHint = document.getElementById('gift-tap-hint');
    const giftReveal = document.getElementById('gift-reveal');

    giftBtn.addEventListener('click', () => {
      if (giftOpened) return;
      giftTapCount++;
      giftBtn.classList.remove('shake');
      void giftBtn.offsetWidth; // trigger reflow
      giftBtn.classList.add('shake');
      BirthdayAudio.playPop();

      const remaining = 3 - giftTapCount;
      if (remaining > 0) {
        giftHint.textContent = `Ketuk ${remaining}x lagi untuk membuka kado!`;
      } else {
        giftOpened = true;
        giftBtn.textContent = 'Kado Terbuka';
        giftHint.textContent = 'Kado terbuka!';
        giftReveal.classList.add('visible');
        PartyFX.launchConfetti(90);
        BirthdayAudio.playSparkle();
      }
    });
  }

  // ---------- Paywall & Admin Generator ----------
  function updatePaywallUI() {
    const unlocked = Paywall.isUnlocked();
    const editorPanel = document.getElementById('editor-panel');
    const lockBanner = document.getElementById('editor-lock-banner');
    const statusPill = document.getElementById('access-status-pill');
    const openPaywallBtn = document.getElementById('btn-open-paywall');

    if (editorPanel) editorPanel.classList.toggle('locked', !unlocked);
    if (lockBanner) lockBanner.style.display = unlocked ? 'none' : 'block';
    if (openPaywallBtn) openPaywallBtn.style.display = unlocked ? 'none' : 'inline-flex';
    if (statusPill) {
      statusPill.className = 'status-pill ' + (unlocked ? 'unlocked' : 'locked');
      statusPill.textContent = unlocked ? 'Aktif' : 'Mode Demo';
    }
  }

  function openPaywallModal(forceLock = false) {
    const overlay = document.getElementById('paywall-overlay');
    const closeBtn = document.getElementById('btn-close-paywall');
    const orderId = isSharedLinkLocked && state.orderId ? state.orderId : Paywall.getOrCreateOrderId();

    document.getElementById('paywall-price').textContent = Paywall.CONFIG.priceText;
    document.getElementById('paywall-order-id').textContent = orderId;
    document.getElementById('paywall-bank-info').textContent = Paywall.CONFIG.bankInfo;

    if (forceLock) {
      document.getElementById('paywall-title').textContent = 'Website Perayaan Ini Belum Diaktifkan';
      document.getElementById('paywall-subtitle').textContent =
        'Pembuat halaman ini belum menyelesaikan pembayaran. Silakan transfer ke DANA, isi nama & upload bukti pembayaran.';
      closeBtn.style.display = 'none';
    } else {
      document.getElementById('paywall-title').textContent = 'Aktifkan Untuk Mulai Custom & Share';
      document.getElementById('paywall-subtitle').textContent =
        '1 Kode Aktivasi berlaku untuk 1 kali pembuatan link ucapan. Transfer ke DANA di bawah, isi nama & upload bukti pembayaran.';
      closeBtn.style.display = 'inline-block';
    }

    overlay.classList.add('open');
  }

  function bindPaywallEvents() {
    const overlay = document.getElementById('paywall-overlay');
    const proofInput = document.getElementById('pay-proof-file');
    const proofPreview = document.getElementById('pay-proof-preview');
    const payerNameInput = document.getElementById('pay-payer-name');

    document.getElementById('btn-open-paywall').addEventListener('click', () => openPaywallModal(false));
    document.getElementById('btn-unlock-from-banner').addEventListener('click', () => openPaywallModal(false));
    document.getElementById('btn-close-paywall').addEventListener('click', () => overlay.classList.remove('open'));

    proofInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) {
        hasPaymentProof = false;
        proofPreview.style.display = 'none';
        return;
      }
      hasPaymentProof = true;
      const reader = new FileReader();
      reader.onload = (ev) => {
        proofPreview.src = ev.target.result;
        proofPreview.style.display = 'block';
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('btn-wa-pay').addEventListener('click', () => {
      const payerName = payerNameInput.value.trim();
      if (!payerName) {
        showToast('Isi Nama Pengirim / Pembayar terlebih dahulu.');
        payerNameInput.focus();
        return;
      }
      if (!hasPaymentProof) {
        showToast('Upload bukti pembayaran (screenshot DANA) terlebih dahulu.');
        proofInput.focus();
        return;
      }
      const waUrl = Paywall.getWhatsAppUrl(state.recipientName, payerName);
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      showToast('WhatsApp terbuka. Jangan lupa kirimkan gambar bukti transfernya di chat.');
    });

    document.getElementById('activation-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('input-activation-code');
      const targetOrder = isSharedLinkLocked && state.orderId ? state.orderId : Paywall.getOrCreateOrderId();

      const res = Paywall.verifyCode(input.value, targetOrder);
      if (res.ok) {
        const wasLockedLink = isSharedLinkLocked;
        isSharedLinkLocked = false;
        overlay.classList.remove('open');
        input.value = '';

        // Kosongkan isi demo agar pelanggan mulai dengan form & foto kosong
        if (!wasLockedLink) {
          state = structuredClone(EMPTY_STATE);
          saveDraft();
          syncEditorFromState();
          renderCelebration();
        }

        updatePaywallUI();
        PartyFX.launchConfetti(110);
        BirthdayAudio.playSparkle();
        showToast('Website berhasil diaktifkan. Silakan isi ucapan dan foto Anda.');
      } else if (res.reason === 'used') {
        showToast('Kode ini sudah pernah digunakan (1 kode hanya untuk 1 ucapan).');
      } else {
        showToast('Kode aktivasi salah. Cek kembali atau hubungi Admin.');
      }
    });
  }

  function bindWelcomeNotice() {
    const noticeOverlay = document.getElementById('welcome-notice-overlay');
    if (!noticeOverlay) return;

    document.getElementById('btn-notice-dismiss').addEventListener('click', () => {
      noticeOverlay.classList.remove('open');
    });

    document.getElementById('btn-notice-activate').addEventListener('click', () => {
      noticeOverlay.classList.remove('open');
      openPaywallModal(false);
    });

    const hash = window.location.hash;
    const isRecipientLink = hash.startsWith('#z=') || hash.startsWith('#c=');
    if (!isRecipientLink && !Paywall.isUnlocked()) {
      noticeOverlay.classList.add('open');
    }
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', async () => {
    await loadInitialState();
    syncEditorFromState();
    renderCelebration();
    bindEditorEvents();
    bindCelebrationEvents();
    bindPaywallEvents();
    bindWelcomeNotice();
    updatePaywallUI();

    if (isSharedLinkLocked) {
      openPaywallModal(true);
    }
  });
})();
