/* icons.js — category icons, category colors and accent colors.
   Icons are 24×24 line drawings (stroke = currentColor), drawn for this
   project in the spirit of Lucide/Feather (ISC/MIT), so they share one
   stroke weight and corner style with the rest of the interface. */

const ICONS = {
  folder:    '<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>',
  film:      '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4.5-2.5z"/>',
  book:      '<path d="M12 6.5C10.5 5.2 8 4.5 4 4.5v13c4 0 6.5.7 8 2 1.5-1.3 4-2 8-2v-13c-4 0-6.5.7-8 2zM12 6.5v13"/>',
  cap:       '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c1.5 1.3 3.3 2 5.5 2s4-.7 5.5-2v-4.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/>',
  code:      '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  terminal:  '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15H17"/>',
  sparkle:   '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18.5 15v5M16 17.5h5"/>',
  wrench:    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
  gamepad:   '<path d="M7 8h10a4 4 0 0 1 4 4v1.5a3.5 3.5 0 0 1-6.3 2.1L14 14.5h-4l-.7 1.1A3.5 3.5 0 0 1 3 13.5V12a4 4 0 0 1 4-4z"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="15.5" cy="11" r=".6"/><circle cx="17" cy="13" r=".6"/>',
  music:     '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  camera:    '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7 10 4.5h4L15.5 7"/><circle cx="12" cy="13.5" r="3.5"/>',
  mail:      '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/>',
  chat:      '<path d="M4 5.5h16v11H9l-5 4z"/>',
  users:     '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 19.5c.8-3.2 3.1-5 6-5s5.2 1.8 6 5M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.8c1.7.7 2.9 2.3 3.5 4.7"/>',
  news:      '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  pen:       '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/>',
  chart:     '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  wallet:    '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="15" r="1.2"/>',
  bag:       '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  globe:     '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  plane:     '<path d="M21 4 3 11l7 2.5L12.5 21z"/><path d="M10 13.5 21 4"/>',
  home:      '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  heart:     '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  leaf:      '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
  dumbbell:  '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  cloud:     '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-.5 8.5z"/>',
  star:      '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
};

/* UI glyphs (not offered as category icons) */
const UI_ICONS = {
  plus:     '<path d="M12 5v14M5 12h14"/>',
  back:     '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  search:   '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  dots:     '<circle cx="5.5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18.5" cy="12" r="1"/>',
  edit:     '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/>',
  trash:    '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  code:     ICONS.code,
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  check:    '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x:        '<path d="M6 6l12 12M18 6 6 18"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload:   '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
  lock:     '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  heart:    ICONS.heart,
  move:     '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  sound:    '<path d="M4 10v4h3.500l4.500 4V6l-4.500 4z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mute:     '<path d="M4 10v4h3.500l4.500 4V6l-4.500 4z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
  eye:      '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
};

function svg(name, size = 18, set) {
  const body = (set || ICONS)[name] || UI_ICONS[name] || ICONS.folder;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/* Category tints, defined by OKLCH hue + chroma so they look even across themes. */
const CAT_COLORS = {
  slate:  { h: 255, c: 0.025 },
  sand:   { h: 75,  c: 0.06 },
  amber:  { h: 70,  c: 0.14 },
  coral:  { h: 35,  c: 0.14 },
  rose:   { h: 10,  c: 0.13 },
  plum:   { h: 330, c: 0.11 },
  violet: { h: 290, c: 0.12 },
  blue:   { h: 250, c: 0.12 },
  teal:   { h: 195, c: 0.10 },
  green:  { h: 150, c: 0.11 },
  olive:  { h: 115, c: 0.09 },
};

/* Preset accents (key → css color). Custom accents are stored as hex. */
const ACCENTS = {
  amber:  'oklch(0.80 0.14 70)',
  coral:  'oklch(0.72 0.15 35)',
  rose:   'oklch(0.70 0.14 10)',
  violet: 'oklch(0.68 0.14 290)',
  blue:   'oklch(0.68 0.13 250)',
  teal:   'oklch(0.72 0.10 195)',
  green:  'oklch(0.74 0.12 150)',
  ink:    'oklch(0.55 0.01 260)',
};
const CUSTOM_COLOR_LIMIT = 3; // free plan

/* Icons whose first shape is closed: inside a chip it gets a soft fill (duotone look). */
const DUO_ICONS = new Set(['folder', 'film', 'cap', 'briefcase', 'terminal', 'sparkle', 'gamepad', 'camera', 'mail', 'chat', 'news', 'wallet', 'bag', 'globe', 'plane', 'heart', 'leaf', 'cloud', 'star', 'pen', 'home']);
