/* ui.js — reusable interface pieces: translations in the DOM, dialogs,
   context menu, toasts, segmented controls, favicons and drag-to-reorder. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

/* Fill data-i18n / data-i18n-ph / data-i18n-title and data-icon placeholders. */
function applyI18n(root = document) {
  $$('[data-i18n]', root).forEach(n => { n.textContent = t(n.dataset.i18n); });
  $$('[data-i18n-ph]', root).forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
  $$('[data-i18n-title]', root).forEach(n => { n.title = t(n.dataset.i18nTitle); n.setAttribute('aria-label', n.title); });
  $$('[data-icon]', root).forEach(n => { if (!n.firstChild) n.innerHTML = svg(n.dataset.icon, 16, UI_ICONS); });
}

/* ── DIALOGS (native <dialog>: focus trap + Esc for free) ── */
function openDialog(dlg) {
  dlg.showModal();
  const first = dlg.querySelector('input:not([type=checkbox]):not([hidden]), select');
  if (first) setTimeout(() => { first.focus(); first.select && first.select(); }, 30);
}
function closeDialog(dlg) { if (dlg.open) dlg.close(); }
document.addEventListener('click', e => {
  const c = e.target.closest('[data-close]'); if (c) closeDialog(c.closest('dialog'));
});
/* click on the backdrop closes */
document.addEventListener('mousedown', e => {
  if (e.target.tagName === 'DIALOG' && !e.target.classList.contains('dialog--onboarding')) {
    const r = e.target.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) closeDialog(e.target);
  }
});

function confirmDialog(text, yesLabel) {
  const dlg = $('#dlg-confirm');
  $('#confirm-text').textContent = text;
  $('#confirm-yes').textContent = yesLabel || t('remove');
  dlg.returnValue = '';
  dlg.showModal();
  return new Promise(res => dlg.addEventListener('close', () => res(dlg.returnValue === 'yes'), { once: true }));
}

/* ── CONTEXT MENU ── */
let _menu = null;
function showMenu(items, x, y) {
  closeMenu();
  const m = el('div', 'menu'); m.setAttribute('role', 'menu');
  items.forEach(it => {
    if (it === 'sep') { m.appendChild(el('div', 'menu__sep')); return; }
    const b = el('button', 'menu__item' + (it.danger ? ' is-danger' : ''), svg(it.icon, 15, UI_ICONS) + `<span>${escapeHtml(it.label)}</span>`);
    b.setAttribute('role', 'menuitem');
    b.addEventListener('click', () => { closeMenu(); it.action(); });
    m.appendChild(b);
  });
  document.body.appendChild(m);
  const { offsetWidth: w, offsetHeight: h } = m;
  m.style.left = Math.min(x, innerWidth - w - 8) + 'px';
  m.style.top = Math.min(y, innerHeight - h - 8) + 'px';
  _menu = m;
  m.querySelector('button')?.focus({ preventScroll: true });
}
function closeMenu() { if (_menu) { _menu.remove(); _menu = null; } }
document.addEventListener('mousedown', e => { if (_menu && !_menu.contains(e.target)) closeMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
window.addEventListener('blur', closeMenu);
window.addEventListener('resize', closeMenu);

/* ── TOASTS ── */
function toast(text, action) {
  const box = $('#toasts');
  const n = el('div', 'toast');
  n.appendChild(el('span', null, escapeHtml(text)));
  if (action) {
    const b = el('button', 'toast__action', escapeHtml(action.label));
    b.addEventListener('click', () => { action.run(); dismiss(); });
    n.appendChild(b);
  }
  box.appendChild(n);
  const timer = setTimeout(dismiss, action ? 6000 : Math.max(2600, String(text).length * 65)); // long messages stay longer
  function dismiss() { clearTimeout(timer); n.classList.add('is-out'); setTimeout(() => n.remove(), 200); }
}

/* ── SEGMENTED CONTROL ── */
function segmented(container, options, value, onChange) {
  container.innerHTML = '';
  options.forEach(o => {
    const b = el('button', 'segmented__opt', escapeHtml(o.label));
    b.type = 'button';
    b.setAttribute('aria-pressed', String(o.value === value));
    b.addEventListener('click', () => {
      $$('.segmented__opt', container).forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      onChange(o.value);
    });
    container.appendChild(b);
  });
}

/* ── FAVICONS ──
   Google's service returns a 16px generic globe when it has no icon, even when
   asked for 64px — so a tiny result also counts as "no icon". Fallback: a
   monogram tinted with a hue derived from the domain. */
function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } }
function hueOf(str) { let h = 0; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 360; }
function faviconEl(link) {
  const host = hostOf(link.url);
  const wrap = el('span', 'favicon');
  const mono = () => {
    wrap.classList.add('favicon--mono');
    wrap.style.setProperty('--h', hueOf(host));
    wrap.textContent = (link.name || host || '?').trim().charAt(0).toUpperCase();
  };
  if (!host) { mono(); return wrap; }
  // Google answers a 16px generic globe (not an error) when it has no icon, so only icons
  // larger than 16px count. Subdomains (clube.onebitcode.com) often have no icon of their
  // own, so the main domain is tried next. In the browser-extension version this can use
  // the browser's own favicon cache instead (MV3 "favicon" permission).
  const parts = host.split('.');
  const keep = parts.length > 2 && parts[parts.length - 1].length === 2 && parts[parts.length - 2].length <= 3 ? 3 : 2; // x.com.br
  const root = parts.slice(-keep).join('.');
  const icon = h => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=64`;
  const srcs = root !== host ? [icon(host), icon(root)] : [icon(host)];
  const img = new Image(); let i = 0;
  img.alt = ''; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
  img.onload = () => img.naturalWidth > 16 ? wrap.classList.add('is-loaded') : next();
  img.onerror = next;
  function next() { i++; if (i < srcs.length) img.src = srcs[i]; else { img.remove(); mono(); } }
  img.src = srcs[0];
  wrap.appendChild(img);
  return wrap;
}

/* ── DRAG TO REORDER (native drag & drop + FLIP animation, no library) ── */
function makeSortable(container, itemSel, onReorder) {
  let dragging = null;
  container.addEventListener('dragstart', e => {
    const item = e.target.closest(itemSel); if (!item) return;
    dragging = item;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', item.dataset.id);
    requestAnimationFrame(() => item.classList.add('is-dragging'));
  });
  container.addEventListener('dragover', e => {
    if (!dragging) return;
    e.preventDefault();
    const over = e.target.closest(itemSel);
    if (!over || over === dragging) return;
    if (over.getAnimations().length) return; // let the previous move settle (avoids flicker)
    const items = $$(itemSel, container);
    const movingForward = items.indexOf(dragging) < items.indexOf(over);
    flip(container, itemSel, () => container.insertBefore(dragging, movingForward ? over.nextElementSibling : over));
  });
  container.addEventListener('drop', e => e.preventDefault());
  container.addEventListener('dragend', () => {
    if (!dragging) return;
    dragging.classList.remove('is-dragging');
    dragging = null;
    onReorder($$(itemSel, container).map(n => n.dataset.id));
  });
}
function flip(container, itemSel, mutate) {
  const items = $$(itemSel, container);
  const first = new Map(items.map(n => [n, n.getBoundingClientRect()]));
  mutate();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  items.forEach(n => {
    const a = first.get(n), b = n.getBoundingClientRect();
    const dx = a.left - b.left, dy = a.top - b.top;
    if (!dx && !dy) return;
    n.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.7,.3,1)' });
  });
}

/* ── MOTION ──
   flipRender rebuilds a list and animates the difference: items that stay slide to their
   new place, new items pop in, and a list shown for the first time cascades in. */
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function flipRender(container, sel, build) {
  const fresh = container.offsetParent === null || !container.querySelector(sel);
  const before = fresh ? new Map() : new Map($$(sel, container).map(n => [n.dataset.id, n.getBoundingClientRect()]));
  const extras = fresh ? new Map() : new Map([...container.children].filter(n => !n.matches(sel)).map(n => [n.className, n.getBoundingClientRect()]));
  build();
  if (reducedMotion()) return;
  [...container.children].forEach((n, i) => {
    if (fresh) {
      n.animate([{ opacity: 0, transform: 'translateY(14px) scale(.97)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, delay: 60 + i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      return;
    }
    const b = n.getBoundingClientRect();
    const a = n.matches(sel) ? before.get(n.dataset.id) : extras.get(n.className);
    if (a) {
      const dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) n.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } else if (n.matches(sel)) { // a brand-new item
      n.animate([
        { opacity: 0, transform: 'scale(.6) rotate(-4deg)', filter: 'blur(6px)' },
        { opacity: 1, transform: 'scale(1.03) rotate(.5deg)', filter: 'blur(0)', offset: .7 },
        { opacity: 1, transform: 'none' },
      ], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      n.classList.add('is-born'); setTimeout(() => n.classList.remove('is-born'), 1400);
    }
  });
}
function animateOut(node) {
  node.style.pointerEvents = 'none';
  if (reducedMotion()) return Promise.resolve();
  return node.animate([
    { opacity: 1, transform: 'none', filter: 'blur(0)' },
    { opacity: 0, transform: 'scale(.82) rotate(2deg)', filter: 'blur(6px)' },
  ], { duration: 240, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished;
}
/* Light that follows the pointer + a gentle 3D tilt (maxTilt in degrees, 0 = none). */
function addPointerLight(card, maxTilt, tiltWhen = () => true) {
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    if (maxTilt && !reducedMotion() && tiltWhen()) {
      card.style.setProperty('--ry', ((x - 0.5) * maxTilt).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((0.5 - y) * maxTilt).toFixed(2) + 'deg');
    }
  });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
}

/* Load an image file and return it center-cropped to w×h as a compressed data URL. */
function imageFileToDataUrl(file, w, h, quality = 0.82) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / s, sh = h / s, sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
      x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
      URL.revokeObjectURL(url);
      let out = c.toDataURL('image/webp', quality);
      if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', quality); // browsers without WebP encoding
      res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(); };
    img.src = url;
  });
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function download(filename, text) {
  const a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
