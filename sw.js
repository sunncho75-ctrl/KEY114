/* KEY114 서비스 워커 (설치형 앱)
 * · 감싸기 페이지(이 저장소)의 파일만 맡음. 구글 앱스 스크립트 화면 · 데이터는 절대 저장하지 않음 (항상 최신 서버 자료)
 * · 감싸기 HTML · config.js(배포 주소): 저장본이 있으면 바로 보여 주고, 뒤에서 새 파일을 받아 다음 번에 씀
 * · 아이콘 · manifest: 저장본 먼저 (바로 뜸)
 * · 버전을 올리면 옛 저장본을 지움 → 업데이트 뒤 옛 캐시로 인한 오류 방지
 * · v2: 빠른 접수 전용 앱(q 폴더) 추가 · 페이지마다 따로 저장
 * · v16.5.5 (v6) GitHub에 파일을 올리는 1~2분 동안 「404 File not found」가 앱에 그대로 뜨던 문제
 *     - GitHub가 오류로 답하면 영어 404 대신 「화면을 다시 불러오는 중이에요」 → 3초마다 저절로 다시 시도
 *     - 오류 응답은 절대 저장하지 않음 · 저장본 만들 때 파일 하나가 실패해도 나머지는 지킴 (예전: 하나만 실패해도 업데이트 전체가 멈춤)
 *     - 새로 받지 못한 파일은 옛 저장본에서 옮겨 와 저장본이 비지 않게 함 */
try { importScripts('/KEY114/push-sw.js'); } catch (e) {}   // v16.4.7 푸시 알림 받기 (KEY114 저장소의 공통 파일)
const VER = 'k114-shell-v6';
const SHELL = ['./', './config.js', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-64.png',
  './q/', './q/manifest.json', './q/icons/icon-192.png', './q/icons/icon-512.png', './q/icons/icon-maskable-512.png', './q/icons/apple-touch-icon.png', './q/icons/favicon-64.png'];

/* 리디렉션을 거친 응답은 화면 열기에 그대로 쓰면 오류가 나는 휴대폰이 있어 깨끗한 응답으로 바꿈 */
function clean_(r) { return (r && r.redirected) ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r); }

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => Promise.all(SHELL.map(p => {
    const u = new URL(p, self.registration.scope).href;
    return fetch(u, { cache: 'no-store' }).then(r => {
      if (!r.ok) throw new Error(r.status);
      return clean_(r).then(x => c.put(u, x));
    }).catch(() => caches.match(u).then(old => old ? c.put(u, old) : null));   // 못 받으면 옛 저장본을 옮겨 둠 (없으면 건너뜀)
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('k114-shell-') && k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* GitHub 오류 대신 보여 줄 화면 · 3초마다 저절로 다시 시도 */
function retryPage_() {
  const html = '<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<meta name="theme-color" content="#0f2a5c"><title>전국24시 KEY114</title><style>'
    + 'html,body{margin:0;height:100%;background:#0f2a5c;color:#fff;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif}'
    + '.w{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;box-sizing:border-box}'
    + '.lg{width:72px;height:72px;border-radius:18px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:34px;margin-bottom:16px}'
    + '.nm{font-size:20px;font-weight:800;margin-bottom:26px}.nm b{color:#f7c948}'
    + '.sp{width:38px;height:38px;border:4px solid #ffffff33;border-top-color:#f7c948;border-radius:50%;animation:r 1s linear infinite;margin-bottom:18px}@keyframes r{to{transform:rotate(360deg)}}'
    + '.t{font-size:17px;font-weight:700;margin:0 0 8px}.s{font-size:14px;color:#dbe4f5;line-height:1.6;margin:0 0 22px}'
    + 'button{border:0;background:#f7c948;color:#0f2a5c;font-weight:800;font-size:16px;border-radius:12px;padding:13px 24px}'
    + '.c{font-size:12.5px;color:#dbe4f5;opacity:.75;margin-top:16px}</style></head><body><div class="w">'
    + '<div class="lg">🔑</div><div class="nm">전국24시 <b>KEY114</b></div><div class="sp"></div>'
    + '<p class="t">화면을 다시 불러오는 중이에요</p><p class="s">잠깐 연결이 고르지 않아요.<br>저절로 다시 열어 드릴게요.</p>'
    + '<button onclick="go()">↻ 지금 다시 열기</button><div class="c" id="c"></div></div><script>'
    + 'var n=1;try{n=(+sessionStorage.getItem("k114retry")||0)+1;sessionStorage.setItem("k114retry",n)}catch(e){}'
    + 'var w=n>20?10:3;document.getElementById("c").textContent=w+"초 뒤 자동으로 다시 시도 · "+n+"번째";'
    + 'function go(){location.reload()}setTimeout(go,w*1000);'
    + '</script></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;          // 구글 서버 등 다른 주소는 손대지 않음
  const nav = req.mode === 'navigate', page = nav || /\/(index\.html)?$/.test(url.pathname);
  if (page || /\/(config|push)\.js$/.test(url.pathname)) {                                  // 감싸기 HTML · 배포 주소
    const key = url.origin + url.pathname.replace(/index\.html$/, '');               // 기사용(/KEY114/) · 빠른 접수(/KEY114/q/) 따로 저장
    const net = fetch(url.href, { cache: 'no-store', credentials: 'same-origin' }).then(clean_).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(key, cp)); }   // 정상 응답만 저장 (404 · 오류는 절대 저장 안 함)
      return r;
    }).catch(() => null);
    e.respondWith(caches.match(key).then(hit => {
      if (hit) { e.waitUntil(net); return hit; }                                       // 저장본이 있으면 바로
      return net.then(r => {
        if (r && r.ok) return r;
        if (!nav) return r || Response.error();
        const home = self.registration.scope;                                          // 잘못된 주소(잘린 링크 등) → 기사 화면 첫 주소로
        if (r && r.status === 404 && url.href.split(/[?#]/)[0] !== home && !/\/q\/$/.test(url.pathname)) return Response.redirect(home + url.search, 302);
        return retryPage_();                                                           // v16.5.5 저장본도 없고 GitHub도 오류 → 다시 시도 화면
      });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {   // 아이콘 · manifest: 저장본 먼저
    if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); } return r; })));
});
