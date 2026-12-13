/* 하루툴 — 쿠팡 파트너스 다이나믹 배너 로더
   페이지에 <div class="cp-banner"> 하나를 두고 그 안에서 이 파일을 부르면,
   화면 폭에 맞는 크기(PC 680x140 / 모바일 320x100)로 캐러셀 배너를 그립니다.
   g.js(PartnersCoupang)가 먼저 로드되어 있어야 합니다. */
(function () {
  'use strict';
  var host = document.querySelector('.cp-banner');
  if (!host || !window.PartnersCoupang) return;

  var narrow = window.innerWidth < 720;

  new window.PartnersCoupang.G({
    id: 1066048,
    template: 'carousel',
    trackingCode: 'AF3461845',
    subId: 'harutool',
    width: narrow ? '320' : '680',
    height: narrow ? '100' : '140',
    tsource: '',
    container: host
  });
})();
