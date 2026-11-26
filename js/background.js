/* background.js — slow drifting particles (the accent glow is plain CSS).
   Sharp on high-DPI screens, colors follow the theme, stops when hidden
   or when the user prefers reduced motion. */

const Background = (() => {
  const canvas = document.getElementById('bg');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, dpr = 1, particles = [], running = false, enabled = true, raf = 0;
  let dot = '255,255,255';

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(40, (W * H) / 42000));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: 0.8 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12,
      o: 0.10 + Math.random() * 0.22,
    }));
    if (!running) frame(false);
  }

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    dot = cs.getPropertyValue('--particle-rgb').trim() || dot;
  }

  function frame(move = true) {
    ctx.clearRect(0, 0, W, H);
    if (!enabled) return;
    for (const p of particles) {
      if (move) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -4) p.x = W + 4; else if (p.x > W + 4) p.x = -4;
        if (p.y < -4) p.y = H + 4; else if (p.y > H + 4) p.y = -4;
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${dot},${p.o})`; ctx.fill();
    }
  }

  function loop() { frame(true); raf = requestAnimationFrame(loop); }
  function start() { if (running || reduced.matches || !enabled || document.hidden) return; running = true; loop(); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduced.addEventListener?.('change', () => { stop(); start(); frame(false); });

  return {
    init(on) { enabled = on; readColors(); resize(); start(); },
    refresh() { readColors(); frame(false); },
    setEnabled(on) { enabled = on; on ? start() : (stop(), frame(false)); },
  };
})();
