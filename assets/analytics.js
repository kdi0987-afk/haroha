/* 하루툴 — GA4 이벤트 수집 (gtag.js 위에서 동작)
 * 원칙: 입력값·개인정보는 절대 보내지 않습니다. 툴 이름과 링크 도메인만 보냅니다.
 * 이벤트: tool_calc / result_copy / pwa_install / outbound_click / read_90
 */
(function () {
  'use strict';
  if (window.HT && window.HT.event) return;

  var MEASUREMENT_ID = 'G-05GE6FMRL2';

  /* ---------- AI·자동 검증(헤드리스) 접속은 GA4에 집계하지 않는다 ----------
   * navigator.webdriver === true 이거나 UA에 HeadlessChrome 이 있으면
   * GA4 전송을 끄고(ga-disable-*), 이벤트 함수도 모두 무동작으로 만든다. */
  function isAutomated() {
    try {
      if (navigator.webdriver === true) return true;
      if (/HeadlessChrome/i.test(navigator.userAgent || '')) return true;
    } catch (e) {}
    return false;
  }
  if (isAutomated()) {
    try { window['ga-disable-' + MEASUREMENT_ID] = true; } catch (e) {}
    window.HT = {
      id: MEASUREMENT_ID,
      event: function () {},
      toolCalc: function () {},
      tool: function () { return null; }
    };
    return;
  }

  /* ---------- 참여 시간(engagement_time_msec) 누적 ---------- */
  var activeMs = 0;
  var lastAt = Date.now();
  var isVisible = document.visibilityState !== 'hidden';

  function tick() {
    var now = Date.now();
    if (isVisible && now > lastAt) activeMs += now - lastAt;
    lastAt = now;
  }
  window.setInterval(tick, 1000);
  document.addEventListener('visibilitychange', function () {
    tick();
    isVisible = document.visibilityState !== 'hidden';
  });

  function gtagReady() {
    return typeof window.gtag === 'function';
  }

  /* 공통 파라미터: 참여 시간 · 페이지 위치 · 페이지 제목 */
  function baseParams() {
    tick();
    return {
      engagement_time_msec: Math.round(activeMs),
      page_location: location.href,
      page_title: document.title
    };
  }

  function send(name, params) {
    if (!gtagReady()) return;
    var p = baseParams();
    if (params) {
      for (var k in params) {
        if (Object.prototype.hasOwnProperty.call(params, k) && params[k] != null) p[k] = params[k];
      }
    }
    window.gtag('event', name, p);
  }

  /* ---------- 툴 이름 알아내기 (/tools/파일명.html → 파일명) ---------- */
  var pageToolName = null;
  function toolName() {
    if (pageToolName) return pageToolName;
    var meta = document.querySelector('meta[name="ht-tool"]');
    if (meta && meta.content) {
      pageToolName = meta.content;
      return pageToolName;
    }
    var m = /\/tools\/([a-z0-9-]+)\.html$/i.exec(location.pathname);
    if (m) pageToolName = m[1];
    return pageToolName;
  }

  /* ---------- tool_calc: 한 세션에 같은 툴 1회 ---------- */
  function toolCalc(tool) {
    var name = tool || toolName();
    if (!name) return;
    var key = 'ht:calc:' + name;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch (e) {}
    send('tool_calc', { tool: name });
  }

  /* ---------- result_copy / outbound_click (클릭 위임) ---------- */
  function closest(el, sel) {
    while (el && el.nodeType === 1) {
      if (el.matches ? el.matches(sel) : false) return el;
      el = el.parentElement;
    }
    return null;
  }

  function looksLikeCopy(el) {
    var id = (el.id || '').toLowerCase();
    if (id.indexOf('copy') > -1) return true;
    if (el.hasAttribute('data-copy')) return true;
    var label = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return label.indexOf('복사') > -1;
  }

  document.addEventListener('click', function (e) {
    var el = closest(e.target, 'button, a, [role="button"]');
    if (!el) return;

    if (looksLikeCopy(el)) {
      send('result_copy', { tool: toolName() || 'unknown', transport: 'beacon' });
    }

    var link = closest(e.target, 'a[href]');
    if (link) {
      var url;
      try { url = new URL(link.getAttribute('href'), location.href); } catch (err) { return; }
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
      var host = url.hostname.replace(/^www\./, '');
      var mine = location.hostname.replace(/^www\./, '');
      if (host && host !== mine) {
        send('outbound_click', { url_host: host, transport: 'beacon' });
      }
    }
  }, true);

  /* ---------- pwa_install ---------- */
  window.addEventListener('beforeinstallprompt', function () {
    send('pwa_install', { stage: 'prompt_available' });
  });
  window.addEventListener('appinstalled', function () {
    send('pwa_install', { stage: 'installed' });
  });
  document.addEventListener('click', function (e) {
    var el = closest(e.target, '#installApp, [data-install]');
    if (el) send('pwa_install', { stage: 'button_click', transport: 'beacon' });
  }, true);

  /* ---------- read_90: 계산기 페이지 90% 스크롤 ---------- */
  if (/\/tools\//.test(location.pathname)) {
    var sentRead = false;
    window.addEventListener('scroll', function () {
      if (sentRead) return;
      var doc = document.documentElement;
      var seen = (window.scrollY || doc.scrollTop) + window.innerHeight;
      var full = doc.scrollHeight;
      if (!full) return;
      if (seen / full >= 0.9) {
        sentRead = true;
        send('read_90', { tool: toolName() || 'unknown' });
      }
    }, { passive: true });
  }

  window.HT = {
    id: MEASUREMENT_ID,
    event: send,
    toolCalc: toolCalc,
    tool: toolName
  };
})();
