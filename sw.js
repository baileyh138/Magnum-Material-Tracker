/* The app's service worker. It does two things and nothing else:
   1. Keeps a copy of the app's own files on the phone, so the app opens with no service.
      With service, every file still comes from the network first, so a new version is never hidden behind the copy.
   2. Where the phone allows it (Android), sends changes that are waiting once service is back, even with the app closed. */
'use strict';

const SHELL = 'mm-shell-';
const META = 'mm-shell-meta';
const HERE = new URL('./', self.location.href).href;      // the folder the app lives in

// For the sending in (2): the phone's storage and the database address. A browser only lets these load here, at the top.
try { importScripts('outbox.js'); } catch (e) { /* the app still opens offline without it */ }
try { self.window = self; importScripts('config.js'); } catch (e) { /* same */ }

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', ev => { ev.waitUntil(self.clients.claim()); });

async function currentName() {
  try {
    const meta = await caches.open(META);
    const hit = await meta.match(HERE + '__current');
    return hit ? await hit.text() : '';
  } catch (e) {
    return '';
  }
}

/* The page says which version it is and which files it loaded. They are all fetched into a new copy, and the new
   copy takes over only when every one of the app's own files made it. Until then the earlier copy stays in use. */
async function saveShell(version, urls, extra) {
  const name = SHELL + version;
  if ((await currentName()) === name && (await caches.has(name))) return;
  const cache = await caches.open(name);
  // own: the page and its scripts, which the app cannot open without. other: pictures, fonts and the two libraries.
  const own = [], other = [];
  const sort = (list, must) => {
    for (const u of list) {
      let url;
      try { url = new URL(u, HERE); } catch (e) { continue; }
      if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') continue;
      (must && url.origin === self.location.origin ? own : other).push(url.href);
    }
  };
  sort(urls, true);
  sort(extra || [], false);
  try {
    await Promise.all(own.map(async href => {
      const res = await fetch(href, { cache: 'reload', credentials: 'omit' });
      if (!res.ok) throw new Error('not saved: ' + href);
      await cache.put(href, res);
    }));
  } catch (e) {
    await caches.delete(name);
    return;
  }
  // The app runs without these, so a miss here does not stop the copy.
  await Promise.all(other.filter(href => own.indexOf(href) < 0).map(async href => {
    try {
      const res = await fetch(href, { mode: 'cors', credentials: 'omit', cache: 'reload' });
      if (res.ok) await cache.put(href, res);
    } catch (e) { /* tried */ }
  }));
  const meta = await caches.open(META);
  await meta.put(HERE + '__current', new Response(name));
  for (const k of await caches.keys()) if (k.indexOf(SHELL) === 0 && k !== name && k !== META) await caches.delete(k);
}

self.addEventListener('message', ev => {
  const d = ev.data || {};
  if (d.type === 'shell' && typeof d.version === 'string' && /^[\w.-]{1,40}$/.test(d.version) && Array.isArray(d.urls)) {
    ev.waitUntil(saveShell(d.version, d.urls.slice(0, 40), Array.isArray(d.extra) ? d.extra.slice(0, 200) : []).catch(() => {}));
  }
});

async function fromCopy(req) {
  const name = await currentName();
  if (!name) return null;
  const cache = await caches.open(name);
  let hit = await cache.match(req, { ignoreVary: true });
  if (!hit && req.mode === 'navigate') hit = (await cache.match(HERE + 'index.html', { ignoreVary: true })) || (await cache.match(HERE, { ignoreVary: true }));
  if (!hit) {
    // One of the app's own files asked for by version (app.js?v=...) is only answered from a copy of that version.
    // An older script under a newer page would be a page that half works.
    let v = '';
    try { v = new URL(req.url).searchParams.get('v') || ''; } catch (e) { v = ''; }
    if (v && req.mode !== 'navigate' && name !== SHELL + v) return null;
    hit = await cache.match(req, { ignoreSearch: true, ignoreVary: true });
  }
  return hit || null;
}

// The network first. The copy only when the network fails, or is so slow that the phone as good as has none.
async function networkThenCopy(req) {
  let timer = 0;
  const net = fetch(req);
  net.catch(() => {});
  const slow = new Promise(res => { timer = setTimeout(() => res('slow'), req.mode === 'navigate' ? 4000 : 6000); });
  try {
    const first = await Promise.race([net, slow]);
    if (first !== 'slow') return first;
    const hit = await fromCopy(req);
    return hit || net;
  } catch (e) {
    const hit = await fromCopy(req);
    if (hit) return hit;
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (/\.supabase\.co$/i.test(url.hostname)) return;                                        // the data: never from a copy
  if (url.origin === self.location.origin && /\/(version\.json|sw\.js)$/.test(url.pathname)) return;     // always fresh
  ev.respondWith(networkThenCopy(req));
});

/* Background sync (Android). When service returns and no copy of the app is open, send what is waiting.
   An open app does its own sending, so it is only told to. */
async function sendWaiting() {
  const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (open.length) { for (const c of open) c.postMessage({ type: 'flush' }); return; }
  const cfg = self.MM_CONFIG || {};
  const store = self.MMStore;
  if (!store || !store.available() || typeof cfg.url !== 'string' || typeof cfg.key !== 'string') return;
  const who = await store.get('session');
  if (!who || !who.token || !who.uid) return;
  const out = await store.flush({
    uid: who.uid,
    send: (fn, args) => store.rpc(cfg, fn, Object.assign({ p_token: who.token }, args))
  });
  if (out && out.offline) throw new Error('still no service');       // the phone tries again later
}
self.addEventListener('sync', ev => {
  if (ev.tag === 'mm-out') ev.waitUntil(sendWaiting());
});
