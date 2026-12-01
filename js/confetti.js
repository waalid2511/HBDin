/**
 * Confetti & Interactive Floating Balloons Engine
 */
const PartyFX = (() => {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let particles = [];
  let animId = null;

  const COLORS = ['#ff5c8a', '#845ef7', '#ffd43b', '#00f5d4', '#ff922b', '#4dabf7'];
  const BALLOON_NOTES = ['HBD! 🎉', 'Wish ✨', 'Joy 💖', 'Party 🥳', 'Love 💫'];

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  window.addEventListener('resize', resize);
  resize();

  function launchConfetti(count = 110) {
    if (!canvas || !ctx) return;
    resize();
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 6,
        vy: Math.random() * 4 + 2.5,
        size: Math.random() * 8 + 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10,
        life: 1
      });
    }
    if (!animId) loop();
  }

  function burstAt(x, y, count = 28) {
    if (!canvas || !ctx) return;
    resize();
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: Math.random() * 7 + 4,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 14,
        life: 1
      });
    }
    if (!animId) loop();
  }

  function loop() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles = particles.filter((p) => p.y < canvas.height + 40 && p.life > 0.05);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // gravity
      p.rotation += p.rotSpeed;
      p.life -= 0.004;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    });

    if (particles.length > 0) {
      animId = requestAnimationFrame(loop);
    } else {
      animId = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function spawnBalloons(count = 7, onPopCallback) {
    const layer = document.getElementById('balloon-layer');
    if (!layer) return;

    for (let i = 0; i < count; i++) {
      const b = document.createElement('div');
      b.className = 'floating-balloon';
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      b.style.background = `radial-gradient(circle at 30% 30%, #ffffff88, ${color})`;
      b.style.left = `${8 + Math.random() * 82}%`;
      const duration = 7 + Math.random() * 5;
      b.style.animationDuration = `${duration}s`;
      b.style.animationDelay = `${Math.random() * 1.8}s`;
      b.textContent = BALLOON_NOTES[Math.floor(Math.random() * BALLOON_NOTES.length)];

      b.addEventListener('click', (e) => {
        if (typeof BirthdayAudio !== 'undefined') BirthdayAudio.playPop();
        burstAt(e.clientX, e.clientY, 24);
        b.remove();
        if (onPopCallback) onPopCallback();
      });

      layer.appendChild(b);
      setTimeout(() => b.remove(), (duration + 2) * 1000);
    }
  }

  return {
    launchConfetti,
    burstAt,
    spawnBalloons
  };
})();
