/* 하루툴 Service Worker — 오프라인에서도 계산기가 열리도록 핵심 파일을 캐시합니다. */
'use strict';

var VERSION = 'harutool-v4.38.0';
var CACHE = VERSION;

/* 설치 시 미리 받아 둘 핵심 파일 (사이트 루트 https://harutool.kr/ 기준 절대 경로) */
var CORE = [
  '/',
  '/index.html',
  '/about.html',
  '/ai-team.html',
  '/privacy.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/assets/site.css',
  '/assets/site.js',
  '/assets/tools.js',
  '/assets/pwa.js',
  '/assets/analytics.js',
  '/assets/favicon.svg',
  '/assets/favicon-48.png?v=4.21.0',
  '/assets/favicon-32.png?v=4.21.0',
  '/assets/favicon.ico?v=4.21.0',
  '/assets/icon-192.png',
  '/assets/icon-192.png?v=4.21.0',
  '/assets/icon-512.png',
  '/assets/icon-512.png?v=4.21.0',
  '/assets/apple-touch-icon.png',
  '/assets/apple-touch-icon.png?v=4.21.0',
  '/assets/icon-maskable-512.png',
  '/assets/icon-maskable-512.png?v=4.21.0',
  '/tools/yearend-card.html',
  '/tools/rent-tax.html',
  '/tools/pension-tax.html',
  '/tools/ai-plan.html',
  '/tools/split-bill.html',
  '/tools/pyeong-calc.html',
  '/tools/salary-calc.html',
  '/tools/heating-calc.html',
  '/tools/percent-calc.html',
  '/tools/parttime-calc.html',
  '/tools/yearend-checklist.html',
  '/tools/yearend-simulator.html',
  '/tools/holiday-2027.html',
  '/tools/salary-2027.html',
  '/tools/ai-prompt-controller.html',
  '/tools/contract-scanner.html',
  '/tools/nursing-home.html',
  '/tools/homecare-calc.html',
  '/tools/money-leak.html',
  '/tools/nhis-dependent.html',
  '/tools/benefits-2027.html',
  '/tools/unemployment-2027.html',
  '/guides/',
  '/guides/longterm-care-cost.html',
  '/guides/nursing-home-checklist.html',
  '/guides/unemployment-benefit-2026.html',
  '/guides/fixed-cost-checklist.html',
  '/guides/nhis-dependent.html',
  '/data/nursing-homes/index.json',
  '/data/nursing-homes/seoul-ne.json',
  '/assets/contract-scanner.js',
  '/assets/coupang.js',
  '/assets/recommend-card.js',
  '/assets/share.js',
  '/assets/og-harutool.png',
  /* 추천 카드 고단가 9종 썸네일(192×192, 하루툴이 직접 서빙) */
  '/naver-paste/img/thumb-heater.jpg',
  '/naver-paste/img/thumb-airmade.jpg',
  '/naver-paste/img/thumb-lunalab.jpg',
  '/naver-paste/img/thumb-philips.jpg',
  '/naver-paste/img/thumb-winixhumi.jpg',
  '/naver-paste/img/thumb-winixheater.jpg',
  '/naver-paste/img/thumb-paseco.jpg',
  '/naver-paste/img/thumb-beurer.jpg',
  '/naver-paste/img/thumb-xiaomi.jpg',
  '/links/',
  '/links/index.html',
  '/naver-paste/img/thumb-yearend-2.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* 한 파일이 실패해도 나머지는 캐시되도록 개별 요청 */
      return Promise.all(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {
          return null;
        });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

/* 화면(HTML) 요청: 네트워크 우선 → 실패하면 캐시 → 마지막은 홈 */
function handleNavigation(event) {
  return fetch(event.request).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
      return hit || caches.match('/index.html');
    });
  });
}

/* 정적 자원: 캐시 먼저 → 뒤에서 조용히 갱신 */
function handleAsset(event) {
  return caches.match(event.request, { ignoreSearch: false }).then(function (hit) {
    var network = fetch(event.request).then(function (res) {
      if (res && res.ok && res.type !== 'opaque') {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(event.request, copy).catch(function () {});
        });
      }
      return res;
    }).catch(function () {
      return hit || Response.error();
    });
    return hit || network;
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (!isSameOrigin(url)) return;

  if (req.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(handleAsset(event));
  }
});
