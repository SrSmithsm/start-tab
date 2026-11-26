/* wallpaper.js — image or video behind the page, from a file or a direct link.
   Files go to IndexedDB (localStorage only holds a few MB; videos are bigger).
   The backup JSON does not include the file itself, only the settings. */

const Wallpaper = (() => {
  const layer = document.getElementById('wallpaper');
  let objectUrl = null, media = null;

  /* ── tiny IndexedDB helper: one store, one key ── */
  function db() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('starttab', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('files', mode), req = fn(t.objectStore('files'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  }
  const saveFile = file => tx('readwrite', s => s.put(file, 'wallpaper'));
  const loadFile = () => tx('readonly', s => s.get('wallpaper'));
  const deleteFile = () => tx('readwrite', s => s.delete('wallpaper'));

  function kindOf(nameOrType) {
    return /^video\/|\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(nameOrType) ? 'video' : 'image';
  }

  /* YouTube links are recognised only to explain that they cannot be used */
  function youTubeId(url) {
    try {
      const u = new URL(url), host = u.hostname.replace(/^(www|m|music)\./, '');
      if (host === 'youtu.be') return u.pathname.slice(1, 12) || null;
      if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (u.searchParams.get('v')) return u.searchParams.get('v').slice(0, 11);
        const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/);
        return m ? m[2] : null;
      }
    } catch {}
    return null;
  }

  /* Before saving a link, load it for real: first as an image, then as a video.
     Most "broken" links are pages (Pinterest, Google Images, Drive), not files. */
  function probe(url, timeout = 10000) {
    const tryImage = () => new Promise((res, rej) => {
      const i = new Image(); const to = setTimeout(() => { i.src = ''; rej(); }, timeout);
      i.onload = () => { clearTimeout(to); i.naturalWidth ? res('image') : rej(); };
      i.onerror = () => { clearTimeout(to); rej(); };
      i.referrerPolicy = 'no-referrer'; i.src = url;
    });
    const tryVideo = () => new Promise((res, rej) => {
      const v = document.createElement('video'); const to = setTimeout(() => { v.removeAttribute('src'); v.load(); rej(); }, timeout);
      v.muted = true; v.preload = 'metadata';
      v.onloadedmetadata = () => { clearTimeout(to); v.videoWidth ? res('video') : rej(); v.removeAttribute('src'); v.load(); };
      v.onerror = () => { clearTimeout(to); rej(); };
      v.src = url;
    });
    const looksVideo = /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(url);
    const [first, second] = looksVideo ? [tryVideo, tryImage] : [tryImage, tryVideo];
    return first().catch(second).catch(() => null);
  }

  function clear() {
    layer.hidden = true; layer.innerHTML = ''; media = null; layer.dataset.src = '';
    document.documentElement.dataset.wallpaper = 'off';
    if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
  }

  function show(src, kind) {
    layer.innerHTML = '';
    if (kind === 'video') {
      media = document.createElement('video');
      Object.assign(media, { src, muted: true, loop: true, autoplay: true, playsInline: true });
      media.setAttribute('muted', ''); media.setAttribute('playsinline', '');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) media.autoplay = false;
    } else {
      media = new Image(); media.src = src; media.alt = ''; media.decoding = 'async';
    }
    media.addEventListener('error', () => { toast(t('wpLoadFail')); });
    layer.appendChild(media);
    layer.hidden = false;
    document.documentElement.dataset.wallpaper = 'on';
  }

  /* video pauses while the tab is hidden, so it costs nothing in the background */
  document.addEventListener('visibilitychange', () => {
    if (!media || media.tagName !== 'VIDEO') return;
    document.hidden ? media.pause() : media.play().catch(() => {});
  });

  return {
    kindOf, saveFile, deleteFile, youTubeId, probe,
    async apply(wp) {
      layer.style.setProperty('--wp-dim', (wp.dim ?? 30) + '%');
      layer.style.setProperty('--wp-blur', (wp.blur ?? 0) + 'px');
      if (wp.mode === 'none') return clear();
      if (wp.mode === 'url') {
        if (!wp.url) return clear();
        if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
        if (layer.dataset.src !== wp.url) { show(wp.url, wp.kind); layer.dataset.src = wp.url; }
        return;
      }
      // mode === 'file'
      if (layer.dataset.src === 'file:' + wp.name && objectUrl) return; // already showing
      const file = await loadFile().catch(() => null);
      if (!file) return clear();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      show(objectUrl, wp.kind);
      layer.dataset.src = 'file:' + wp.name;
    },
    forget() { layer.dataset.src = ''; },
  };
})();
