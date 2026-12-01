/**
 * Web Audio API Birthday Music & Sound Effects Synthesizer
 * Includes 8 built-in offline tracks + optional custom audio URL playback.
 */
const BirthdayAudio = (() => {
  let ctx = null;
  let isPlaying = false;
  let loopTimer = null;
  let currentTrack = 'happy_birthday';
  let customAudioEl = null;
  let customAudioUrl = '';

  function getContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    return ctx;
  }

  function playTone(freq, startTime, duration, type = 'triangle', volume = 0.14) {
    const audioCtx = getContext();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  // Note frequencies (Hz)
  const N = {
    C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, Bb5: 932.33, C6: 1046.50
  };

  const TRACKS = {
    happy_birthday: {
      wave: 'triangle',
      notes: [
        [N.C4, 0.3], [N.C4, 0.2], [N.D4, 0.5], [N.C4, 0.5], [N.F4, 0.5], [N.E4, 0.9],
        [N.C4, 0.3], [N.C4, 0.2], [N.D4, 0.5], [N.C4, 0.5], [N.G4, 0.5], [N.F4, 0.9],
        [N.C4, 0.3], [N.C4, 0.2], [N.C5, 0.5], [N.A4, 0.5], [N.F4, 0.5], [N.E4, 0.5], [N.D4, 0.8],
        [N.Bb4, 0.3], [N.Bb4, 0.2], [N.A4, 0.5], [N.F4, 0.5], [N.G4, 0.5], [N.F4, 1.0]
      ]
    },
    music_box: {
      wave: 'sine',
      notes: [
        [N.C5, 0.35], [N.E5, 0.35], [N.G5, 0.35], [N.E5, 0.35],
        [N.F5, 0.35], [N.D5, 0.35], [N.B4, 0.35], [N.G4, 0.35],
        [N.C5, 0.35], [N.G4, 0.35], [N.E4, 0.35], [N.G4, 0.35],
        [N.C5, 0.7]
      ]
    },
    party_upbeat: {
      wave: 'square',
      notes: [
        [N.C4, 0.22], [N.E4, 0.22], [N.G4, 0.22], [N.C5, 0.35],
        [N.G4, 0.22], [N.C5, 0.45],
        [N.D4, 0.22], [N.F4, 0.22], [N.A4, 0.22], [N.D5, 0.35],
        [N.G4, 0.22], [N.B4, 0.22], [N.D5, 0.22], [N.C5, 0.55]
      ]
    },
    romantic_piano: {
      wave: 'sine',
      notes: [
        [N.E4, 0.45], [N.G4, 0.45], [N.C5, 0.65], [N.B4, 0.45],
        [N.A4, 0.45], [N.E4, 0.45], [N.G4, 0.85],
        [N.F4, 0.45], [N.A4, 0.45], [N.D5, 0.65], [N.C5, 0.45],
        [N.B4, 0.45], [N.G4, 0.45], [N.C5, 0.9]
      ]
    },
    jazz_lounge: {
      wave: 'triangle',
      notes: [
        [N.C4, 0.35], [N.E4, 0.25], [N.G4, 0.35], [N.B4, 0.45],
        [N.A4, 0.35], [N.G4, 0.25], [N.E4, 0.55],
        [N.D4, 0.35], [N.F4, 0.25], [N.A4, 0.35], [N.C5, 0.45],
        [N.B4, 0.35], [N.G4, 0.25], [N.E4, 0.65]
      ]
    },
    retro_arcade: {
      wave: 'square',
      notes: [
        [N.E5, 0.16], [N.E5, 0.16], [N.E5, 0.32], [N.C5, 0.16], [N.E5, 0.32], [N.G5, 0.55],
        [N.G4, 0.45], [N.C5, 0.32], [N.G4, 0.32], [N.E4, 0.32],
        [N.A4, 0.25], [N.B4, 0.25], [N.Bb4, 0.18], [N.A4, 0.32],
        [N.G4, 0.22], [N.E5, 0.22], [N.G5, 0.22], [N.A5, 0.35], [N.F5, 0.22], [N.G5, 0.45]
      ]
    },
    chill_lofi: {
      wave: 'sine',
      notes: [
        [N.F4, 0.5], [N.A4, 0.5], [N.C5, 0.6], [N.E5, 0.7],
        [N.D5, 0.5], [N.B4, 0.5], [N.G4, 0.8],
        [N.E4, 0.5], [N.G4, 0.5], [N.B4, 0.6], [N.D5, 0.7],
        [N.C5, 1.0]
      ]
    },
    celebration_fanfare: {
      wave: 'sawtooth',
      notes: [
        [N.C4, 0.2], [N.C4, 0.2], [N.G4, 0.35], [N.C5, 0.55],
        [N.G4, 0.2], [N.C5, 0.65],
        [N.A4, 0.25], [N.B4, 0.25], [N.C5, 0.3], [N.D5, 0.3], [N.E5, 0.8]
      ]
    }
  };

  function scheduleTrack() {
    if (!isPlaying || currentTrack === 'custom_url') return;
    const track = TRACKS[currentTrack] || TRACKS.happy_birthday;
    const audioCtx = getContext();
    let offset = audioCtx.currentTime + 0.05;
    let totalDuration = 0;

    track.notes.forEach(([freq, dur]) => {
      let vol = 0.14;
      if (track.wave === 'square') vol = 0.045;
      if (track.wave === 'sawtooth') vol = 0.04;
      playTone(freq, offset, dur * 0.9, track.wave, vol);
      offset += dur;
      totalDuration += dur;
    });

    loopTimer = setTimeout(scheduleTrack, (totalDuration + 0.6) * 1000);
  }

  function start(trackName, customUrl) {
    if (trackName) currentTrack = trackName;
    if (customUrl !== undefined) customAudioUrl = customUrl;

    if (currentTrack === 'none') {
      stop();
      return;
    }

    stop();
    isPlaying = true;

    if (currentTrack === 'custom_url' && customAudioUrl) {
      customAudioEl = new Audio(customAudioUrl);
      customAudioEl.loop = true;
      customAudioEl.play().catch(() => {});
      return;
    }

    scheduleTrack();
  }

  function stop() {
    isPlaying = false;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
    if (customAudioEl) {
      customAudioEl.pause();
      customAudioEl = null;
    }
  }

  function toggle(trackName, customUrl) {
    if (isPlaying) {
      stop();
      return false;
    } else {
      start(trackName, customUrl);
      return true;
    }
  }

  function setTrack(trackName, customUrl) {
    currentTrack = trackName;
    if (customUrl !== undefined) customAudioUrl = customUrl;
    if (isPlaying) {
      if (trackName === 'none') stop();
      else start(trackName, customAudioUrl);
    }
  }

  function playPop() {
    const audioCtx = getContext();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function playSparkle() {
    const audioCtx = getContext();
    const now = audioCtx.currentTime;
    [N.C5, N.E5, N.G5, N.C6].forEach((freq, idx) => {
      playTone(freq, now + idx * 0.07, 0.25, 'sine', 0.12);
    });
  }

  function playBlow() {
    const audioCtx = getContext();
    const bufferSize = audioCtx.sampleRate * 0.35;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    const gain = audioCtx.createGain();
    gain.gain.value = 0.25;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
  }

  return {
    start,
    stop,
    toggle,
    setTrack,
    playPop,
    playSparkle,
    playBlow,
    isPlaying: () => isPlaying
  };
})();
