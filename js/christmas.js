/* christmas.js — the seasonal mode: falling snow that piles up on the page,
   a one-time avalanche, a shovel to clear the snow and a bell tune.
   It only draws on top of the page: nothing of the person's layout changes.
   The tune is "Jingle Bells" (1857, public domain), played with synthesized
   bells, so there is no audio file. */

const Christmas = (() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const X = () => S().prefs.xmas;
  const BOX_COL = 4, TEXT_COL = 1; // width of one snow column, in px
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ease = p => p * p * (3 - 2 * p);

  /* December 1 to January 6 */
  function inSeason(d = new Date()) { return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); }
  /* December and the January after it are the same season */
  function season(d = new Date()) { return d.getFullYear() - (d.getMonth() === 0 ? 1 : 0); }

  /* ════════ canvas and main loop ════════ */
  let canvas, ctx, W = 0, H = 0, raf = 0, timer = 0, last = 0, active = false, avalanche = null;
  let smoothUntil = 0;
  let flakes = [], chunks = [], surfaces = [], scanAt = 0, startFill = 0.4;
  const store = new Map();    // snow per element, kept when the cards are drawn again

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = reduced.matches ? 0 : Math.round(clamp(W * H / 6500, 50, 220));
    flakes = Array.from({ length: n }, () => newFlake(true));
  }
  function newFlake(anywhere) {
    const z = Math.random();
    return { x: rand(-40, W + 40), y: anywhere ? rand(-H * 0.2, H) : rand(-60, -8), z, r: 0.9 + z * z * 2.6,
      vy: 34 + z * 62, sway: rand(0, 6.28), ss: rand(0.5, 1.3), o: 0.35 + z * 0.55 };
  }

  function loop(now) {
    // 30 frames per second; smoother only during the avalanche, while snow flies off the shovel and while a card moves
    if (avalanche || chunks.length || now < smoothUntil) raf = requestAnimationFrame(loop);
    else { raf = 0; timer = setTimeout(() => { timer = 0; raf = requestAnimationFrame(loop); }, 27); }
    const dt = Math.min(0.06, (now - last) / 1000 || 0); last = now;
    if (now > scanAt) { scan(); scanAt = now + 250; }
    measure();
    grow(dt);
    moveFlakes(dt, now / 1000);
    moveChunks(dt);
    draw();
    if (avalanche) drawAvalanche(now);
  }
  function start() { if (!active || raf || timer || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { cancelAnimationFrame(raf); clearTimeout(timer); raf = timer = 0; }

  /* ════════ surfaces: where the snow lands ════════
     base[i] = how far below the element's top the column i rests (NaN: nothing there) */
  const BOXES = '.cat-card, .link-card, #search-box, #avatar-btn';
  const TEXTS = '#greeting, #clock-time, #cat-title';

  function scan() {
    const list = [];
    const add = (n, text) => {
      if (!n.getClientRects().length) return;
      const key = n.dataset.id ? `${n.className.split(' ')[0]}:${n.dataset.id}` : (n.id || n.className);
      let s = store.get(key);
      if (!s) { s = { key, col: text ? TEXT_COL : BOX_COL, born: performance.now(), h: new Float32Array(0), sig: '' }; store.set(key, s); }
      s.el = n; s.text = text; list.push(s);
    };
    document.querySelectorAll(BOXES).forEach(n => add(n, false));
    document.querySelectorAll(TEXTS).forEach(n => add(n, true));
    let f = store.get('floor');
    if (!f) { f = { key: 'floor', floor: true, col: BOX_COL, born: performance.now(), h: new Float32Array(0), sig: '' }; store.set('floor', f); }
    list.push(f);
    surfaces = list;
  }

  function measure() {
    for (const s of surfaces) {
      const r = s.floor ? { left: 0, top: H, width: W, height: 1 } : s.el.getBoundingClientRect();
      if (Math.abs(r.top - s.y) > 0.02 || Math.abs(r.left - s.x) > 0.02) smoothUntil = last + 200; // moving: follow it closely
      s.x = r.left; s.y = r.top; s.w = r.width;
      const sig = `${Math.round(r.width)}|${Math.round(r.height)}|${s.text ? s.el.textContent + fontsTick : ''}`;
      if (sig !== s.sig) { s.sig = sig; profile(s, r); }
    }
  }
  let fontsTick = 0;
  document.fonts?.addEventListener?.('loadingdone', () => { fontsTick++; });

  function profile(s, r) {
    const n = Math.max(0, Math.ceil(r.width / s.col)), old = s.h, oldBase = s.base;
    s.base = new Float32Array(n); s.cap = new Float32Array(n); s.h = new Float32Array(n);
    let max, edge = null;
    if (s.text) ({ max, edge } = textProfile(s, r));
    else {
      const rad = s.floor ? 0 : Math.min(parseFloat(getComputedStyle(s.el).borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * s.col, e = Math.min(x, r.width - x);
        s.base[i] = e < rad ? rad - Math.sqrt(Math.max(0, rad * rad - (rad - e) ** 2)) : 0;
      }
      max = s.floor ? 34 : clamp(r.height * 0.14, 5, 13);
    }
    const seed = [...s.key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
    const young = performance.now() - s.born < 6000;
    for (let i = 0; i < n; i++) {
      const x = i * s.col, e = Math.min(x + 2, r.width - x);
      const wave = 0.74 + 0.16 * Math.sin(x / 37 + seed) + 0.1 * Math.sin(x / 15 + seed * 2);
      s.cap[i] = isNaN(s.base[i]) ? 0 : max * wave * (s.floor ? 1 : s.text ? Math.min(1, edge[i] / 4) : clamp(e / 20, 0.12, 1));
      const had = old.length > i && oldBase && !isNaN(oldBase[i]);
      s.h[i] = Math.min(s.cap[i], had ? old[i] : young ? s.cap[i] * startFill : 0);
    }
  }

  /* draws the letters off screen and finds the top of the ink in each column */
  function textProfile(s, r) {
    s.base.fill(NaN);
    const w = Math.ceil(r.width) + 4, h = Math.ceil(r.height) + 4;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    let size = 16;
    const walk = document.createTreeWalker(s.el, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let node; (node = walk.nextNode());) {
      const cs = getComputedStyle(node.parentElement), px = parseFloat(cs.fontSize);
      g.font = `${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`;
      const m = g.measureText('Hg'), fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i); range.setEnd(node, i + 1);
        const b = range.getBoundingClientRect();
        if (!b.width || !node.data[i].trim()) continue;
        const k = b.height / (fa + fd); // the layout editor may have scaled the text
        if (px * k < 24) continue; // small text stays clean, so it can be read
        size = Math.max(size, px * k);
        g.setTransform(k, 0, 0, k, b.left - r.left, b.top - r.top + fa * k);
        // fixed-width digits: the letter sits in the middle of its cell
        const tab = /\d/.test(node.data[i]) && cs.fontVariantNumeric.includes('tabular');
        const cell = b.width / k - (parseFloat(cs.letterSpacing) || 0);
        g.fillText(node.data[i], tab ? (cell - g.measureText(node.data[i]).width) / 2 : 0, 0);
      }
    }
    const d = g.getImageData(0, 0, w, h).data;
    for (let i = 0; i < s.base.length; i++) {
      for (let y = 0; y < h; y++) {
        if (d[(y * w + i) * 4 + 3] > 110) { s.base[i] = y; break; }
      }
    }
    // snow rests only on the flatter tops: steep sides and thin points stay clean
    const raw = s.base.slice(), n = raw.length, edge = new Float32Array(n);
    for (let a = 0; a < n; a++) {
      if (isNaN(raw[a])) continue;
      let b = a; while (b + 1 < n && Math.abs(raw[b + 1] - raw[b]) <= 1.5) b++;
      for (let i = a; i <= b; i++) { if (b - a < 4) s.base[i] = NaN; else edge[i] = Math.min(i - a, b - i) + 1; }
      a = b;
    }
    return { max: clamp(size * 0.06, 1.8, 4.5), edge };
  }

  /* slow growth (a full layer takes about a minute and a half) and settling */
  function grow(dt) {
    for (const s of surfaces) {
      const { h, cap, base } = s, n = h.length;
      for (let i = 0; i < n; i++) {
        if (!cap[i]) continue;
        if (h[i] < cap[i]) h[i] = Math.min(cap[i], h[i] + cap[i] * dt / 90);
        if (i && cap[i - 1] && Math.abs(base[i] - base[i - 1]) < (s.text ? 2 : 4)) {
          const f = (h[i] - h[i - 1]) * Math.min(0.25, dt * 1.2) * 0.5;
          h[i] -= f; h[i - 1] += f;
        }
      }
    }
  }

  /* which surface (if any) something falling from y0 to y1 at x touches */
  function touch(x, y0, y1) {
    for (const s of surfaces) {
      if (x < s.x || x >= s.x + s.w) continue;
      const i = Math.floor((x - s.x) / s.col);
      if (!s.cap || !s.cap[i]) continue;
      const top = s.y + s.base[i] - s.h[i];
      if (y0 <= top + 1 && y1 >= top) return { s, i };
    }
    return null;
  }
  function deposit({ s, i }, area) {
    for (let k = -2; k <= 2; k++) {
      const j = i + k;
      if (s.cap[j]) s.h[j] = Math.min(s.cap[j] * 1.25, s.h[j] + area * (3 - Math.abs(k)) / 9 / s.col);
    }
  }

  function moveFlakes(dt, t) {
    const wind = Math.sin(t / 7) * 14;
    flakes.forEach((f, k) => {
      const y0 = f.y;
      f.y += f.vy * dt; f.x += (wind * f.z + Math.sin(t * f.ss + f.sway) * 12) * dt;
      // the closest flakes (and the farthest) pass in front; the others land
      const hit = f.z > 0.25 && f.z < 0.85 ? touch(f.x, y0, f.y) : null;
      if (hit) { deposit(hit, 14); flakes[k] = newFlake(false); }
      else if (f.y > H + 8 || f.x < -70 || f.x > W + 70) flakes[k] = newFlake(false);
    });
  }
  function moveChunks(dt) {
    chunks = chunks.filter(c => {
      const y0 = c.y;
      c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.age += dt;
      if (c.age > 0.12) { const hit = touch(c.x, y0, c.y); if (hit) { deposit(hit, c.r * c.r * 1.4); return false; } }
      return c.y < H + 20;
    });
  }

  /* ════════ drawing ════════ */
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const dark = root.dataset.theme === 'dark', tone = dark ? '255,255,255' : '128,160,204';
    for (const s of surfaces) if (s.h && s.y > -60 && s.y < H + 60) drawSnow(s, dark);
    for (const f of flakes) {
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283);
      ctx.fillStyle = `rgba(${tone},${f.o})`; ctx.fill();
    }
    ctx.fillStyle = dark ? '#f3f8ff' : '#dbe8f8';
    for (const c of chunks) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.283); ctx.fill(); }
    // the search suggestions stay readable
    const sug = document.getElementById('search-results');
    if (sug && !sug.hidden) { const r = sug.getBoundingClientRect(); ctx.clearRect(r.left, r.top, r.width, r.height); }
  }
  function drawSnow(s, dark) {
    const { h, base, cap } = s, n = h.length;
    for (let a = 0; a < n; a++) {
      if (!cap[a] || h[a] < 0.35) continue;
      let b = a; while (b + 1 < n && cap[b + 1] && h[b + 1] >= 0.35 && Math.abs(base[b + 1] - base[b]) < (s.text ? 2 : 9)) b++;
      const px = i => s.x + Math.min(s.w, (i + 0.5) * s.col), top = i => s.y + base[i] - h[i];
      const pad = s.text ? 0.8 : 2;
      let hi = Infinity, lo = -Infinity;
      for (let i = a; i <= b; i++) { hi = Math.min(hi, top(i)); lo = Math.max(lo, s.y + base[i] + pad); }
      const over = s.col / 2 + 0.2, L = px(a) - over, R = px(b) + over;
      ctx.beginPath(); ctx.moveTo(L, s.y + base[a] + pad - 0.5);
      ctx.quadraticCurveTo(L, top(a), px(a), top(a));
      for (let i = a; i < b; i++) ctx.quadraticCurveTo(px(i), top(i), (px(i) + px(i + 1)) / 2, (top(i) + top(i + 1)) / 2);
      ctx.quadraticCurveTo(R, top(b), R, s.y + base[b] + pad - 0.5);
      for (let i = b; i >= a; i--) ctx.lineTo(px(i), s.y + base[i] + pad);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, hi, 0, lo + 1);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, dark ? '#c9dbf2' : '#b9cfea');
      ctx.fillStyle = g; ctx.fill();
      if (!dark) { ctx.strokeStyle = 'rgba(110,145,195,.45)'; ctx.lineWidth = 0.8; ctx.stroke(); }
      a = b;
    }
  }

  /* ════════ avalanche: covers the page, then gives way ════════ */
  let puff;
  function makePuff() {
    puff = document.createElement('canvas'); puff.width = puff.height = 128;
    const g = puff.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    // powder: soft edges, lit from above
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.92)'); gr.addColorStop(0.75, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const sh = g.createLinearGradient(0, 30, 0, 128);
    sh.addColorStop(0, 'rgba(255,255,255,1)'); sh.addColorStop(1, 'rgba(190,210,238,1)');
    g.globalCompositeOperation = 'source-in'; g.fillStyle = sh; g.fillRect(0, 0, 128, 128);
  }
  function playAvalanche() {
    if (!puff) makePuff();
    const c = el('canvas', 'xmas-avalanche'); c.setAttribute('aria-hidden', 'true');
    c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const list = Array.from({ length: Math.round(c.width / 9) }, (_, i) => ({
      x: (i * 9 * 7) % (c.width + 120) - 60, off: rand(-130, 70), r: rand(45, 125), ph: rand(0, 6.28) }));
    const bits = Array.from({ length: 110 }, () => ({ x: rand(0, c.width), lead: rand(10, 260), r: rand(1.5, 7), ph: rand(0, 6.28) }));
    avalanche = { c, g: c.getContext('2d'), t0: performance.now(), list, bits, full: false };
    Music.rumble();
  }
  const COVER = 1700, HOLD = 650, GIVE = 2300;
  function drawAvalanche(now) {
    const A = avalanche, { c, g } = A, w = c.width, h = c.height, t = now - A.t0;
    g.clearRect(0, 0, w, h);
    if (t < COVER) {
      const p = t / COVER, front = -150 + (p * p * 0.55 + p * 0.45) * (h + 380);
      g.fillStyle = '#f6faff';
      g.fillRect(0, 0, w, Math.max(0, front - 60));
      for (const q of A.list) {
        const y = front + q.off + Math.sin(t / 190 + q.ph) * 16, r = q.r * (1 + 0.1 * Math.sin(t / 130 + q.ph));
        g.drawImage(puff, q.x - r + Math.sin(t / 260 + q.ph) * 12, y - r, r * 2, r * 2);
      }
      g.fillStyle = '#fff';
      for (const b of A.bits) { g.beginPath(); g.arc(b.x + Math.sin(t / 120 + b.ph) * 22, front + b.lead * (0.6 + 0.4 * Math.sin(t / 210 + b.ph)), b.r, 0, 6.283); g.fill(); }
    } else if (t < COVER + HOLD) {
      if (!A.full) { // under the white, the page gets a full layer of snow
        A.full = true;
        for (const s of store.values()) if (s.cap) s.h.set(s.cap);
        startFill = 1;
      }
      g.fillStyle = '#f6faff'; g.fillRect(0, 0, w, h);
    } else if (t < COVER + HOLD + GIVE) {
      const p = (t - COVER - HOLD) / GIVE, top = -190 + ease(p) * (h + 380);
      const edge = x => top + Math.sin(x / 120 + 1) * 34 + Math.sin(x / 47) * 15 + Math.sin(x / 260 + p * 4) * 46;
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, edge(x));
      g.lineTo(w, h); g.closePath();
      const gr = g.createLinearGradient(0, top - 60, 0, top + 260);
      gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#e9f1fb');
      g.fillStyle = gr; g.fill();
      for (const q of A.list) { const r = q.r * 0.5; g.drawImage(puff, q.x - r, edge(q.x) - r * 0.45, r * 2, r * 2); }
    } else { c.remove(); avalanche = null; startFill = 0.4; }
  }

  /* ════════ shovel ════════ */
  const SHOVEL = `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(38 32 32)">
    <rect x="29.6" y="4" width="4.8" height="34" rx="2" fill="#b9793f"/><rect x="31.8" y="6" width="1.4" height="31" fill="#d9a066"/>
    <path d="M24 3.2h16a2.4 2.4 0 0 1 0 4.8H24a2.4 2.4 0 0 1 0-4.8z" fill="#8d5526"/>
    <path d="M18 36h28l2.4 18.5Q32 63 15.6 54.5z" fill="#d8413f"/><path d="M18 36h28l.5 4H17.5z" fill="#f0716c"/>
    <path d="M15.6 54.5Q32 63 48.4 54.5l.4 3Q32 66 15.2 57.500z" fill="#e8eef5"/>
    <path d="M25 43l-1 10M32 43v12M39 43l1 10" stroke="#b12f2f" stroke-width="1.6" stroke-linecap="round"/></g></svg>`;
  const BLADE = 24;           // half width of what the shovel clears
  let ui = null, holding = false, at = null;

  function hold(on) {
    holding = on; at = null;
    ui.zone.hidden = !on;
    ui.cursor.hidden = true;
    ui.rack.setAttribute('aria-pressed', String(on));
    labels();
  }
  function dig(e) {
    const p = { x: e.clientX, y: e.clientY }, from = at || p;
    const dx = p.x - from.x, dy = p.y - from.y, dist = Math.hypot(dx, dy), steps = Math.max(1, Math.ceil(dist / 6));
    ui.cursor.hidden = false;
    ui.cursor.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${clamp(dx * 0.9, -22, 22)}deg)`;
    at = p;
    for (let k = 1; k <= steps; k++) clear(from.x + dx * k / steps, from.y + dy * k / steps, clamp(dx * 9, -320, 320), clamp(dy * 6, -260, 60));
  }
  function clear(x, y, vx, vy) {
    for (const s of surfaces) {
      if (!s.cap || x + BLADE < s.x || x - BLADE > s.x + s.w) continue;
      const a = Math.max(0, Math.floor((x - BLADE - s.x) / s.col)), b = Math.min(s.h.length - 1, Math.floor((x + BLADE - s.x) / s.col));
      let removed = 0;
      for (let i = a; i <= b; i++) {
        if (s.h[i] < 0.3) continue;
        const bottom = s.y + s.base[i];
        if (y < bottom - s.h[i] - 12 || y > bottom + (s.floor ? 60 : 24)) continue;
        const cut = Math.min(s.h[i], 5);
        s.h[i] -= cut; removed += cut * s.col;
        if (Math.random() < 0.35 * s.col / BOX_COL && chunks.length < 260) {
          chunks.push({ x: s.x + i * s.col, y: bottom - s.h[i] - 3, r: rand(1.2, 3.6), vx: vx * rand(0.4, 1) + rand(-40, 40), vy: vy - rand(40, 150), age: 0 });
        }
      }
      if (removed > 30) Music.scrape();
    }
  }

  /* ════════ music ════════ */
  const Music = (() => {
    let ac = null, out = null, noise = null, playing = false, timer = 0, next = 0, pos = 0, lastScrape = 0;
    const BEAT = 60 / 168;
    // [midi note, beats]; 16 bars of verse, then 16 bars of chorus
    const VERSE = [[67,1],[76,1],[74,1],[72,1],[67,3],[67,.5],[67,.5],[67,1],[76,1],[74,1],[72,1],[69,4],[69,1],[77,1],[76,1],[74,1],[71,4],[79,1],[79,1],[77,1],[74,1],[76,4],
      [67,1],[76,1],[74,1],[72,1],[67,4],[67,1],[76,1],[74,1],[72,1],[69,3],[69,1],[69,1],[77,1],[76,1],[74,1],[79,1],[79,1],[79,1],[79,1],[81,1],[79,1],[77,1],[74,1],[72,2],[79,2]];
    const HALF = [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],[77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5]];
    const CHORUS = [...HALF, [76,1],[74,1],[74,1],[76,1],[74,2],[79,2], ...HALF, [79,1],[79,1],[77,1],[74,1],[72,4]];
    const BASS = [48,48,48,53,53,55,55,48, 48,48,48,53,53,55,55,48, 48,48,48,48,53,48,50,55, 48,48,48,48,53,48,55,48];
    const events = [];
    let len = 0;
    for (const [n, d] of [...VERSE, ...CHORUS]) { events.push({ at: len, n, d }); len += d; }
    BASS.forEach((n, i) => { events.push({ at: i * 4, bass: n }); events.push({ at: i * 4 + 2, bass: n + 7 }); });
    for (let b = 0; b < len; b++) events.push({ at: b, sleigh: b % 2 ? 0.55 : 1 });
    events.sort((a, b) => a.at - b.at);

    const level = () => (X().vol / 100) ** 2 * 0.9;
    function ensure() {
      if (ac) return;
      ac = new AudioContext();
      out = ac.createGain(); out.gain.value = level();
      const comp = ac.createDynamicsCompressor(); out.connect(comp).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function tone(f, t, peak, dur, type = 'sine') {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
    }
    function hiss(t, peak, dur, type, freq) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise; f.type = type; f.frequency.value = freq;
      g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur);
    }
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    function play(e, t) {
      if (e.n) { const f = hz(e.n + 12); tone(f, t, 0.24, 1.3); tone(f * 2.76, t, 0.07, 0.7); tone(f * 5.4, t, 0.03, 0.3); tone(f / 2, t, 0.06, 0.5); }
      else if (e.bass) tone(hz(e.bass), t, 0.14, 0.55, 'triangle');
      else { hiss(t, 0.09 * e.sleigh, 0.09, 'highpass', 7500); tone(5200, t, 0.012 * e.sleigh, 0.12); }
    }
    function tick() {
      while (next < ac.currentTime + 0.3) {
        const e = events[pos];
        play(e, Math.max(next, ac.currentTime));
        const step = pos + 1 < events.length ? events[pos + 1].at - e.at : len - e.at;
        next += step * BEAT; pos = (pos + 1) % events.length;
      }
    }
    return {
      get playing() { return playing; },
      async start() {
        if (playing) return;
        ensure(); playing = true; out.gain.value = level(); labels();
        await ac.resume();
        if (!playing) return;
        pos = 0; next = ac.currentTime + 0.1;
        clearInterval(timer); timer = setInterval(tick, 80); tick();
      },
      stop() {
        playing = false; clearInterval(timer); labels();
        if (ac) { const old = ac; out.gain.setTargetAtTime(0, ac.currentTime, 0.05); ac = null; setTimeout(() => old.close(), 300); }
      },
      hidden(h) { if (!ac || !playing) return; if (h) { clearInterval(timer); ac.suspend(); } else ac.resume().then(() => { clearInterval(timer); timer = setInterval(tick, 80); }); },
      volume() { if (ac) out.gain.setTargetAtTime(level(), ac.currentTime, 0.02); },
      rumble() {
        if (!ac || !playing) return;
        const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(420, t + 1.6); f.frequency.linearRampToValueAtTime(80, t + 4.4);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
        s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 4.6);
      },
      scrape() { const now = performance.now(); if (!ac || !playing || now - lastScrape < 70) return; lastScrape = now; hiss(ac.currentTime, 0.12, 0.09, 'bandpass', rand(1800, 3200)); },
    };
  })();

  /* ════════ controls (bottom left corner) ════════ */
  function build() {
    canvas = el('canvas', 'xmas-snow'); canvas.setAttribute('aria-hidden', 'true');
    ctx = canvas.getContext('2d');
    const zone = el('div', 'xmas-zone'); zone.hidden = true;
    const cursor = el('div', 'xmas-cursor', SHOVEL); cursor.hidden = true;
    const dock = el('div', 'xmas-dock');
    const rack = el('button', 'icon-btn xmas-rack', `<span class="xmas-rack__shovel">${SHOVEL}</span><span class="xmas-rack__hook"></span>`); rack.type = 'button';
    const music = el('button', 'icon-btn xmas-music'); music.type = 'button';
    const vol = el('input', 'xmas-vol'); vol.type = 'range'; vol.min = 0; vol.max = 100; vol.value = X().vol;
    dock.append(rack, music, vol);
    document.body.append(canvas, zone, cursor, dock);
    ui = { zone, cursor, dock, rack, music, vol };
    rack.addEventListener('click', () => hold(!holding));
    music.addEventListener('click', () => (Music.playing ? Music.stop() : Music.start()));
    vol.addEventListener('input', () => { X().vol = +vol.value; Music.volume(); });
    vol.addEventListener('change', () => Store.save());
    zone.addEventListener('pointermove', dig);
    zone.addEventListener('pointerdown', e => { e.preventDefault(); dig(e); });
    zone.addEventListener('pointerleave', () => { cursor.hidden = true; at = null; });
    zone.addEventListener('contextmenu', e => { e.preventDefault(); hold(false); });
  }
  function labels() {
    if (!ui) return;
    const set = (n, k) => { n.title = t(k); n.setAttribute('aria-label', t(k)); };
    set(ui.rack, holding ? 'xmasShovelBack' : 'xmasShovel');
    set(ui.music, Music.playing ? 'xmasMute' : 'xmasPlay');
    set(ui.vol, 'xmasVolume');
    ui.music.innerHTML = svg(Music.playing ? 'sound' : 'mute', 18, UI_ICONS);
    ui.music.setAttribute('aria-pressed', String(Music.playing));
  }

  /* ════════ on, off and the "new" marks ════════ */
  function apply() {
    const x = X(), on = inSeason() && x.on;
    document.getElementById('s-xmas').hidden = !inSeason();
    document.getElementById('xmas-new').hidden = x.played;
    document.getElementById('btn-settings').classList.toggle('has-news', inSeason() && S().profile.onboarded && x.seen !== season());
    if (on !== active) {
      active = on;
      if (on) { if (!ui) build(); ui.dock.hidden = canvas.hidden = false; store.clear(); scanAt = 0; resize(); start(); }
      else if (ui) {
        stop(); hold(false); Music.stop(); ui.dock.hidden = canvas.hidden = true;
        avalanche?.c.remove(); avalanche = null; startFill = 0.4; chunks = []; store.clear();
      }
    }
    if (on) { ui.vol.value = x.vol; labels(); }
  }
  function toggle(on) {
    const x = X(), first = on && !x.played;
    x.on = on; if (on) x.played = true;
    if (first) startFill = 0;
    Store.save();           // calls apply()
    if (!on) return;
    Music.start();
    if (first && !reduced.matches) playAvalanche(); else startFill = 0.4;
  }
  function markSeen() { if (inSeason() && X().seen !== season()) { X().seen = season(); Store.save(); } }

  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); Music.hidden(document.hidden); });
  reduced.addEventListener?.('change', resize);
  document.addEventListener('keydown', e => { if (holding && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hold(false); } }, true);

  return { apply, toggle, markSeen, inSeason, season, get active() { return active; } };
})();
