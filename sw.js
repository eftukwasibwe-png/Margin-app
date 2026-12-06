// The Margin service worker: app shell cache-first, editions network-first with offline fallback.
const SHELL = 'margin-shell-v17', DATA = 'margin-data-v1', META = 'margin-meta-v1';
const SHELL_FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192-v3.png', 'icons/icon-512-v3.png', 'icons/maskable-512-v3.png', 'icons/apple-touch-icon-v3.png', 'icons/logo.svg', 'icons/favicon-v3.svg', 'icons/favicon-32-v3.png', 'icons/badge-96.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![SHELL, DATA, META].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin && url.pathname.includes('/editions/')) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(DATA).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || new Response('{"offline":true}', {status: 503, headers: {'Content-Type': 'application/json'}}))));
    return;
  }
  // The app page itself: network first, so a new version shows on the very next open; cached copy when offline.
  if (url.origin === location.origin && (e.request.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(SHELL).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
    return;
  }
  if (url.origin === location.origin || url.host.endsWith('fonts.googleapis.com') || url.host.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(e.request).then(hit => {
      const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(SHELL).then(x => x.put(e.request, c)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});


/* ---------- notifications: the latest story from each section ---------- */
const clip = (t, n) => { t = String(t || '').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
async function latestEdition(){
  const ix = await fetch('editions/index.json', {cache: 'no-cache'}).then(r => r.json());
  const list = (ix.editions || []).filter(e => /^\d{4}-\d{2}-\d{2}$/.test(e?.date)).sort((a, b) => b.date.localeCompare(a.date));
  if (!list[0]) return null;
  const ed = await fetch('editions/' + list[0].date + '.json', {cache: 'no-cache'}).then(r => r.json());
  return {...ed, date: list[0].date};
}
function pickLatest(ed){
  const heads = (ed.headlines || []).filter(s => s && s.headline);
  const bubs = (ed.bubbling || []).filter(s => s && s.headline);
  const stories = (ed.stories || []).filter(s => s && s.headline);
  const newest = list => list.reduce((best, s, i) => { const k = (s.date || '') + String(i).padStart(3, '0'); return !best || k >= best.k ? {s, k} : best; }, null)?.s;
  const bub = bubs.reduce((best, s, i) => { const k = (s.momentum?.length ? s.momentum[s.momentum.length - 1].date : (s.date || '')) + String(i).padStart(3, '0'); return !best || k >= best.k ? {s, k} : best; }, null)?.s;
  return {head: heads[0], bub, margin: stories.length ? stories[stories.length - 1] : newest(stories)};
}
async function lastSeen(){ try { const r = await (await caches.open(META)).match('last-notified'); return r ? await r.text() : ''; } catch { return ''; } }
async function setSeen(v){ try { await (await caches.open(META)).put('last-notified', new Response(v)); } catch {} }
async function notifyLatest(force){
  if (self.Notification && Notification.permission !== 'granted') return 'no-permission';
  const ed = await latestEdition(); if (!ed) return 'no-edition';
  const {head, bub, margin} = pickLatest(ed);
  const key = ed.date + '|' + (ed.generatedAt || '') + '|' + [head, bub, margin].map(s => s?.id || s?.headline || '').join('|');
  if (!force && key === await lastSeen()) return 'nothing-new';
  const lines = [];
  if (head) lines.push('Headlines: ' + clip(head.headline, 90));
  if (bub) lines.push('Bubbling under: ' + clip(bub.headline, 90) + (bub.bigScore != null ? ' (' + bub.bigScore + '/5)' : ''));
  if (margin) lines.push('The Margin: ' + clip(margin.headline, 90));
  if (!lines.length) return 'empty';
  await self.registration.showNotification('The Margin · latest', {
    body: lines.join('\n'), icon: 'icons/icon-192-v3.png', badge: 'icons/badge-96.png',
    tag: 'margin-latest', renotify: true, timestamp: Date.now(), data: {url: './#e-' + ed.date}
  });
  await setSeen(key);
  return 'shown';
}
self.addEventListener('periodicsync', e => { if (e.tag === 'margin-latest') e.waitUntil(notifyLatest(false).catch(() => {})); });
self.addEventListener('message', e => {
  if (e.data?.type === 'notify-latest') e.waitUntil(notifyLatest(!!e.data.force).then(r => e.source?.postMessage({type: 'notify-result', result: r})).catch(err => e.source?.postMessage({type: 'notify-result', result: 'error ' + err})));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => { const w = ws.find(c => c.url.startsWith(self.registration.scope)); if (w) { w.navigate(url).catch(() => {}); return w.focus(); } return clients.openWindow(url); }));
});
