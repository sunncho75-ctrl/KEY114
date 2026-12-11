/* KEY114 서비스 워커 (설치형 앱)
 * · 감싸기 페이지(이 저장소)의 파일만 맡음. 구글 앱스 스크립트 화면 · 데이터는 절대 저장하지 않음 (항상 최신 서버 자료)
 * · 감싸기 HTML · config.js(배포 주소): 인터넷 먼저 → 끊겼을 때만 저장본 (주소가 바뀌어도 옛 화면에 갇히지 않게)
 * · 아이콘 · manifest: 저장본 먼저 (바로 뜸)
 * · 버전을 올리면 옛 저장본을 지움 → 업데이트 뒤 옛 캐시로 인한 오류 방지
 * · v2: 빠른 접수 전용 앱(q 폴더) 추가 · 페이지마다 따로 저장 */
try { importScripts('/KEY114/push-sw.js'); } catch (e) {}   // v16.4.7 푸시 알림 받기 (KEY114 저장소의 공통 파일)
const VER = 'k114-shell-v5';
const SHELL = ['./', './config.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png',
  './q/', './q/manifest.json', './q/icons/icon-192.png', './q/icons/icon-512.png', './q/icons/icon-maskable-512.png', './q/icons/apple-touch-icon.png', './q/icons/favicon-64.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('k114-shell-') && k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;          // 구글 서버 등 다른 주소는 손대지 않음
  const page = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (page || /\/(config|push)\.js$/.test(url.pathname)) {                                  // 감싸기 HTML · 배포 주소: 인터넷 먼저
    const key = url.origin + url.pathname.replace(/index\.html$/, '');               // 기사용(/KEY114/) · 빠른 접수(/KEY114/q/) 따로 저장
    // v16.4.2 빠르게: 저장본이 있으면 바로 보여 주고, 뒤에서 새 파일을 받아 다음 번에 씀 (예전: 매번 인터넷을 기다림 → 앱 열기가 느려짐)
    const net = fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(key, cp)); } return r; }).catch(() => null);
    e.respondWith(caches.match(key).then(hit => { if (hit) { e.waitUntil(net); return hit; } return net.then(r => (r && r.ok) ? r : caches.match(key).then(h => h || r || Response.error())); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {   // 아이콘 · manifest: 저장본 먼저
    if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); } return r; })));
});
