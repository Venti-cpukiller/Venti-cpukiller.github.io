/* 管理台 Service Worker：网络优先（外壳仅离线兜底） */
// 版本号只影响「离线兜底外壳」，改了 SHELL 内容必须跟着改版本号，
// 否则旧缓存里的旧外壳会一直被沿用（第 3 次踩这个坑了）
const CACHE = 'app-shell-v3';
const SHELL = ['/app/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// 导航请求：网络优先（保证拿到最新页面），离线时回落到缓存外壳；
// 其余请求直连（上传/JSON API 不走缓存）
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === '/app/' && e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/app/')));
  }
});
