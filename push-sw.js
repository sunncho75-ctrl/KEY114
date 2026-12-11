/* KEY114 v16.5.0 푸시 알림 받기 (서비스 워커 공통 · 기사 KEY114 · 관리자 KEY114A · 빠른 접수 KEY114Q의 sw.js가 불러 씀)
 * · 앱이 꺼져 있어도 알림을 띄우고, 알림을 누르면 그 앱의 해당 화면(콜 링크 · 내 화면)을 엶 */
self.addEventListener('notificationclick', function (e) {
  var d = (e.notification && e.notification.data) || {};
  if (d.FCM_MSG) return;   // Firebase가 직접 띄운 알림은 Firebase가 처리
  e.notification.close();
  var url = new URL(d.q || '', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (L) {
    for (var i = 0; i < L.length; i++) {
      var c = L[i];
      if (c.url.indexOf(self.registration.scope) === 0 && 'navigate' in c) return c.navigate(url).then(function (w) { return (w || c).focus(); }).catch(function () { return self.clients.openWindow(url); });
    }
    return self.clients.openWindow(url);
  }));
});
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
// v16.4.7b 앱마다 Firebase 앱을 따로 (기사 KEY114 · 관리자 KEY114A · 빠른 접수 KEY114Q)
var K114_SCOPE = self.registration.scope, K114_APPID = /\/KEY114A\//.test(K114_SCOPE) ? '1:548951219470:web:3f571a284833c62504cb5f' : /\/KEY114Q\//.test(K114_SCOPE) ? '1:548951219470:web:dec0ac3a864acddd04cb5f' : '1:548951219470:web:25f37f1dee7c14c904cb5f';
firebase.initializeApp({ apiKey: 'AIzaSyBGfFh4lEDfiPLaP-gccjJRSe-H9lGi0-w', authDomain: 'key114-push.firebaseapp.com', projectId: 'key114-push',
  storageBucket: 'key114-push.firebasestorage.app', messagingSenderId: '548951219470', appId: K114_APPID });
firebase.messaging().onBackgroundMessage(function (p) {
  var d = (p && p.data) || {};
  return self.registration.showNotification(d.title || 'KEY114', { body: d.body || '', icon: self.registration.scope + 'icons/icon-192.png',
    tag: d.tag || undefined, renotify: !!d.tag && d.silent !== '1', silent: d.silent === '1', data: { q: d.q || '' } });   // v16.5.0 조용히 = 소리 · 진동 없이
});
