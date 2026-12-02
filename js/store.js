/* store.js — the single source of truth.
   Everything the app knows lives in one object saved under one key.
   The `backend` is the only part that touches storage, so a cloud
   backend (e.g. Supabase) can replace LocalBackend later without
   changing the rest of the app. */

const STORE_KEY = 'starttab:v1';
const TEMPLATES = ['glass', 'minimal', 'classic', 'vibrant'];
const SCHEMA = 1;

const LocalBackend = {
  load() { try { return JSON.parse(localStorage.getItem(STORE_KEY)); } catch { return null; } },
  save(data) { localStorage.setItem(STORE_KEY, JSON.stringify(data)); },
  clear() { localStorage.removeItem(STORE_KEY); },
};

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function defaultState() {
  return {
    schema: SCHEMA,
    profile: { name: '', lang: detectLang(), onboarded: false },
    prefs: { template: 'glass', theme: 'dark', accent: 'amber', preview: false,
      light: { x: 15, y: 0 }, greetFont: 'auto', clockFont: 'auto',
      wallpaper: { mode: 'none', kind: 'image', url: '', name: '', dim: 30, blur: 0 },
      avatar: { on: false, pos: 'greeting' }, panelOpacity: 92,
      layout: { mode: 'flow', items: {} }, layouts: {}, layoutAll: false, customColors: [], particles: true, engine: 'brave', newTab: false,
      xmas: { on: false, played: false, seen: 0, vol: 40 } },
    categories: [], // { id, name, icon, color, links: [{ id, name, url, dev }] }
  };
}

/* Accept anything (old backups, hand-edited files) and return a valid state. */
function sanitize(raw) {
  const s = defaultState();
  if (!raw || typeof raw !== 'object') return s;
  Object.assign(s.profile, pick(raw.profile, ['name', 'lang', 'onboarded']));
  Object.assign(s.prefs, pick(raw.prefs, ['template', 'theme', 'accent', 'preview', 'light', 'greetFont', 'clockFont', 'wallpaper', 'avatar', 'panelOpacity', 'layout', 'layouts', 'layoutAll', 'customColors', 'particles', 'engine', 'newTab', 'xmas']));
  if (!TEMPLATES.includes(s.prefs.template)) s.prefs.template = 'glass';
  const num = (v, d, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  const l = s.prefs.light || {}; s.prefs.light = { x: num(l.x, 15, 0, 100), y: num(l.y, 0, 0, 100) };
  const w = s.prefs.wallpaper || {};
  s.prefs.wallpaper = {
    mode: ['none', 'file', 'url'].includes(w.mode) && w.kind !== 'youtube' ? w.mode : 'none',
    kind: w.kind === 'video' ? 'video' : 'image',
    url: typeof w.url === 'string' && normalizeUrl(w.url) ? normalizeUrl(w.url) : '',
    name: typeof w.name === 'string' ? w.name.slice(0, 120) : '',
    dim: num(w.dim, 30, 0, 85), blur: num(w.blur, 0, 0, 24),
  };
  const av = s.prefs.avatar || {};
  s.prefs.avatar = { on: !!av.on, img: validImg(av.img, 120000), pos: ['greeting', 'tl', 'tr', 'bl', 'br'].includes(av.pos) ? av.pos : 'greeting' };
  const xm = s.prefs.xmas || {};
  s.prefs.xmas = { on: !!xm.on, played: !!xm.played, seen: num(xm.seen, 0, 0, 9999), vol: num(xm.vol, 40, 0, 100) };
  s.prefs.panelOpacity = num(s.prefs.panelOpacity, 92, 30, 100);
  const cleanLayout = lay => {
    lay = lay || {}; const items = {};
    for (const k of ['avatar', 'greeting', 'clock', 'search', 'categories']) {
      const it = lay.items && lay.items[k];
      if (!it || typeof it !== 'object') continue;
      items[k] = { hidden: !!it.hidden };
      if (typeof it.x === 'number') Object.assign(items[k], { x: num(it.x, 0, 0, 100), y: num(it.y, 0, 0, 1000), s: num(it.s, 1, 0.4, 3) });
      if (typeof it.w === 'number') items[k].w = num(it.w, 50, 10, 100);
    }
    return { mode: lay.mode === 'custom' ? 'custom' : 'flow', items };
  };
  const hadPerStyle = raw.prefs && raw.prefs.layouts && typeof raw.prefs.layouts === 'object';
  s.prefs.layout = cleanLayout(s.prefs.layout);
  const perStyle = {};
  for (const tpl of TEMPLATES) if (hadPerStyle && raw.prefs.layouts[tpl]) perStyle[tpl] = cleanLayout(raw.prefs.layouts[tpl]);
  // older saves had one layout for everything: it becomes the current style's layout
  if (!hadPerStyle && s.prefs.layout.mode === 'custom') perStyle[s.prefs.template] = s.prefs.layout;
  s.prefs.layouts = perStyle;
  s.prefs.layoutAll = !!s.prefs.layoutAll;
  if (typeof s.prefs.greetFont !== 'string') s.prefs.greetFont = 'auto';
  if (typeof s.prefs.clockFont !== 'string') s.prefs.clockFont = 'auto';
  if (!Array.isArray(s.prefs.customColors)) s.prefs.customColors = [];
  s.prefs.customColors = s.prefs.customColors.filter(c => /^#[0-9a-f]{6}$/i.test(c)).slice(0, CUSTOM_COLOR_LIMIT);
  s.categories = (Array.isArray(raw.categories) ? raw.categories : []).map(c => ({
    id: String(c.id || uid()),
    name: String(c.name || '?').slice(0, 40),
    icon: ICONS[c.icon] ? c.icon : 'folder',
    color: CAT_COLORS[c.color] ? c.color : 'slate',
    iconImg: validImg(c.iconImg, 60000),
    bgImg: validImg(c.bgImg, 250000),
    links: (Array.isArray(c.links) ? c.links : []).map(l => ({
      id: String(l.id || uid()),
      name: String(l.name || '').slice(0, 40),
      url: normalizeUrl(l.url) || '',
      dev: !!l.dev,
    })).filter(l => l.url),
  }));
  return s;
}
/* images are stored inline as compressed data URLs (resized on upload), so they go into the backup */
function validImg(v, max) { return typeof v === 'string' && /^data:image\/(webp|jpeg|png);base64,/.test(v) && v.length <= max ? v : undefined; }
function pick(o, keys) { const r = {}; if (o) keys.forEach(k => { if (o[k] !== undefined) r[k] = o[k]; }); return r; }

/* "youtube.com" → "https://youtube.com/". Rejects javascript:, data:, etc. */
function normalizeUrl(input) {
  let s = String(input || '').trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return null;
    return u.href;
  } catch { return null; }
}

const Store = {
  backend: LocalBackend,
  state: null,
  listeners: [],
  init() { this.state = sanitize(this.backend.load()); },
  save() {
    try { this.backend.save(this.state); }
    catch { typeof toast === 'function' && toast(t('storageFull')); }
    this.listeners.forEach(fn => fn());
  },
  onChange(fn) { this.listeners.push(fn); },
  replace(newState) { this.state = sanitize(newState); this.save(); },
  reset() { this.backend.clear(); this.state = defaultState(); this.save(); },

  cat(id) { return this.state.categories.find(c => c.id === id); },
  addCat(data) { const c = { id: uid(), links: [], ...data }; this.state.categories.push(c); this.save(); return c; },
  updateCat(id, data) { Object.assign(this.cat(id), data); this.save(); },
  removeCat(id) {
    const i = this.state.categories.findIndex(c => c.id === id);
    const [removed] = this.state.categories.splice(i, 1); this.save();
    return () => { this.state.categories.splice(i, 0, removed); this.save(); }; // undo
  },
  reorderCats(ids) { this.state.categories = ids.map(id => this.cat(id)).filter(Boolean); this.save(); },

  addLink(catId, data) { this.cat(catId).links.push({ id: uid(), ...data }); this.save(); },
  updateLink(catId, linkId, data) { Object.assign(this.cat(catId).links.find(l => l.id === linkId), data); this.save(); },
  removeLink(catId, linkId) {
    const links = this.cat(catId).links, i = links.findIndex(l => l.id === linkId);
    const [removed] = links.splice(i, 1); this.save();
    return () => { links.splice(i, 0, removed); this.save(); };
  },
  reorderLinks(catId, ids) { const c = this.cat(catId); c.links = ids.map(id => c.links.find(l => l.id === id)).filter(Boolean); this.save(); },

  exportJson() { return JSON.stringify({ app: 'starttab', exportedAt: new Date().toISOString(), ...this.state }, null, 2); },
};

/* ── Migration from the old hubv9 (hub_cats + hub_page_<id>) ── */
const LEGACY_ICON_MAP = { '🎬': 'film', '📂': 'folder', '🤖': 'sparkle', '🔧': 'wrench', '📚': 'book', '💼': 'briefcase', '🎮': 'gamepad' };
function findLegacyData() {
  try {
    const cats = JSON.parse(localStorage.getItem('hub_cats') || 'null');
    if (!Array.isArray(cats) || !cats.length) return null;
    return cats.map(c => ({
      name: c.name, icon: LEGACY_ICON_MAP[c.icon] || 'folder', color: 'slate',
      links: JSON.parse(localStorage.getItem('hub_page_' + c.id) || '[]'),
    }));
  } catch { return null; }
}
