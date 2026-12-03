/* app.js — screens and behavior. Routes: #/ (home) and #/c/<id> (category). */

const ENGINES = {
  brave:  { label: 'Brave',      url: 'https://search.brave.com/search?q=' },
  google: { label: 'Google',     url: 'https://www.google.com/search?q=' },
  ddg:    { label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  bing:   { label: 'Bing',       url: 'https://www.bing.com/search?q=' },
};

Store.init();
const S = () => Store.state;

/* ════════ THEME & ACCENT ════════ */
function accentColor() { const a = S().prefs.accent; return ACCENTS[a] || (/^#/.test(a) ? a : ACCENTS.amber); }
function luminance(color) {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = color; c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function applyTheme() {
  const root = document.documentElement;
  root.dataset.theme = S().prefs.theme;
  root.dataset.template = S().prefs.template;
  root.dataset.preview = S().prefs.preview ? 'on' : 'off';
  const acc = accentColor();
  root.style.setProperty('--accent', acc);
  root.style.setProperty('--on-accent', luminance(acc) > 0.33 ? 'oklch(0.2 0.01 60)' : 'oklch(0.98 0.005 80)');
  applyLight(); applyFonts(); renderAvatar(); Layout.apply();
  root.style.setProperty('--panel-a', S().prefs.panelOpacity + '%');
  Wallpaper.apply(S().prefs.wallpaper);
  Background.refresh();
  Christmas.apply();
  Background.setEnabled(S().prefs.particles && !Christmas.active); // the snow takes the particles' place
}

/* ════════ LIGHT DIRECTION ════════ */
function applyLight() { const l = S().prefs.light, r = document.documentElement.style; r.setProperty('--lx', l.x); r.setProperty('--ly', l.y); }
const placeLightDot = (() => {
  const pad = $('#light-pad'), dot = $('.light-pad__dot', pad);
  const clamp = v => Math.round(Math.min(100, Math.max(0, v)));
  const place = () => { const l = S().prefs.light; dot.style.left = l.x + '%'; dot.style.top = l.y + '%'; pad.setAttribute('aria-valuetext', `${l.x}%, ${l.y}%`); };
  const setFrom = e => {
    const r = pad.getBoundingClientRect(), l = S().prefs.light;
    l.x = clamp((e.clientX - r.left) / r.width * 100); l.y = clamp((e.clientY - r.top) / r.height * 100);
    applyLight(); place();
  };
  let dragging = false;
  pad.addEventListener('pointerdown', e => { dragging = true; pad.setPointerCapture(e.pointerId); pad.classList.add('is-active'); setFrom(e); });
  pad.addEventListener('pointermove', e => { if (dragging) setFrom(e); });
  const end = () => { if (!dragging) return; dragging = false; pad.classList.remove('is-active'); Store.save(); };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  pad.addEventListener('dblclick', () => { Object.assign(S().prefs.light, { x: 15, y: 0 }); applyLight(); place(); Store.save(); });
  pad.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
    if (!d) return; e.preventDefault();
    const l = S().prefs.light; l.x = clamp(l.x + d[0]); l.y = clamp(l.y + d[1]); applyLight(); place(); Store.save();
  });
  return place;
})();

/* ════════ FONTS (greeting + clock) ════════
   Base fonts load with the page; the others load only when used or previewed. */
const FONTS = {
  serif:   { family: 'Instrument Serif', fallback: 'serif' },
  sans:    { family: 'Geist', fallback: 'sans-serif' },
  grotesk: { family: 'Bricolage Grotesque', fallback: 'sans-serif', file: 'Bricolage+Grotesque:wght@400;600' },
  mono:    { family: 'Geist Mono', fallback: 'monospace' },
  retro:   { family: 'VT323', fallback: 'monospace', file: 'VT323' },
  hand:    { family: 'Caveat', fallback: 'cursive', file: 'Caveat:wght@500;700' },
  digital: { family: 'Doto', fallback: 'monospace', file: 'Doto:wght@700;900' },
};
const GREET_FONTS = ['serif', 'sans', 'grotesk', 'mono', 'retro', 'hand'];
const CLOCK_FONTS = ['sans', 'mono', 'serif', 'grotesk', 'digital', 'retro'];
/* the font each style uses when the person has not picked one ("auto") */
const STYLE_FONTS = { greet: { classic: 'mono', other: 'serif' }, clock: { classic: 'mono', other: 'sans' } };
const styleFont = kind => STYLE_FONTS[kind][S().prefs.template] || STYLE_FONTS[kind].other;
const loadedFonts = new Set();
function ensureFont(key) {
  const f = FONTS[key];
  if (!f || !f.file || loadedFonts.has(key)) return;
  loadedFonts.add(key);
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = `https://fonts.googleapis.com/css2?family=${f.file}&display=swap`;
  document.head.appendChild(link);
}
const fontStack = key => `'${FONTS[key].family}', ${FONTS[key].fallback}`;
function applyFonts() {
  const p = S().prefs, root = document.documentElement;
  [['greet', p.greetFont], ['clock', p.clockFont]].forEach(([k, v]) => {
    if (FONTS[v]) { ensureFont(v); root.style.setProperty('--font-' + k, fontStack(v)); root.setAttribute(`data-${k}-font`, v); }
    else { root.style.removeProperty('--font-' + k); root.removeAttribute(`data-${k}-font`); }
  });
}
function fontPicker(container, kind, keys, value, sample, onPick) {
  container.innerHTML = '';
  const current = value === 'auto' ? styleFont(kind) : value;
  keys.forEach(k => {
    ensureFont(k);
    const b = el('button', 'font-opt'); b.type = 'button';
    b.setAttribute('aria-pressed', String(k === current));
    const s = el('span', 'font-opt__sample', escapeHtml(sample));
    s.style.fontFamily = fontStack(k);
    b.append(s, el('span', 'font-opt__name', escapeHtml(t('font_' + k))));
    // picking the style's own font goes back to "auto", so it follows the style again
    b.addEventListener('click', () => onPick(k === styleFont(kind) ? 'auto' : k));
    container.appendChild(b);
  });
}

/* ════════ CLOCK & GREETING ════════ */
let greetToken = 0;
function greetingText() {
  const h = new Date().getHours();
  const key = h >= 5 && h < 12 ? 'greet_morning' : h >= 12 && h < 18 ? 'greet_afternoon' : h >= 18 ? 'greet_evening' : 'greet_night';
  return { hello: t(key), name: S().profile.name.trim() };
}
function typeGreeting(animate = true) {
  const node = $('#greeting'), token = ++greetToken; // a newer call cancels older ones
  const { hello, name } = greetingText();
  const full = hello + (name ? ', ' : '') + (name || '') + '.';
  const render = n => {
    const shown = full.slice(0, n), cut = hello.length;
    node.innerHTML = escapeHtml(shown.slice(0, cut)) +
      (shown.length > cut ? `<em>${escapeHtml(shown.slice(cut))}</em>` : '') +
      (n < full.length ? '<span class="caret"></span>' : '');
  };
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { render(full.length); return; }
  let i = 0;
  (function step() { if (token !== greetToken) return; render(++i); if (i < full.length) setTimeout(step, 38); })();
}
let lastGreetKey = '';
function tickClock() {
  const now = new Date(), loc = LANG === 'pt' ? 'pt-BR' : 'en-US';
  // 24h: "18:05" · 12h: "6:05 PM" (no leading zero, small PM)
  const parts = new Intl.DateTimeFormat(loc, { hour: LANG === 'pt' ? '2-digit' : 'numeric', minute: '2-digit', hour12: LANG !== 'pt' }).formatToParts(now);
  const main = parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
  const period = parts.find(p => p.type === 'dayPeriod');
  $('#clock-time').innerHTML = escapeHtml(main) + (period ? `<span class="clock__ampm">${escapeHtml(period.value)}</span>` : '');
  const date = now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
  $('#clock-date').textContent = date.charAt(0).toUpperCase() + date.slice(1);
  const k = greetingText().hello; // refresh greeting when the period of the day changes
  if (lastGreetKey && k !== lastGreetKey) typeGreeting(false);
  lastGreetKey = k;
}

/* ════════ ROUTER ════════ */
function currentRoute() { const m = location.hash.match(/^#\/c\/(.+)$/); return m ? { view: 'cat', id: decodeURIComponent(m[1]) } : { view: 'home' }; }
function go(hash) { if (location.hash !== hash) location.hash = hash; else render(); }
function render() {
  const r = currentRoute();
  const cat = r.view === 'cat' && Store.cat(r.id);
  if (r.view === 'cat' && !cat) { history.replaceState(null, '', '#/'); }
  // in glass the page itself cannot fade, so its cards cascade in every time it opens
  if (S().prefs.template === 'glass') {
    if (cat && $('#view-cat').hidden) $('#link-grid').innerHTML = '';
    if (!cat && $('#view-home').hidden) $('#cat-grid').innerHTML = '';
  }
  $('#view-home').hidden = !!cat;
  $('#view-cat').hidden = !cat;
  if (cat) renderCategory(cat); else renderHome();
  document.title = cat ? `${cat.name} — Start Tab` : 'Start Tab';
}
addEventListener('hashchange', () => { closeMenu(); render(); window.scrollTo(0, 0); });

/* ════════ HOME ════════ */
function catStyle(c) { const k = CAT_COLORS[c.color] || CAT_COLORS.slate; return `--h:${k.h};--c:${k.c}`; }
function countLabel(n) { return n === 0 ? t('linksCountZero') : n === 1 ? t('linksCountOne') : t('linksCount', { n }); }

function renderHome() {
  const grid = $('#cat-grid'), cats = S().categories;
  $('#cat-count').textContent = cats.length ? cats.length : '';
  $('#search').placeholder = t('searchPlaceholder', { engine: ENGINES[S().prefs.engine].label });
  flipRender(grid, '.cat-card', () => {
    grid.innerHTML = '';
    if (!cats.length) {
      const empty = el('div', 'empty');
      empty.innerHTML = `<div class="empty__art">${svg('folder', 28)}</div><h3>${escapeHtml(t('emptyHomeTitle'))}</h3><p>${escapeHtml(t('emptyHomeText'))}</p>`;
      const b = el('button', 'btn btn--primary', svg('plus', 16, UI_ICONS) + `<span>${escapeHtml(t('newCategory'))}</span>`);
      b.addEventListener('click', () => openCatDialog());
      empty.appendChild(b); grid.appendChild(empty);
      return;
    }
    cats.forEach((c, i) => grid.appendChild(catCard(c, i)));
    requestAnimationFrame(() => Layout.fit());
    const add = el('button', 'cat-add', `<span class="cat-add__plus">${svg('plus', 20, UI_ICONS)}</span><span>${escapeHtml(t('newCategory'))}</span>`);
    add.addEventListener('click', () => openCatDialog());
    grid.appendChild(add);
  });
}

function chipHtml(c, size, extra = '') {
  if (c.iconImg) return `<span class="chip chip--img ${extra}"><img src="${c.iconImg}" alt="" /></span>`;
  return `<span class="chip${DUO_ICONS.has(c.icon) ? ' duo' : ''} ${extra}">${svg(c.icon, size)}</span>`;
}

function catCard(c, i) {
  const card = el('a', 'cat-card');
  card.href = '#/c/' + encodeURIComponent(c.id);
  card.dataset.id = c.id; card.draggable = true; card.style.cssText = catStyle(c);
  if (c.bgImg) card.classList.add('has-bg');
  const n = c.links.length;
  card.innerHTML = `
    <span class="cat-card__mark" aria-hidden="true">${svg(c.icon, 132)}</span>
    ${c.bgImg ? `<span class="cat-card__bg" style="background-image:url('${c.bgImg}')"></span>` : ''}
    ${chipHtml(c, 22)}
    <span class="cat-card__name">${escapeHtml(c.name)}</span>
    <span class="cat-card__meta">${escapeHtml(countLabel(n))}${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</span>`;
  const stack = el('span', 'stack');
  c.links.slice(0, 4).forEach(l => stack.appendChild(faviconEl(l)));
  if (n > 4) stack.prepend(el('span', 'stack__more', '+' + (n - 4)));
  card.appendChild(stack);
  const more = el('button', 'card-more icon-btn', svg('dots', 16, UI_ICONS));
  more.title = t('moreActions'); more.setAttribute('aria-label', more.title);
  more.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const r = more.getBoundingClientRect(); catMenu(c.id, r.left, r.bottom + 4); });
  card.appendChild(more);
  card.addEventListener('contextmenu', e => { e.preventDefault(); catMenu(c.id, e.clientX, e.clientY); });
  addPointerLight(card, 6, () => S().prefs.template === 'vibrant');
  return card;
}

function catMenu(id, x, y) {
  showMenu([
    { icon: 'edit', label: t('editCategory'), action: () => openCatDialog(id) },
    'sep',
    { icon: 'trash', label: t('removeCategory'), danger: true, action: () => removeCategory(id) },
  ], x, y);
}
async function removeCategory(id) {
  const c = Store.cat(id);
  if (c.links.length && !(await confirmDialog(t('confirmRemoveCat', { name: c.name, n: c.links.length })))) return;
  const node = $(`.cat-card[data-id="${CSS.escape(id)}"]`);
  if (node && node.offsetParent) await animateOut(node);
  const undo = Store.removeCat(id);
  if (currentRoute().view === 'cat') go('#/');
  toast(t('removed', { name: c.name }), { label: t('undo'), run: undo });
}

/* ── Search: web search + jump straight to a saved link ── */
let results = [], sel = -1;
function searchLinks(q) {
  q = q.toLowerCase();
  const out = [];
  for (const c of S().categories) for (const l of c.links) {
    const name = l.name.toLowerCase(), host = hostOf(l.url);
    const score = name.startsWith(q) ? 3 : host.startsWith(q) ? 2 : (name.includes(q) || host.includes(q)) ? 1 : 0;
    if (score) out.push({ l, c, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 6);
}
function renderResults() {
  const box = $('#search-results'); box.innerHTML = '';
  box.hidden = !results.length;
  results.forEach((r, i) => {
    const li = el('li', 'result' + (i === sel ? ' is-active' : ''));
    li.setAttribute('role', 'option');
    li.appendChild(faviconEl(r.l));
    li.appendChild(el('span', 'result__name', escapeHtml(r.l.name)));
    li.appendChild(el('span', 'result__cat', escapeHtml(r.c.name)));
    li.addEventListener('mousedown', e => { e.preventDefault(); openUrl(r.l.url); });
    box.appendChild(li);
  });
}
function openUrl(url, forceNew) { if (forceNew || S().prefs.newTab) window.open(url, '_blank', 'noopener'); else location.href = url; }
const searchInput = $('#search');
searchInput.addEventListener('input', () => { const q = searchInput.value.trim(); results = q ? searchLinks(q) : []; sel = -1; renderResults(); });
searchInput.addEventListener('keydown', e => {
  if (e.isComposing) return;
  if (e.key === 'ArrowDown' && results.length) { e.preventDefault(); sel = (sel + 1) % results.length; renderResults(); }
  else if (e.key === 'ArrowUp' && results.length) { e.preventDefault(); sel = sel <= 0 ? results.length - 1 : sel - 1; renderResults(); }
  else if (e.key === 'Escape') { searchInput.value = ''; results = []; renderResults(); searchInput.blur(); }
  else if (e.key === 'Enter') {
    if (sel >= 0) return openUrl(results[sel].l.url);
    const q = searchInput.value.trim();
    if (q) location.href = ENGINES[S().prefs.engine].url + encodeURIComponent(q);
  }
});
searchInput.addEventListener('blur', () => setTimeout(() => { results = []; renderResults(); }, 100));

/* ════════ CATEGORY VIEW ════════ */
function renderCategory(c) {
  const chip = $('#cat-chip');
  chip.className = 'chip chip--lg' + (c.iconImg ? ' chip--img' : ''); chip.style.cssText = catStyle(c);
  chip.innerHTML = c.iconImg ? `<img src="${c.iconImg}" alt="" />` : svg(c.icon, 24);
  $('#cat-title').textContent = c.name;
  $('#cat-meta').textContent = countLabel(c.links.length);
  $('#filter').placeholder = t('filterLinks');
  $('#btn-open-all').hidden = c.links.length < 2;
  renderLinks(c);
}
function renderLinks(c) {
  const grid = $('#link-grid');
  flipRender(grid, '.link-card[data-id]', () => buildLinks(c, grid));
}
function buildLinks(c, grid) {
  const q = $('#filter').value.trim().toLowerCase();
  grid.innerHTML = '';
  if (!c.links.length) {
    const empty = el('div', 'empty');
    empty.innerHTML = `<div class="empty__art" style="${catStyle(c)}">${svg(c.icon, 28)}</div><h3>${escapeHtml(t('emptyCatTitle'))}</h3><p>${escapeHtml(t('emptyCatText'))}</p>`;
    const b = el('button', 'btn btn--primary', svg('plus', 16, UI_ICONS) + `<span>${escapeHtml(t('newLink'))}</span>`);
    b.addEventListener('click', () => openLinkDialog(c.id));
    empty.appendChild(b); grid.appendChild(empty);
    return;
  }
  const shown = c.links.filter(l => !q || l.name.toLowerCase().includes(q) || l.url.toLowerCase().includes(q));
  shown.forEach(l => {
    const a = el('a', 'link-card');
    a.href = l.url; a.dataset.id = l.id; a.draggable = !q; a.rel = 'noopener noreferrer';
    if (S().prefs.newTab) a.target = '_blank';
    a.appendChild(faviconEl(l));
    const txt = el('span', 'link-card__text');
    txt.innerHTML = `<span class="link-card__name">${escapeHtml(l.name)}</span><span class="link-card__host">${escapeHtml(hostOf(l.url))}</span>`;
    a.appendChild(txt);
    if (l.dev) a.appendChild(el('span', 'badge', 'dev'));
    const more = el('button', 'card-more icon-btn', svg('dots', 16, UI_ICONS));
    more.title = t('moreActions'); more.setAttribute('aria-label', more.title);
    more.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const r = more.getBoundingClientRect(); linkMenu(c.id, l.id, r.left, r.bottom + 4); });
    a.appendChild(more);
    a.addEventListener('contextmenu', e => { e.preventDefault(); linkMenu(c.id, l.id, e.clientX, e.clientY); });
    addPointerLight(a, 0);
    grid.appendChild(a);
  });
  if (q && !shown.length) grid.appendChild(el('p', 'no-matches', escapeHtml(t('noMatches', { q }))));
  if (!q) {
    const add = el('button', 'link-card link-card--add', svg('plus', 18, UI_ICONS) + `<span>${escapeHtml(t('newLink'))}</span>`);
    add.addEventListener('click', () => openLinkDialog(c.id));
    grid.appendChild(add);
  }
}
function linkMenu(catId, linkId, x, y) {
  const l = Store.cat(catId).links.find(k => k.id === linkId);
  showMenu([
    { icon: 'external', label: t('openNewTab'), action: () => openUrl(l.url, true) },
    { icon: 'edit', label: t('editLink'), action: () => openLinkDialog(catId, linkId) },
    { icon: 'code', label: t('toggleDev'), action: () => Store.updateLink(catId, linkId, { dev: !l.dev }) },
    'sep',
    { icon: 'trash', label: t('removeLink'), danger: true, action: async () => {
      const node = $(`.link-card[data-id="${CSS.escape(linkId)}"]`);
      if (node) await animateOut(node);
      const undo = Store.removeLink(catId, linkId);
      toast(t('removed', { name: l.name }), { label: t('undo'), run: undo });
    } },
  ], x, y);
}
$('#filter').addEventListener('input', () => { const r = currentRoute(); if (r.view === 'cat') renderLinks(Store.cat(r.id)); });
$('#btn-new-link').addEventListener('click', () => openLinkDialog(currentRoute().id));
$('#btn-cat-menu').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); catMenu(currentRoute().id, r.right - 190, r.bottom + 4); });
$('#btn-open-all').addEventListener('click', () => {
  const links = Store.cat(currentRoute().id).links;
  if (window.chrome?.tabs?.create) links.forEach(l => chrome.tabs.create({ url: l.url, active: false }));
  else links.forEach(l => window.open(l.url, '_blank', 'noopener'));
});

/* ════════ CATEGORY DIALOG (one submit handler, mode decided on open) ════════ */
let catEditing = null, catIcon = 'folder', catColor = 'slate', catIconImg = null, catBgImg = null;
function openCatDialog(id = null) {
  catEditing = id;
  const c = id ? Store.cat(id) : null;
  const form = $('#form-cat');
  form.reset();
  form.name.value = c ? c.name : '';
  catIcon = c ? c.icon : 'folder';
  catIconImg = c?.iconImg || null; catBgImg = c?.bgImg || null;
  catColor = c ? c.color : Object.keys(CAT_COLORS)[(S().categories.length * 3 + 1) % Object.keys(CAT_COLORS).length];
  $('#dlg-cat-title').textContent = t(id ? 'editCategory' : 'newCategory');
  $('#dlg-cat-submit').textContent = t(id ? 'save' : 'add');
  drawCatPickers();
  openDialog($('#dlg-cat'));
}
function drawCatPickers() {
  const ip = $('#icon-picker'); ip.innerHTML = ''; ip.style.cssText = `--h:${CAT_COLORS[catColor].h};--c:${CAT_COLORS[catColor].c}`;
  Object.keys(ICONS).forEach(name => {
    const b = el('button', 'icon-opt', svg(name, 18)); b.type = 'button'; b.title = name;
    b.setAttribute('aria-pressed', String(!catIconImg && name === catIcon));
    b.addEventListener('click', () => { catIcon = name; catIconImg = null; drawCatPickers(); });
    ip.appendChild(b);
  });
  drawImgPick('pick-icon', catIconImg); drawImgPick('pick-bg', catBgImg);
  const cp = $('#cat-color-picker'); cp.innerHTML = '';
  Object.entries(CAT_COLORS).forEach(([key, k]) => {
    const b = el('button', 'swatch swatch--cat'); b.type = 'button'; b.title = key;
    b.style.cssText = `--h:${k.h};--c:${k.c}`;
    b.setAttribute('aria-pressed', String(key === catColor));
    b.addEventListener('click', () => { catColor = key; drawCatPickers(); });
    cp.appendChild(b);
  });
}
$('#form-cat').addEventListener('submit', e => {
  const name = e.target.name.value.trim();
  if (!name) { e.preventDefault(); return; }
  const data = { name, icon: catIcon, color: catColor, iconImg: catIconImg || undefined, bgImg: catBgImg || undefined };
  if (catEditing) Store.updateCat(catEditing, data); else Store.addCat(data);
});
$('#btn-new-cat').addEventListener('click', () => openCatDialog());

/* custom images: icon (square, 160px) and card background (720×480), resized on upload */
function drawImgPick(id, value) {
  const box = $('#' + id);
  $('.img-pick__thumb', box).style.backgroundImage = value ? `url("${value}")` : '';
  box.classList.toggle('has-img', !!value);
}
[['pick-icon', 160, 160, 0.85, v => { catIconImg = v; }], ['pick-bg', 720, 480, 0.78, v => { catBgImg = v; }]].forEach(([id, w, h, q, set]) => {
  const box = $('#' + id), input = $('input[type=file]', box);
  $('[data-act=choose]', box).addEventListener('click', () => input.click());
  $('[data-act=remove]', box).addEventListener('click', () => { set(null); drawCatPickers(); });
  input.addEventListener('change', async () => {
    const file = input.files[0]; input.value = '';
    if (!file) return;
    try { set(await imageFileToDataUrl(file, w, h, q)); drawCatPickers(); }
    catch { toast(t('imageFail')); }
  });
});

/* ════════ LINK DIALOG ════════ */
let linkCtx = null;
function nameFromHost(url) { const h = hostOf(url).split('.'); const base = h.length > 2 && h[h.length - 2].length <= 3 ? h[h.length - 3] : h[h.length - 2] || h[0]; return base ? base.charAt(0).toUpperCase() + base.slice(1) : ''; }
function openLinkDialog(catId, linkId = null) {
  linkCtx = { catId, linkId };
  const l = linkId ? Store.cat(catId).links.find(k => k.id === linkId) : null;
  const form = $('#form-link'); form.reset();
  $('#link-error').textContent = '';
  form.url.value = l ? l.url : '';
  form.name.value = l ? l.name : '';
  form.dev.checked = l ? l.dev : false;
  $('#dlg-link-title').textContent = t(linkId ? 'editLink' : 'newLink');
  $('#dlg-link-submit').textContent = t(linkId ? 'save' : 'add');
  openDialog($('#dlg-link'));
}
$('#form-link').url.addEventListener('blur', e => {
  const f = $('#form-link'), url = normalizeUrl(e.target.value);
  if (url && !f.name.value.trim()) f.name.value = nameFromHost(url);
});
$('#form-link').addEventListener('submit', e => {
  const f = e.target, url = normalizeUrl(f.url.value);
  if (!url) { e.preventDefault(); $('#link-error').textContent = t('invalidUrl'); f.url.focus(); return; }
  const data = { url, name: f.name.value.trim() || nameFromHost(url), dev: f.dev.checked };
  if (linkCtx.linkId) Store.updateLink(linkCtx.catId, linkCtx.linkId, data); else Store.addLink(linkCtx.catId, data);
});

/* ════════ SETTINGS ════════ */
function renderSettings() {
  const p = S().prefs;
  $('#set-name').value = S().profile.name;
  segmented($('#set-lang'), Object.keys(I18N).map(k => ({ value: k, label: I18N[k].langName })), LANG, v => { S().profile.lang = v; setLang(v); Store.save(); refreshAll(); });
  segmented($('#set-template'), TEMPLATES.map(k => ({ value: k, label: t('tpl_' + k) })), p.template, v => { p.template = v; Store.save(); });
  segmented($('#set-theme'), themeOptions(), p.theme, v => { p.theme = v; Store.save(); });
  segmented($('#set-engine'), Object.entries(ENGINES).map(([k, e]) => ({ value: k, label: e.label })), p.engine, v => { p.engine = v; Store.save(); });
  placeLightDot();
  fontPicker($('#set-greet-font'), 'greet', GREET_FONTS, p.greetFont, LANG === 'pt' ? 'Olá' : 'Hello', v => { p.greetFont = v; Store.save(); typeGreeting(false); });
  fontPicker($('#set-clock-font'), 'clock', CLOCK_FONTS, p.clockFont, '12:34', v => { p.clockFont = v; Store.save(); });
  $('#set-avatar-on').checked = p.avatar.on;
  $('#avatar-opts').hidden = !p.avatar.on;
  drawImgPick('pick-avatar', p.avatar.img);
  segmented($('#set-avatar-pos'), [{ value: 'greeting', label: t('pos_greeting') }, { value: 'tl', label: '↖' }, { value: 'tr', label: '↗' }, { value: 'bl', label: '↙' }, { value: 'br', label: '↘' }],
    p.avatar.pos, v => { p.avatar.pos = v; placeAvatarPreset(); Store.save(); });
  $('#set-panel-op').value = p.panelOpacity;
  $('#set-layout-all').checked = p.layoutAll;
  $('#reset-greet-font').hidden = p.greetFont === 'auto';
  $('#reset-clock-font').hidden = p.clockFont === 'auto';
  renderWallpaperSettings();
  $('#set-xmas').checked = p.xmas.on;
  $('#set-particles').checked = p.particles;
  $('#set-preview').checked = p.preview;
  $('#set-newtab').checked = p.newTab;
  const acc = $('#set-accent'); acc.innerHTML = '';
  Object.entries(ACCENTS).forEach(([k, col]) => acc.appendChild(accentSwatch(k, col)));
  const cus = $('#set-custom'); cus.innerHTML = '';
  p.customColors.forEach(hex => cus.appendChild(accentSwatch(hex, hex, true)));
  const full = p.customColors.length >= CUSTOM_COLOR_LIMIT;
  const add = el('label', 'swatch swatch--add' + (full ? ' is-locked' : ''), svg(full ? 'lock' : 'plus', 14, UI_ICONS));
  add.title = full ? t('customLimit', { n: CUSTOM_COLOR_LIMIT }) : t('addCustomColor');
  if (!full) {
    const inp = el('input'); inp.type = 'color'; inp.value = '#c8a26b';
    inp.addEventListener('change', () => { p.customColors.push(inp.value); p.accent = inp.value; Store.save(); });
    add.appendChild(inp);
  }
  cus.appendChild(add);
  $('#custom-hint').textContent = full ? t('customLimit', { n: CUSTOM_COLOR_LIMIT }) : '';
}
/* ── Wallpaper settings ── */
let wpTab = null; // which tab of the wallpaper control is open (may differ from the saved mode)
function renderWallpaperSettings() {
  const wp = S().prefs.wallpaper;
  const tab = wpTab || wp.mode;
  segmented($('#set-wp-mode'), [{ value: 'none', label: t('wpNone') }, { value: 'file', label: t('wpFile') }, { value: 'url', label: t('wpUrl') }], tab, v => {
    wpTab = v;
    if (v === 'none') { wp.mode = 'none'; Store.save(); } else renderWallpaperSettings();
  });
  $('#wp-file-row').hidden = tab !== 'file';
  $('#wp-url-row').hidden = tab !== 'url';
  $('#wp-adjust').hidden = wp.mode === 'none';
  $('#wp-name').textContent = wp.mode === 'file' ? wp.name : '';
  if (document.activeElement !== $('#wp-url')) $('#wp-url').value = wp.url;
  $('#wp-dim').value = wp.dim; $('#wp-blur').value = wp.blur;
}
/* ── profile photo ── */
/* a preset replaces any free position; "by the greeting" in a custom layout sits just above the greeting */
function placeAvatarPreset() {
  const L = Layout.get(), g = L.items.greeting;
  delete L.items.avatar;
  if (L.mode === 'custom' && S().prefs.avatar.pos === 'greeting' && g && g.x != null) L.items.avatar = { x: g.x, y: Math.max(1, g.y - 10), s: 1 };
}
$('#set-avatar-on').addEventListener('change', e => { S().prefs.avatar.on = e.target.checked; if (e.target.checked && !Layout.get().items.avatar) placeAvatarPreset(); Store.save(); });
$('#avatar-btn').addEventListener('click', () => { if (!Layout.editing) { wpTab = null; renderSettings(); $('#dlg-settings').showModal(); } });
{
  const box = $('#pick-avatar'), input = $('input[type=file]', box);
  $('[data-act=choose]', box).addEventListener('click', () => input.click());
  $('[data-act=remove]', box).addEventListener('click', () => { S().prefs.avatar.img = undefined; Store.save(); });
  input.addEventListener('change', async () => {
    const file = input.files[0]; input.value = '';
    if (!file) return;
    try { S().prefs.avatar.img = await imageFileToDataUrl(file, 256, 256, 0.86); S().prefs.avatar.on = true; Store.save(); }
    catch { toast(t('imageFail')); }
  });
}
/* ── panel opacity (live while dragging) ── */
$('#set-panel-op').addEventListener('input', e => document.documentElement.style.setProperty('--panel-a', e.target.value + '%'));
$('#set-panel-op').addEventListener('change', e => { S().prefs.panelOpacity = +e.target.value; Store.save(); });
/* ── layout ── */
$('#btn-edit-layout').addEventListener('click', () => { closeDialog($('#dlg-settings')); setTimeout(() => Layout.startEdit(), 120); });
$('#btn-reset-layout').addEventListener('click', () => Layout.reset());
/* "same layout in every style": turning it on shares the current style's layout, turning it off gives it back to this style */
$('#set-layout-all').addEventListener('change', e => {
  const p = S().prefs, mine = structuredClone(Layout.get());
  p.layoutAll = e.target.checked;
  Layout.set(mine);
  Store.save();
});

/* ── Christmas mode ── */
$('#set-xmas').addEventListener('change', e => { if (e.target.checked) closeDialog($('#dlg-settings')); Christmas.toggle(e.target.checked); });
new MutationObserver(() => { if ($('#dlg-settings').open) Christmas.markSeen(); }).observe($('#dlg-settings'), { attributeFilter: ['open'] });

/* ── feedback ── */
$('#btn-feedback').href = 'https://github.com/SrSmithsm/start-tab/issues/new';

/* ── donations: fill in to show the "Support the project" section ── */
const DONATE = {
  pix: '',        // chave Pix (prefira uma chave aleatória)
  kofi: 'https://ko-fi.com/srsmithsm',       // https://ko-fi.com/<user>
  sponsors: '',   // https://github.com/sponsors/<user>
  livepix: '',    // https://livepix.gg/<user>
};
{
  const links = [['kofi', 'Ko-fi'], ['sponsors', 'GitHub Sponsors'], ['livepix', 'LivePix']].filter(([k]) => DONATE[k]);
  $('#donate').hidden = !DONATE.pix && !links.length;
  const box = $('#donate-btns');
  if (DONATE.pix) {
    const b = el('button', 'btn btn--primary btn--sm', svg('heart', 15, UI_ICONS) + `<span data-i18n="copyPix"></span>`); b.type = 'button';
    b.addEventListener('click', () => navigator.clipboard.writeText(DONATE.pix).then(() => toast(t('pixCopied')), () => toast(DONATE.pix)));
    box.appendChild(b);
  }
  links.forEach(([k, label]) => {
    const a = el('a', 'btn btn--ghost btn--sm', svg('external', 15, UI_ICONS) + `<span>${label}</span>`);
    a.href = DONATE[k]; a.target = '_blank'; a.rel = 'noopener noreferrer';
    box.appendChild(a);
  });
}

$('#reset-greet-font').addEventListener('click', () => { S().prefs.greetFont = 'auto'; Store.save(); typeGreeting(false); });
$('#reset-clock-font').addEventListener('click', () => { S().prefs.clockFont = 'auto'; Store.save(); });
$('#btn-wp-file').addEventListener('click', () => $('#file-wp').click());
$('#file-wp').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  if (file.size > 300 * 1024 * 1024) return toast(t('wpTooBig'));
  try {
    await Wallpaper.saveFile(file);
    Wallpaper.forget();
    Object.assign(S().prefs.wallpaper, { mode: 'file', kind: Wallpaper.kindOf(file.type || file.name), name: file.name });
    wpTab = null; Store.save(); toast(t('wpSaved'));
  } catch { toast(t('wpLoadFail')); }
});
async function applyWallpaperUrl() {
  const url = normalizeUrl($('#wp-url').value);
  if (!url) return toast(t('invalidUrl'));
  const btn = $('#btn-wp-url');
  if (Wallpaper.youTubeId(url)) return wpError(t('wpNoYoutube'));
  btn.disabled = true; btn.textContent = t('wpChecking');
  const kind = await Wallpaper.probe(url);
  btn.disabled = false; btn.textContent = t('wpApply');
  if (!kind) return wpError(t('wpNotMedia'));
  Object.assign(S().prefs.wallpaper, { mode: 'url', url, kind });
  wpTab = null; $('#wp-error').textContent = ''; Store.save(); toast(t('wpSaved'));
}
function wpError(msg) { $('#wp-error').textContent = msg; }
$('#btn-wp-url').addEventListener('click', applyWallpaperUrl);
$('#wp-url').addEventListener('keydown', e => { if (e.key === 'Enter') applyWallpaperUrl(); });
$('#wp-url').addEventListener('input', () => wpError(''));
['dim', 'blur'].forEach(k => {
  const input = $('#wp-' + k);
  input.addEventListener('input', () => { S().prefs.wallpaper[k] = +input.value; Wallpaper.apply(S().prefs.wallpaper); }); // live
  input.addEventListener('change', () => Store.save());
});

function accentSwatch(value, color, removable) {
  const b = el('button', 'swatch'); b.type = 'button'; b.style.background = color; b.title = value;
  b.setAttribute('aria-pressed', String(S().prefs.accent === value));
  b.addEventListener('click', () => { S().prefs.accent = value; Store.save(); });
  if (removable) b.addEventListener('contextmenu', e => {
    e.preventDefault();
    showMenu([{ icon: 'trash', label: t('remove'), danger: true, action: () => {
      const p = S().prefs; p.customColors = p.customColors.filter(c => c !== value);
      if (p.accent === value) p.accent = 'amber'; Store.save();
    } }], e.clientX, e.clientY);
  });
  return b;
}
function themeOptions() { return [{ value: 'dark', label: t('themeDark') }, { value: 'light', label: t('themeLight') }, { value: 'paper', label: t('themePaper') }]; }
$('#btn-settings').addEventListener('click', () => { wpTab = null; renderSettings(); $('#dlg-settings').showModal(); });
$('#set-name').addEventListener('change', e => { S().profile.name = e.target.value.trim(); Store.save(); typeGreeting(false); renderAvatar(); });
$('#set-particles').addEventListener('change', e => { S().prefs.particles = e.target.checked; Store.save(); });
$('#set-preview').addEventListener('change', e => { S().prefs.preview = e.target.checked; Store.save(); });
$('#set-newtab').addEventListener('change', e => { S().prefs.newTab = e.target.checked; Store.save(); });
$('#btn-export').addEventListener('click', () => download(`starttab-backup-${new Date().toISOString().slice(0, 10)}.json`, Store.exportJson()));
$('#btn-import').addEventListener('click', () => $('#file-import').click());
$('#file-import').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.categories)) throw 0;
    const keepProfile = S().profile;
    Store.replace({ ...data, profile: { ...keepProfile, ...(data.profile || {}), onboarded: true } });
    setLang(S().profile.lang); refreshAll(); toast(t('importOk'));
  } catch { toast(t('importFail')); }
});
$('#btn-reset').addEventListener('click', async () => {
  if (!(await confirmDialog(t('confirmReset'), t('resetAll')))) return;
  closeDialog($('#dlg-settings')); Store.reset(); go('#/'); startOnboarding();
});

/* ════════ ONBOARDING ════════ */
function startOnboarding() {
  const dlg = $('#dlg-onboarding'), form = $('#form-onboarding'), p = S().prefs;
  form.name.value = S().profile.name;
  const drawSegs = () => {
    segmented($('#ob-lang'), Object.keys(I18N).map(k => ({ value: k, label: I18N[k].langName })), LANG, v => { S().profile.lang = v; setLang(v); applyI18n(dlg); drawSegs(); });
    segmented($('#ob-theme'), themeOptions(), p.theme, v => { p.theme = v; applyTheme(); });
  };
  drawSegs(); applyI18n(dlg);
  dlg.addEventListener('cancel', e => e.preventDefault()); // must answer once
  dlg.showModal();
  setTimeout(() => form.name.focus(), 50);
  form.onsubmit = () => {
    S().profile.name = form.name.value.trim();
    S().profile.onboarded = true;
    Store.save(); refreshAll(); offerLegacyImport();
  };
}
function offerLegacyImport() {
  const legacy = findLegacyData();
  if (!legacy || S().categories.length) return;
  toast(t('importLegacy'), { label: t('importLegacyBtn'), run: () => { Store.replace({ ...S(), categories: legacy }); } });
}

/* ════════ KEYBOARD ════════ */
document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.querySelector('dialog[open]');
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); if (currentRoute().view === 'cat') $('#filter').focus(); else searchInput.focus(); }
  else if (e.key === 'Escape' && currentRoute().view === 'cat') go('#/');
  else if (/^[1-9]$/.test(e.key) && currentRoute().view === 'home') { const c = S().categories[+e.key - 1]; if (c) go('#/c/' + encodeURIComponent(c.id)); }
});

/* ════════ BOOT ════════ */
function refreshAll() { applyI18n(); applyTheme(); typeGreeting(false); tickClock(); render(); if ($('#dlg-settings').open) renderSettings(); }
Store.onChange(() => { applyTheme(); render(); if ($('#dlg-settings').open) renderSettings(); });

makeSortable($('#cat-grid'), '.cat-card', ids => Store.reorderCats(ids));
makeSortable($('#link-grid'), '.link-card[data-id]', ids => Store.reorderLinks(currentRoute().id, ids));

/* A lifted card moves up, so a pointer resting on its bottom edge would fall off it and
   the hover would switch on and off forever. Near that edge the card stays down. */
for (const grid of [$('#cat-grid'), $('#link-grid')]) {
  const keep = e => {
    const card = e.target.closest('.cat-card, .link-card');
    if (!card) return;
    const restBottom = card.getBoundingClientRect().bottom - new DOMMatrix(getComputedStyle(card).transform).m42;
    card.classList.toggle('is-edge', e.clientY > restBottom - 8);
  };
  grid.addEventListener('pointerover', keep);
  grid.addEventListener('pointermove', keep);
}

/* size of a real screen pixel, for the glass lift; a zoom change also fires resize */
const setDpr = () => document.documentElement.style.setProperty('--dpr', devicePixelRatio);
setDpr(); addEventListener('resize', setDpr);

setLang(S().profile.lang);
applyI18n();
applyTheme();
Background.init(S().prefs.particles && !Christmas.active);
render();
tickClock(); setInterval(tickClock, 1000);
typeGreeting(true);
if (!S().profile.onboarded) startOnboarding();
else if (currentRoute().view === 'home') searchInput.focus({ preventScroll: true });
