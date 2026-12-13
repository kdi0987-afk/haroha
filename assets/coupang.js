/* 하루툴 — 쿠팡 파트너스 다이나믹 배너 로더
   페이지에 <div class="cp-banner"> 하나를 두고 그 안에서 이 파일을 부르면,
   배너 자리의 실제 폭에 맞춰 크기를 골라 캐러셀 배너를 그립니다.
   (PC 680x140 · 모바일 320x100 · 그보다 좁으면 폭에 맞춰 100%)
   g.js(PartnersCoupang)가 먼저 로드되어 있어야 합니다. */
(function () {
  'use strict';
  var host = document.querySelector('.cp-banner');
  if (!host || !window.PartnersCoupang) return;

  var avail = host.clientWidth || window.innerWidth;
  var size = avail >= 680 ? ['680', '140'] : (avail >= 320 ? ['320', '100'] : ['100%', '100']);

  new window.PartnersCoupang.G({
    id: 1066048,
    template: 'carousel',
    trackingCode: 'AF3461845',
    subId: 'harutool',
    width: size[0],
    height: size[1],
    tsource: '',
    container: host
  });
})();
