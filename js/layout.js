/* layout.js — the home page as movable widgets, plus the profile photo.

   Widgets: avatar · greeting · clock · search · categories.
   "flow" layout = the style's own arrangement. "custom" layout = every widget
   placed freely: x in % of the window width, y in % of the window height (vh),
   width in % (search, categories) and a scale for every widget.
   Each style keeps its own layout, unless "same layout in every style" is on.
   Phones always use the flow layout. */

const WIDGET_SIZE = { search: 'w', categories: 'w', greeting: 's', clock: 's', avatar: 's' };
const MIN_W = { search: 18, categories: 22 };
const HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
const emptyLayout = () => ({ mode: 'flow', items: {} });

const Layout = (() => {
  const root = document.documentElement;
  let editing = null;   // { draft } while the editor is open
  let selected = null;  // widget element that arrow keys move
  const widgets = () => $$('.widget[data-widget]');
  const isSmall = () => innerWidth < 720;
  const round = v => Math.round(v * 100) / 100;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* the layout of the current style (or the shared one) */
  function get() {
    const p = S().prefs;
    return p.layoutAll ? p.layout : (p.layouts[p.template] || emptyLayout());
  }
  function set(L) {
    const p = S().prefs;
    if (p.layoutAll) p.layout = L; else p.layouts[p.template] = L;
  }
  const current = () => (editing ? editing.draft : get());

  function setVars(w, it) {
    w.style.setProperty('--x', it.x); w.style.setProperty('--y', it.y); w.style.setProperty('--s', it.s ?? 1);
    if (it.w) w.style.setProperty('--w', it.w); else w.style.removeProperty('--w');
  }

  function apply() {
    const L = current();
    const custom = L.mode === 'custom' && !isSmall();
    root.dataset.layout = custom ? 'custom' : 'flow';
    widgets().forEach(w => {
      const it = L.items[w.dataset.widget];
      const free = custom && it && it.x != null;
      w.toggleAttribute('data-free', !!free);
      if (free) setVars(w, it); else ['--x', '--y', '--s', '--w'].forEach(p => w.style.removeProperty(p));
      w.toggleAttribute('data-hidden', !!(it && it.hidden));
    });
    fit();
  }

  /* absolutely placed widgets do not stretch the page, so grow it to fit them */
  function fit() {
    const view = $('#view-home');
    if (root.dataset.layout !== 'custom') { view.style.minHeight = ''; return; }
    let bottom = innerHeight;
    widgets().forEach(w => {
      if (w.hidden || getComputedStyle(w).display === 'none') return;
      bottom = Math.max(bottom, w.getBoundingClientRect().bottom + scrollY + 48);
    });
    view.style.minHeight = bottom + 'px';
  }
  new ResizeObserver(() => fit()).observe($('.widget--categories'));
  addEventListener('resize', () => apply());

  /* position from what is on screen right now */
  function fromRect(k, w, base = {}) {
    const r = w.getBoundingClientRect(), s = base.s ?? 1;
    const it = { ...base, x: round(r.left / innerWidth * 100), y: round((r.top + scrollY) / innerHeight * 100), s };
    if (WIDGET_SIZE[k] === 'w') it.w = round(r.width / s / innerWidth * 100);
    return it;
  }
  function capture() {
    const items = {}, old = get().items;
    widgets().forEach(w => {
      const k = w.dataset.widget;
      if (w.hidden || !w.getBoundingClientRect().width) { if (old[k]) items[k] = { ...old[k] }; return; }
      if (k === 'avatar' && S().prefs.avatar.pos !== 'greeting') return; // corner photos stay in their corner
      items[k] = fromRect(k, w, { hidden: !!(old[k] && old[k].hidden) });
    });
    return items;
  }

  /* ── editor ── */
  const bar = $('#layout-bar'), guideV = $('#guide-v'), guideH = $('#guide-h');

  function startEdit() {
    if (isSmall()) return toast(t('layoutMobile'));
    if (location.hash && location.hash !== '#/') location.hash = '#/';
    scrollTo(0, 0);
    const L = get();
    editing = { draft: L.mode === 'custom' ? structuredClone(L) : { mode: 'custom', items: capture() } };
    root.dataset.editing = 'on';
    apply();
    widgets().forEach(addHandles);
    bar.hidden = false;
    document.activeElement?.blur();
  }

  function item(k, w) {
    const items = editing.draft.items;
    if (!items[k] || items[k].x == null) items[k] = fromRect(k, w, items[k] || {});
    return items[k];
  }

  function select(w) {
    $$('.widget.is-selected').forEach(n => n.classList.remove('is-selected'));
    selected = w; if (w) w.classList.add('is-selected');
  }

  function addHandles(w) {
    const k = w.dataset.widget;
    const ov = el('div', 'widget__edit');
    ov.innerHTML = `
      <span class="widget__tag"><span>${escapeHtml(t('w_' + k))}</span>
        <button type="button" class="widget__eye" title="${escapeHtml(t('hideShow'))}">${svg('eye', 14, UI_ICONS)}</button></span>
      ${HANDLES.map(h => `<span class="widget__h widget__h--${h}" data-h="${h}" title="${escapeHtml(t('resize'))}"></span>`).join('')}`;
    w.appendChild(ov);

    ov.addEventListener('focusin', () => select(w));
    $('.widget__eye', ov).addEventListener('pointerdown', e => e.stopPropagation());
    $('.widget__eye', ov).addEventListener('click', () => { const it = item(k, w); it.hidden = !it.hidden; apply(); });

    ov.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      select(w);
      const it = item(k, w);
      const h = e.target.dataset.h || null;
      const r0 = w.getBoundingClientRect();
      const start = { px: e.clientX, py: e.clientY, x: it.x, y: it.y, w: it.w, s: it.s ?? 1, L: r0.left, T: r0.top, W: r0.width, H: r0.height };
      ov.setPointerCapture(e.pointerId);
      w.classList.add('is-moving');
      if (!w.hasAttribute('data-free')) { w.setAttribute('data-free', ''); setVars(w, it); }

      const move = ev => {
        const dx = ev.clientX - start.px, dy = ev.clientY - start.py;
        if (h) resize(k, it, start, h, dx, dy);
        else drag(w, it, start, dx, dy);
        setVars(w, it);
      };
      const up = () => {
        ov.removeEventListener('pointermove', move); ov.removeEventListener('pointerup', up); ov.removeEventListener('pointercancel', up);
        w.classList.remove('is-moving'); guideV.hidden = guideH.hidden = true; fit();
      };
      ov.addEventListener('pointermove', move); ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
    });
  }

  /* Smart guides: while dragging, the widget's left edge, center and right edge
     snap to the same lines of the other widgets (and to the middle of the
     screen); the same for top, middle and bottom. A line shows what aligned. */
  const SNAP = 7; // px
  function snapAxis(mine, targets) {
    let best = null;
    for (const t of targets) for (const m of mine) {
      const d = t.v - m;
      if (Math.abs(d) <= SNAP && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t };
    }
    return best;
  }
  function showGuide(g, vertical, pos, from, to) {
    g.hidden = false;
    if (vertical) Object.assign(g.style, { left: pos + 'px', top: from + 'px', bottom: 'auto', height: (to - from) + 'px' });
    else Object.assign(g.style, { top: pos + 'px', left: from + 'px', right: 'auto', width: (to - from) + 'px' });
  }

  function drag(w, it, start, dx, dy) {
    const r = w.getBoundingClientRect(), W = r.width, H = r.height;
    // proposed position, in window pixels
    let left = clamp((start.x + dx / innerWidth * 100) / 100 * innerWidth, 0, Math.max(0, innerWidth - W));
    let top = Math.max(-scrollY, (start.y + dy / innerHeight * 100) / 100 * innerHeight - scrollY);

    const others = widgets().filter(o => o !== w && !o.hidden && !o.hasAttribute('data-hidden'))
      .map(o => o.getBoundingClientRect()).filter(o => o.width);
    const screen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight };
    const xs = [{ v: innerWidth / 2, r: screen }], ys = [{ v: innerHeight / 2, r: screen }];
    others.forEach(o => {
      xs.push({ v: o.left, r: o }, { v: o.left + o.width / 2, r: o }, { v: o.right, r: o });
      ys.push({ v: o.top, r: o }, { v: o.top + o.height / 2, r: o }, { v: o.bottom, r: o });
    });

    const sx = snapAxis([left, left + W / 2, left + W], xs);
    const sy = snapAxis([top, top + H / 2, top + H], ys);
    if (sx) left += sx.d;
    if (sy) top += sy.d;

    // a line through every widget on that line (or across the whole screen for the center)
    const span = (s, list, vertical, lo, hi) => {
      const on = list.filter(t => t.r !== screen && Math.abs(t.v - s.t.v) < 1).map(t => t.r);
      return [Math.min(lo, ...on.map(o => vertical ? o.top : o.left)) - 8,
              Math.max(hi, ...on.map(o => vertical ? o.bottom : o.right)) + 8];
    };
    if (sx) {
      const [a, b] = sx.t.r === screen ? [0, innerHeight] : span(sx, xs, true, top, top + H);
      showGuide(guideV, true, sx.t.v, a, b);
    } else guideV.hidden = true;
    if (sy) {
      const [a, b] = sy.t.r === screen ? [0, innerWidth] : span(sy, ys, false, left, left + W);
      showGuide(guideH, false, sy.t.v, a, b);
    } else guideH.hidden = true;

    it.x = round(clamp(left / innerWidth * 100, 0, 100));
    it.y = round(Math.max(0, (top + scrollY) / innerHeight * 100));
  }

  /* side handles of search/categories change the width; every other handle scales.
     The side or corner opposite the handle stays where it is. */
  function resize(k, it, st, h, dx, dy) {
    const hx = h.includes('e') ? 1 : h.includes('w') ? -1 : 0;
    const hy = h.includes('s') ? 1 : h.includes('n') ? -1 : 0;
    if (WIDGET_SIZE[k] === 'w' && hy === 0) {
      const newW = clamp(st.W + hx * dx, innerWidth * MIN_W[k] / 100, innerWidth);
      const left = hx < 0 ? st.L + st.W - newW : st.L;
      it.w = round(newW / st.s / innerWidth * 100);
      it.x = round(clamp(left / innerWidth * 100, 0, 100));
      return;
    }
    const fx = hx ? (st.W + hx * dx) / st.W : null, fy = hy ? (st.H + hy * dy) / st.H : null;
    const f = fx && fy ? (fx + fy) / 2 : (fx || fy);
    it.s = round(clamp(st.s * f, 0.4, 3));
    const real = it.s / st.s, newW = st.W * real, newH = st.H * real;
    const left = hx < 0 ? st.L + st.W - newW : st.L, top = hy < 0 ? st.T + st.H - newH : st.T;
    it.x = round(clamp(left / innerWidth * 100, 0, 100));
    it.y = round(Math.max(0, (top + scrollY) / innerHeight * 100));
  }

  function end() {
    editing = null; select(null);
    root.dataset.editing = 'off';
    $$('.widget__edit').forEach(n => n.remove());
    bar.hidden = true; guideV.hidden = guideH.hidden = true;
    apply();
  }
  function done() { set(editing.draft); end(); Store.save(); toast(t('layoutSaved')); }
  function cancel() { end(); }
  function reset() { set(emptyLayout()); if (editing) end(); else apply(); Store.save(); }

  $('#layout-done').addEventListener('click', done);
  $('#layout-cancel').addEventListener('click', cancel);
  $('#layout-reset').addEventListener('click', reset);

  /* keyboard: Esc cancels, Enter saves; arrows nudge the selected widget,
     + / − scale it, [ / ] change its width */
  document.addEventListener('keydown', e => {
    if (!editing) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return cancel(); }
    if (e.key === 'Enter') { e.preventDefault(); return done(); }
    if (!selected) return;
    const k = selected.dataset.widget, it = item(k, selected), step = e.shiftKey ? 2 : 0.25;
    const acts = {
      ArrowLeft: () => { it.x = round(Math.max(0, it.x - step)); },
      ArrowRight: () => { it.x = round(Math.min(100, it.x + step)); },
      ArrowUp: () => { it.y = round(Math.max(0, it.y - step)); },
      ArrowDown: () => { it.y = round(it.y + step); },
      '+': () => { it.s = round(clamp((it.s ?? 1) + 0.05, 0.4, 3)); },
      '=': () => { it.s = round(clamp((it.s ?? 1) + 0.05, 0.4, 3)); },
      '-': () => { it.s = round(clamp((it.s ?? 1) - 0.05, 0.4, 3)); },
      ']': () => { if (it.w) it.w = round(Math.min(100, it.w + 1)); },
      '[': () => { if (it.w) it.w = round(Math.max(MIN_W[k] || 10, it.w - 1)); },
    };
    if (!acts[e.key]) return;
    e.preventDefault(); e.stopImmediatePropagation();
    acts[e.key](); setVars(selected, it); fit();
  }, true);
  // pressing an empty area deselects (the page scrollbar does not count)
  document.addEventListener('pointerdown', e => {
    if (!editing || e.button !== 0 || e.clientX >= root.clientWidth) return;
    if (!e.target.closest('.widget__edit, #layout-bar')) { select(null); document.activeElement?.blur(); }
  }, true);
  // while editing, nothing on the page reacts to clicks
  document.addEventListener('click', e => { if (editing && !e.target.closest('#layout-bar, .widget__eye')) { e.preventDefault(); e.stopPropagation(); } }, true);

  return { apply, fit, startEdit, reset, get, set, get editing() { return !!editing; } };
})();

/* ── profile photo ── */
function renderAvatar() {
  const a = S().prefs.avatar, w = $('.widget--avatar'), btn = $('#avatar-btn');
  w.hidden = !a.on;
  document.documentElement.dataset.avatarPos = a.pos;
  const name = S().profile.name.trim();
  btn.innerHTML = a.img ? `<img src="${a.img}" alt="" />` : `<span>${escapeHtml((name || '?').charAt(0).toUpperCase())}</span>`;
  btn.title = name || t('avatarShow');
}
