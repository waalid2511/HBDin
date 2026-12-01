/**
 * Interactive Virtual Birthday Cake
 * Supports both button-click blowing and real microphone blow detection!
 */
const BirthdayCake = (() => {
  let blownCount = 0;
  let totalCandles = 5;
  let micStream = null;
  let micActive = false;
  let onAllBlownCallback = null;

  function renderCandles(count = 5) {
    totalCandles = count;
    blownCount = 0;
    const row = document.getElementById('candles-row');
    if (!row) return;
    row.innerHTML = '';

    for (let i = 0; i < count; i++) {
      const candle = document.createElement('div');
      candle.className = 'candle';
      candle.title = 'Klik untuk meniup lilin ini';
      candle.innerHTML = '<div class="flame"></div><div class="smoke"></div>';
      candle.addEventListener('click', () => blowSingle(candle));
      row.appendChild(candle);
    }

    const banner = document.getElementById('wish-unlocked-banner');
    if (banner) banner.classList.remove('visible');
  }

  function blowSingle(candleEl) {
    if (candleEl.classList.contains('blown')) return;
    candleEl.classList.add('blown');
    if (typeof BirthdayAudio !== 'undefined') BirthdayAudio.playBlow();
    blownCount++;

    if (blownCount >= totalCandles) {
      celebrateBlown();
    }
  }

  function blowAll() {
    const candles = document.querySelectorAll('#candles-row .candle:not(.blown)');
    if (candles.length === 0) return;
    if (typeof BirthdayAudio !== 'undefined') BirthdayAudio.playBlow();

    candles.forEach((c, idx) => {
      setTimeout(() => {
        c.classList.add('blown');
        blownCount++;
        if (idx === candles.length - 1) {
          celebrateBlown();
        }
      }, idx * 90);
    });
  }

  function celebrateBlown() {
    stopMic();
    if (typeof PartyFX !== 'undefined') PartyFX.launchConfetti(130);
    if (typeof BirthdayAudio !== 'undefined') {
      setTimeout(() => BirthdayAudio.playSparkle(), 250);
    }
    const banner = document.getElementById('wish-unlocked-banner');
    if (banner) banner.classList.add('visible');
    if (onAllBlownCallback) onAllBlownCallback();
  }

  async function startMicDetection(statusCallback) {
    if (micActive) {
      stopMic();
      if (statusCallback) statusCallback(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (statusCallback) statusCallback(false, 'Browser tidak mendukung mikrofon. Gunakan tombol Tiup Lilin!');
      return;
    }

    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(micStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      micActive = true;
      if (statusCallback) statusCallback(true, 'Mikrofon aktif! Tiup ke arah mikrofon sekarang 🌬️');

      function checkVolume() {
        if (!micActive) {
          audioCtx.close();
          return;
        }
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;

        if (avg > 48) {
          blowAll();
          if (statusCallback) statusCallback(false, 'Yeay! Lilin berhasil ditiup! 🎉');
          return;
        }
        requestAnimationFrame(checkVolume);
      }
      checkVolume();
    } catch (err) {
      micActive = false;
      if (statusCallback) statusCallback(false, 'Izin mikrofon ditolak. Klik tombol Tiup Lilin saja!');
    }
  }

  function stopMic() {
    micActive = false;
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
  }

  function onAllBlown(cb) {
    onAllBlownCallback = cb;
  }

  return {
    renderCandles,
    blowAll,
    startMicDetection,
    stopMic,
    onAllBlown
  };
})();
