/**
 * Rayakan — Main Application Controller
 * Handles Studio Customizer, Live Preview, Shareable Link Encoding,
 * Photo Gallery, Interactive Gift Box, and Guestbook.
 */
(() => {
  const DEFAULT_STATE = {
    id: 'demo-' + Math.random().toString(36).slice(2, 8),
    recipientName: 'Alya Putri',
    age: '23',
    senderName: 'Sahabatmu, Raka',
    message:
      'Selamat ulang tahun yang ke-23! Semoga tahun ini penuh dengan tawa, petualangan baru, kesehatan, dan semua impian yang selama ini kamu kejar segera terwujud. Terima kasih sudah selalu jadi teman terbaik!',
    theme: 'pastel',
    music: 'happy_birthday',
    customMusicUrl: '',
    cakeWish: 'Make a wish! Semoga semua harapan baikmu tahun ini terkabul! ✨🎂',
    giftTitle: '🎁 Voucher Traktir Makan Malam!',
    giftMessage:
      'Kamu berhak menukarkan kado ini untuk makan malam spesial di restoran favoritmu kapan pun kamu mau. Tunjukkan halaman ini ke pengirim ya! 🥳',
    enableCake: true,
    enableGift: true,
    enableGallery: true,
    enableGuestbook: true,
    photos: [
      {
        url: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=75',
        caption: 'Momen seru kita bersama 🎉'
      },
      {
        url: 'https://images.unsplash.com/photo-1464349153735-7db50ed83c84?auto=format&fit=crop&w=600&q=75',
        caption: 'Selalu bahagia terus ya! ✨'
      }
    ],
    wishes: [
      { author: 'Raka', text: 'Happy birthday Alya! Panjang umur & sehat selalu! 🎂', time: 'Baru saja' },
      { author: 'Dina', text: 'Selamat ulang tahun! Ditunggu traktirannya hehe 🥳', time: '5 menit lalu' }
    ]
  };

  let state = structuredClone(DEFAULT_STATE);
  let giftTapCount = 0;
  let giftOpened = false;
  let balloonsPopped = 0;
  let isSharedLinkLocked = false;

  // ---------- UTF-8 Safe Base64 Encoding / Decoding ----------
  function encodeState(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeState(str) {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3200);
  }

  // ---------- Load Initial State ----------
  function loadInitialState() {
    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);

    if (hash.startsWith('#c=')) {
      try {
        const decoded = decodeState(hash.slice(3));
        state = { ...structuredClone(DEFAULT_STATE), ...decoded };
        // Load any extra guestbook wishes saved locally for this celebration ID
        const savedWishes = localStorage.getItem('rayakan_wishes_' + state.id);
        if (savedWishes) {
          state.wishes = JSON.parse(savedWishes);
        }
        isSharedLinkLocked = !Paywall.verifyLinkPayload(decoded);
        enterCelebrationOnlyMode();
        return;
      } catch (e) {
        console.warn('Gagal membaca data link:', e);
      }
    }

    // Check if local draft exists
    const draft = localStorage.getItem('rayakan_draft');
    if (draft) {
      try {
        state = { ...structuredClone(DEFAULT_STATE), ...JSON.parse(draft) };
      } catch (e) {}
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
    showToast(`🎈 Balon meletus! (${balloonsPopped} balon)`);
  }

  // ---------- Render Celebration View ----------
  function renderCelebration() {
    // Theme
    document.documentElement.setAttribute('data-theme', state.theme || 'pastel');

    // Hero
    const ageEl = document.getElementById('view-age');
    ageEl.textContent = state.age ? `🎉 Merayakan Usia ke-${state.age}` : '🎉 Hari Spesialmu';
    ageEl.style.display = state.age ? 'inline-block' : 'none';

    document.getElementById('view-title').textContent = `Selamat Ulang Tahun, ${state.recipientName || 'Sahabat'}!`;
    document.getElementById('view-message').textContent = state.message || '';
    document.getElementById('view-sender').textContent = state.senderName ? `— Dari ${state.senderName}` : '';

    // Music label
    const trackNames = {
      happy_birthday: 'Lagu: Happy Birthday 🎵',
      music_box: 'Lagu: Music Box ✨',
      party_upbeat: 'Lagu: Party Upbeat 🥳',
      romantic_piano: 'Lagu: Romantic Piano 💖',
      jazz_lounge: 'Lagu: Jazz Lounge 🎷',
      retro_arcade: 'Lagu: Retro 8-Bit 🕹️',
      chill_lofi: 'Lagu: Chill Lo-Fi ☕',
      celebration_fanfare: 'Lagu: Fanfare 🎺',
      custom_url: 'Lagu: Custom Audio 🔗',
      none: 'Musik: Nonaktif 🔇'
    };
    const musicLabel = document.getElementById('music-label');
    if (musicLabel) musicLabel.textContent = trackNames[state.music] || 'Putar Musik 🎵';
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

    // Guestbook Section
    const gbSec = document.getElementById('section-guestbook');
    gbSec.style.display = state.enableGuestbook ? 'block' : 'none';
    renderGuestbook();
  }

  function renderGuestbook() {
    const list = document.getElementById('view-guestbook-list');
    if (!list) return;
    list.innerHTML = '';
    if (!state.wishes || state.wishes.length === 0) {
      list.innerHTML = '<p style="text-align:center;color:var(--text-secondary);font-size:0.9rem;">Belum ada ucapan. Jadilah yang pertama menulis!</p>';
      return;
    }
    state.wishes.forEach((w) => {
      const item = document.createElement('div');
      item.className = 'wish-item';
      item.innerHTML = `
        <div class="wish-header">
          <span>${escapeHtml(w.author)}</span>
          <span style="opacity:0.7;font-weight:500;">${escapeHtml(w.time || '')}</span>
        </div>
        <div class="wish-text">${escapeHtml(w.text)}</div>
      `;
      list.appendChild(item);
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
    document.getElementById('toggle-guestbook').checked = state.enableGuestbook;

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
      ['toggle-gallery', 'enableGallery'],
      ['toggle-guestbook', 'enableGuestbook']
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
      state.photos.push({ url, caption: 'Momen Spesial ✨' });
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
          state.photos.push({ url: dataUrl, caption: 'Kenangan Manis 💖' });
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
      state = structuredClone(DEFAULT_STATE);
      saveDraft();
      syncEditorFromState();
      renderCelebration();
      BirthdayCake.renderCandles(5);
      showToast('Template dikembalikan ke pengaturan awal');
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

  function copyShareableLink() {
    if (!Paywall.isUnlocked()) {
      openPaywallModal(false);
      return;
    }

    // Prepare payload with activation token; if uploaded base64 photos make the URL huge (>18KB), warn user
    const orderId = Paywall.getOrCreateOrderId();
    const payload = {
      ...state,
      orderId,
      activationCode: Paywall.generateActivationCode(orderId)
    };
    let encoded = encodeState(payload);

    if (encoded.length > 18000) {
      // Strip inline base64 images from URL if too long, keeping external URLs
      payload.photos = payload.photos.filter((p) => !p.url.startsWith('data:'));
      encoded = encodeState(payload);
      showToast('⚠️ Foto upload terlalu besar untuk URL. Gunakan link URL foto agar ikut terkirim!');
    }

    const baseUrl = window.location.href.split('#')[0].split('?')[0];
    const shareUrl = `${baseUrl}#c=${encoded}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        showToast('✅ Link perayaan berhasil disalin! Siap dikirim ke penerima.');
      });
    } else {
      prompt('Salin link perayaan ini:', shareUrl);
    }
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
        micBtn.textContent = active ? '🛑 Matikan Mikrofon' : '🎤 Tiup Pakai Mikrofon';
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
        giftBtn.textContent = '🎊';
        giftHint.textContent = 'Kado terbuka!';
        giftReveal.classList.add('visible');
        PartyFX.launchConfetti(90);
        BirthdayAudio.playSparkle();
      }
    });

    // Guestbook submit
    document.getElementById('guestbook-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const authorEl = document.getElementById('gb-author');
      const textEl = document.getElementById('gb-text');
      const author = authorEl.value.trim();
      const text = textEl.value.trim();
      if (!author || !text) return;

      state.wishes.unshift({
        author,
        text,
        time: 'Baru saja'
      });

      localStorage.setItem('rayakan_wishes_' + state.id, JSON.stringify(state.wishes));
      saveDraft();
      renderGuestbook();
      authorEl.value = '';
      textEl.value = '';
      PartyFX.launchConfetti(45);
      BirthdayAudio.playSparkle();
      showToast('💌 Ucapanmu berhasil ditambahkan!');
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
      statusPill.textContent = unlocked ? '✅ Aktif' : '🔒 Mode Demo';
    }
  }

  function openPaywallModal(forceLock = false) {
    const overlay = document.getElementById('paywall-overlay');
    const closeBtn = document.getElementById('btn-close-paywall');
    const orderId = isSharedLinkLocked && state.orderId ? state.orderId : Paywall.getOrCreateOrderId();

    document.getElementById('paywall-price').textContent = Paywall.CONFIG.priceText;
    document.getElementById('paywall-order-id').textContent = orderId;
    document.getElementById('paywall-bank-info').textContent = Paywall.CONFIG.bankInfo;
    document.getElementById('btn-wa-pay').href = Paywall.getWhatsAppUrl(state.recipientName);

    if (forceLock) {
      document.getElementById('paywall-title').textContent = 'Website Perayaan Ini Belum Diaktifkan';
      document.getElementById('paywall-subtitle').textContent =
        'Pembuat halaman ini belum menyelesaikan pembayaran. Silakan selesaikan pembayaran & masukkan Kode Aktivasi untuk membuka perayaan.';
      closeBtn.style.display = 'none';
    } else {
      document.getElementById('paywall-title').textContent = 'Aktifkan Untuk Mulai Custom & Share';
      document.getElementById('paywall-subtitle').textContent =
        'Sekali bayar untuk membuka penuh Studio Editor, upload foto kenangan, custom kado, dan bagikan link unik ke penerima.';
      closeBtn.style.display = 'inline-block';
    }

    overlay.classList.add('open');
  }

  function bindPaywallEvents() {
    const overlay = document.getElementById('paywall-overlay');

    document.getElementById('btn-open-paywall').addEventListener('click', () => openPaywallModal(false));
    document.getElementById('btn-unlock-from-banner').addEventListener('click', () => openPaywallModal(false));
    document.getElementById('btn-close-paywall').addEventListener('click', () => overlay.classList.remove('open'));

    document.getElementById('activation-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('input-activation-code');
      const targetOrder = isSharedLinkLocked && state.orderId ? state.orderId : Paywall.getOrCreateOrderId();

      if (Paywall.verifyCode(input.value, targetOrder)) {
        isSharedLinkLocked = false;
        overlay.classList.remove('open');
        input.value = '';
        updatePaywallUI();
        PartyFX.launchConfetti(110);
        BirthdayAudio.playSparkle();
        showToast('🎉 Website berhasil diaktifkan! Selamat merayakan!');
      } else {
        showToast('❌ Kode aktivasi salah. Cek kembali atau hubungi Admin.');
      }
    });
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    loadInitialState();
    syncEditorFromState();
    renderCelebration();
    bindEditorEvents();
    bindCelebrationEvents();
    bindPaywallEvents();
    updatePaywallUI();

    if (isSharedLinkLocked) {
      openPaywallModal(true);
    }
  });
})();
