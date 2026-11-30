/* ハタボ（ホーム画面のウェブアプリ）の通知係：伝言が届いたら通知とアイコンの数字。押したら伝言をひらく */
'use strict';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(d.title || 'ハタボ', {
    body: d.body || '伝言が届いています',
    icon: 'https://www.hatha-lab.com/icon-192.png',
    tag: d.tag || 'inbox',
    renotify: true,
    data: { url: d.url || '', page: d.page || 'inbox', from: d.from || '', callUrl: d.callUrl || '', grok: !!d.grok },
    // 11/23 電話：音を消さない（silent:false）・押すまで出しっぱなし・同じ tag でも鳴らしなおす。
    // iPhone（ホーム画面に置いたハタボ）は、ふつうの通知音が1回鳴るだけ（着信音のように鳴り続ける・ふるえる指定は iOS が無視する）。
    // LINEのミニアプリだけを使っている人には、この通知は届かない（ウェブの通知は、ホーム画面に置いたハタボだけ）
    silent: false,
    vibrate: d.tag === 'call' ? [400, 200, 400, 200, 400] : undefined,
    requireInteraction: d.tag === 'call'
  })];
  const nav = self.navigator;
  if (typeof d.badge === 'number' && nav && nav.setAppBadge) jobs.push(d.badge > 0 ? nav.setAppBadge(d.badge) : nav.clearAppBadge());
  e.waitUntil(Promise.all(jobs).catch(() => {}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const scope = self.registration.scope, d = e.notification.data || {};
  if (d.grok) {   // 11/30 HATHABO（grok.html）：開いている grok.html があれば、その中で相手の部屋（電話なら着信）を開く。なければ開く
    const u = String((d.tag === 'call' || /ring=1/.test(d.callUrl)) && d.callUrl ? d.callUrl : d.url || scope + 'grok.html');
    return e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) if (/grok\.html/.test(c.url)) { c.postMessage({ type: 'grokopen', url: u }); return c.focus(); }
      return self.clients.openWindow(u.startsWith(scope) ? u : scope + 'grok.html');
    }));
  }
  const url = String(d.url || '').startsWith(scope) ? d.url : scope + '?page=' + (d.page || 'inbox');
  if (d.callUrl && String(d.callUrl).startsWith(scope)) {   // 電話：開いているハタボがあれば、その中で出る。なければ電話の画面を開く
    return e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) if (c.url.startsWith(scope)) { c.postMessage({ type: 'call', url: d.callUrl }); return c.focus(); }
      return self.clients.openWindow(d.callUrl);
    }));
  }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (c.url.startsWith(scope)) { c.postMessage({ type: 'open', page: d.page || 'inbox', from: d.from || '' }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
