/* KEY114 v16.5.0 푸시 알림 (감싸기 페이지 공통 · 기사 KEY114 · 관리자 KEY114A · 빠른 접수 KEY114Q 앱이 함께 씀)
 * · 앱 화면(구글 서버)이 「알림 받을 사람」이라고 알려 오면 → 알림 허용을 묻고(🔔 띠) → Firebase 등록 → 등록 정보를 앱 화면에 돌려줌 (앱 화면이 서버에 저장)
 * · Firebase 프로그램은 화면이 다 뜬 뒤, 알림을 켠 휴대폰에서만 불러옴 → 앱 여는 속도에 영향 없음
 * · 「나중에」를 누르면 7일 동안 안 물어봄 · 주소 뒤에 ?push=1 을 붙이면 바로 다시 물어봄 */
(function () {
  var CFG = { apiKey: 'AIzaSyBGfFh4lEDfiPLaP-gccjJRSe-H9lGi0-w', authDomain: 'key114-push.firebaseapp.com', projectId: 'key114-push',
    storageBucket: 'key114-push.firebasestorage.app', messagingSenderId: '548951219470', appId: '1:548951219470:web:25f37f1dee7c14c904cb5f' };
  // v16.4.7b 앱마다 Firebase 앱을 따로 (같은 휴대폰에 기사 · 관리자 · 빠른 접수 앱이 같이 있어도 알림 등록이 서로 지워지지 않게)
  var APP_IDS = { '': '1:548951219470:web:25f37f1dee7c14c904cb5f', a: '1:548951219470:web:3f571a284833c62504cb5f', q: '1:548951219470:web:dec0ac3a864acddd04cb5f' };
  var VAPID = 'BP3raWcgdhOp5z76GKwqsvgtojqymN7a6RWmWfG8hLwaapBS24fBE7qU8kcm8sUZlzx_M2Eo49RUzYmMmQaaJFc';
  var FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var ok = ('serviceWorker' in navigator) && ('Notification' in window) && ('PushManager' in window);   // 아이폰은 「홈 화면에 추가」로 설치한 앱에서만 true
  var FIXED = window.K114_FIXED || '', PX = 'k114pushX' + FIXED.replace(/\W/g, '');
  var KIND = /a=1/.test(FIXED) ? 'a' : /q=1/.test(FIXED) ? 'q' : '';
  var OFFK = 'k114pushOff' + KIND;   // v16.5.0 「내 알림」에서 끈 휴대폰 (다시 켤 때까지 등록하지 않음)
  CFG.appId = APP_IDS[KIND];
  var appWin = null, appOrigin = '*', who = '', fbP = null, msg = null, busy = false;
  function lsG(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsS(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function okO(o) { return /^https:\/\/([\w-]+\.)*(googleusercontent\.com|script\.google\.com)$/.test(o); }
  function loadFb() {
    if (fbP) return fbP;
    fbP = new Promise(function (res, rej) {
      if (window.firebase && firebase.messaging) return res();
      function add(src, cb) { var s = document.createElement('script'); s.src = src; s.onload = cb; s.onerror = function () { fbP = null; rej(new Error('Firebase를 불러오지 못함')); }; document.head.appendChild(s); }
      add(FB + 'firebase-app-compat.js', function () { add(FB + 'firebase-messaging-compat.js', res); });
    });
    return fbP;
  }
  function swReady() {   // 감싸기 페이지가 서비스 워커를 3초 뒤에 등록하므로, 아직이면 여기서 등록
    return navigator.serviceWorker.getRegistration().then(function (r) { return r || navigator.serviceWorker.register(window.K114_SW || 'sw.js'); })
      .then(function () { return navigator.serviceWorker.ready; });
  }
  function show(d) { swReady().then(function (reg) { reg.showNotification(d.title || 'KEY114', { body: d.body || '', icon: 'icons/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag && d.silent !== '1', silent: d.silent === '1', data: { q: d.q || '' } }); }); }
  function token() {
    return loadFb().then(function () {
      var app = null; try { app = firebase.app('k114' + KIND); } catch (e) { app = firebase.initializeApp(CFG, 'k114' + KIND); }
      if (!msg) { msg = firebase.messaging(app); msg.onMessage(function (p) { show((p && p.data) || {}); }); }   // 앱을 보고 있을 때 온 알림도 띄움
      return swReady();
    }).then(function (reg) { return msg.getToken({ vapidKey: VAPID, serviceWorkerRegistration: reg }); });
  }
  // v16.4.8 앱 화면에 이 휴대폰의 알림 상태를 알려 줌 → 기사 머리글 「알림 켜짐 · 알림 켜기 · 앱 설치」
  var lastErr = '';
  function state(s, err) { if (appWin) try { appWin.postMessage({ k114pushState: s, perm: ('Notification' in window) ? Notification.permission : 'none', err: String(err || (s === 'err' ? lastErr : '') || '').slice(0, 200) }, appOrigin); } catch (e) {} }   // v16.4.9 허용 상태 · 오류 내용도 같이 (원인 확인용)
  function run() {
    if (busy) return; busy = true;
    token().then(function (t) { busy = false; if (t && appWin) try { appWin.postMessage({ k114push: t }, appOrigin); } catch (e) {} state(t ? 'on' : 'err'); })
      .catch(function (e) { busy = false; lastErr = (e && (e.code || '') + ' ' + (e.message || e)) || '알 수 없는 오류'; state('err', lastErr); try { console.warn('KEY114 알림 등록 실패', e); } catch (_) {} });
  }
  // 알림 허용 묻기 (띠의 「알림 켜기」 · 앱 머리글의 「알림 켜기」 공통) · 4초 안에 허용 창 답이 없으면 설정 방법 안내
  function ask(after) {
    var fin = false, done = function (p) { if (fin) return; fin = true; clearTimeout(tm); after && after();
      if (p === 'granted') run(); else if (p === 'denied') { state('blocked'); help(); } else { state('off'); lsS(PX, String(Date.now() + 7 * 864e5)); } };
    var tm = setTimeout(function () { if (fin) return; if (Notification.permission === 'granted') return done('granted'); fin = true; after && after(); state(Notification.permission === 'denied' ? 'blocked' : 'off'); help(); }, 4000);
    try { var r = Notification.requestPermission(); if (r && r.then) r.then(done, function () { done('default'); }); }
    catch (e) { try { Notification.requestPermission(done); } catch (_) { done('default'); } }
  }
  function bar() {
    if (document.getElementById('pb') || Notification.permission !== 'default') return;
    var ib = document.getElementById('ib'); if (ib && /\bon\b/.test(ib.className)) return;   // 앱 설치 띠가 떠 있으면 이번엔 안 띄움 (겹치지 않게)
    var b = document.createElement('div'); b.id = 'pb';
    b.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:11;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;background:#fff;color:#0f2a5c;border:2px solid #f7c948;border-radius:14px;box-shadow:0 8px 28px #0007;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    var t = who === 'drv' ? '출동요청을 알림으로 바로 받으세요' : '새 콜 · 바통 터치를 알림으로 받으세요';
    b.innerHTML = '<div style="font-size:26px;line-height:1">🔔</div><div style="flex:1;font-size:14px;font-weight:700;line-height:1.35">' + t
      + '<small style="display:block;font-weight:500;opacity:.8;font-size:12px">문자보다 빨라요 · 고객 번호는 알림에 안 보여요</small></div>'
      + '<button id="pbGo" style="border:0;background:#f7c948;color:#0f2a5c;font-weight:800;font-size:14px;border-radius:10px;padding:9px 12px;white-space:nowrap">알림 켜기</button>'
      + '<button id="pbX" aria-label="나중에" style="border:0;background:none;color:#64748b;font-size:20px;padding:4px 6px">✕</button>';
    document.body.appendChild(b);
    document.getElementById('pbGo').onclick = function () {
      this.textContent = '확인 중…'; this.disabled = true;
      ask(function () { if (b.parentNode) b.parentNode.removeChild(b); });
    };
    document.getElementById('pbX').onclick = function () { if (b.parentNode) b.parentNode.removeChild(b); lsS(PX, String(Date.now() + 7 * 864e5)); };
  }
  // 허용 창이 안 뜨거나 막혀 있을 때: 휴대폰 설정에서 켜는 방법
  function help() {
    if (document.getElementById('ph')) return;
    var isI = /iphone|ipad|ipod/i.test(navigator.userAgent), h = document.createElement('div'); h.id = 'ph';
    h.style.cssText = 'position:fixed;inset:0;z-index:12;background:#0f172acc;display:flex;align-items:flex-end;justify-content:center;font-family:-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    h.innerHTML = '<div style="background:#fff;color:#0f172a;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom))">'
      + '<h3 style="margin:0 0 10px;font-size:19px">🔔 알림을 켜 주세요</h3><p style="margin:0 0 8px;font-size:14px;color:#475569">허용 창이 뜨지 않았어요. 휴대폰 설정에서 직접 켜면 됩니다.</p>'
      + (isI ? '<ol style="margin:0;padding-left:22px;font-size:16px;line-height:1.9"><li>아이폰 <b>설정</b> → <b>알림</b></li><li>목록에서 <b>KEY114</b>를 누르세요</li><li><b>「알림 허용」</b>을 켜면 끝!</li></ol>'
        : '<ol style="margin:0;padding-left:22px;font-size:16px;line-height:1.9"><li>휴대폰 <b>설정</b> → <b>애플리케이션</b></li><li>목록에서 <b>KEY114</b>(앱이 없으면 <b>Chrome</b>)을 누르세요</li><li><b>알림</b> → <b>「알림 허용」</b>을 켜면 끝!</li></ol>')
      + '<p style="margin:10px 0 0;font-size:13px;color:#64748b">켜고 이 앱으로 돌아오면 자동으로 등록돼요.</p>'
      + '<button id="phOk" style="margin-top:14px;width:100%;border:0;background:#0f2a5c;color:#fff;font-weight:800;font-size:16px;border-radius:12px;padding:13px">알겠어요</button></div>';
    document.body.appendChild(h);
    document.getElementById('phOk').onclick = function () { if (h.parentNode) h.parentNode.removeChild(h); lsS(PX, String(Date.now() + 7 * 864e5)); };
  }
  // 설정에서 알림을 켜고 앱으로 돌아오면 바로 등록
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && ok && appWin && Notification.permission === 'granted' && lsG(OFFK) !== '1') { var pb = document.getElementById('pb'), ph = document.getElementById('ph'); if (pb) pb.parentNode.removeChild(pb); if (ph) ph.parentNode.removeChild(ph); run(); }
  });
  window.addEventListener('message', function (e) {
    if (!e.data || !okO(e.origin)) return;
    if (e.data.k114installAsk) { var g = document.getElementById('ibGo'); if (g) g.click(); return; }   // v16.4.8 머리글 「앱 설치」 → 설치 (또는 설치 방법 안내)
    if (e.data.k114pushOffAsk) { appWin = e.source; appOrigin = e.origin; lsS(OFFK, '1');   // v16.5.0 「내 알림」 스위치 끄기 → 서버 등록에서 뺌
      if (ok && Notification.permission === 'granted') token().then(function (t) { if (t && appWin) try { appWin.postMessage({ k114pushOff: t }, appOrigin); } catch (x) {} }).catch(function () {});
      return state('mute'); }
    if (e.data.k114pushAsk) { appWin = e.source; appOrigin = e.origin; if (!ok) return state('app');   // v16.4.8 머리글 「알림 켜기」
      try { localStorage.removeItem(OFFK); } catch (x) {}
      var pb = document.getElementById('pb'); if (pb) pb.parentNode.removeChild(pb);
      if (Notification.permission === 'granted') return run(); if (Notification.permission === 'denied') { state('blocked'); return help(); }
      return ask(); }
    if (!e.data.k114pushCtx) return;
    appWin = e.source; appOrigin = e.origin; who = String(e.data.k114pushCtx);
    if (!ok) return state('app');   // 아이폰 사파리 등: 홈 화면에 설치한 앱에서만 알림
    // v16.4.7c 휴대폰은 설치한 앱에서만 알림 등록 (문자 링크로 열린 삼성 인터넷 · 크롬 화면에서는 버튼이 안 먹거나 알림이 브라우저 이름으로 와서 헷갈림 → 거기선 앱 설치 띠만)
    var mob = /android|iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var inApp = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (mob && !inApp) return state('app');
    var p = Notification.permission;
    if (p === 'granted') return lsG(OFFK) === '1' ? state('mute') : run();   // 이미 허용: 조용히 등록 정보만 새로 고침 · 「내 알림」에서 껐으면 꺼짐 그대로
    if (p === 'denied') return state('blocked');   // 막아 둔 휴대폰은 묻지 않음 (휴대폰 설정에서 직접 풀어야 함)
    state('off');
    if (Number(lsG(PX) || 0) > Date.now() && !/[?&]push=1/.test(location.search)) return;
    setTimeout(bar, 2500);
  });
})();
