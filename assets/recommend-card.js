/* 하루툴 — 쿠팡 파트너스 배너 대체 카드
   애드블록이 g.js를 막았거나 배너가 뜨지 않으면, 숨겨 둔 추천 카드(.cp-fallback)를 보여 줍니다.
   정상 브라우저에서는 배너가 그대로 보이고 카드는 계속 숨겨 둡니다. */
(function () {
  'use strict';

  var CHECK_MS = 2500;  /* 이 시간까지 배너(iframe)가 안 뜨면 대체 카드를 보여 줍니다 */
  var WATCH_MS = 8000;  /* 늦게 뜨는 경우를 조금 더 지켜봅니다 */

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function bannerUp(host) {
    var ifr = host.querySelector('iframe');
    if (!ifr) return false;
    /* 대체 카드가 뜨면 배너 영역을 숨기므로, 그때는 iframe이 선언한 높이로 판단합니다. */
    var h = ifr.getBoundingClientRect().height || ifr.offsetHeight ||
            parseFloat(ifr.getAttribute('height')) || 0;
    return h > 20;
  }

  ready(function () {
    var wrap = document.querySelector('.cp-banner-wrap');
    if (!wrap) return;
    var host = wrap.querySelector('.cp-banner');
    var card = wrap.querySelector('.cp-fallback');
    if (!host || !card) return;

    var shown = false;
    var settled = false;

    function show() {
      if (shown || settled) return;
      shown = true;
      card.hidden = false;
      host.hidden = true;
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'cp_fallback_show', {
          page_path: location.pathname + location.search
        });
      }
    }

    function keepBanner() {
      settled = true;
      if (!shown) return;
      shown = false;
      card.hidden = true;
      host.hidden = false;
    }

    /* g.js가 막히면 onerror가 이 값을 남깁니다. 그때는 기다리지 않고 바로 카드를 띄웁니다. */
    function tick(start) {
      if (bannerUp(host)) {
        keepBanner();
        return true;
      }
      var waited = Date.now() - start;
      if (window.__cpBannerError === 1 || waited >= CHECK_MS) show();
      return waited >= WATCH_MS;
    }

    var start = Date.now();
    if (tick(start)) return;

    var timer = setInterval(function () {
      if (tick(start)) clearInterval(timer);
    }, 250);

    window.addEventListener('load', function () {
      if (bannerUp(host)) keepBanner();
    });
  });
})();
