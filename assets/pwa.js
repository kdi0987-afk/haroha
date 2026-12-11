/* 매일툴즈 — PWA(앱 설치) 스크립트
   - 서비스 워커 등록
   - 헤더의 '앱 설치' 버튼 주입 + beforeinstallprompt 처리
   - 설치 프롬프트가 없는 브라우저(아이폰 사파리·인앱 브라우저 등)는 안내 모달 표시
   의존성 없음. */
(function () {
  'use strict';

  /* ---------- 기준 경로: manifest 링크 위치를 사이트 루트로 사용 ---------- */
  var manifestLink = document.querySelector('link[rel="manifest"]');
  var root = '/';
  if (manifestLink && manifestLink.href) {
    try {
      var mUrl = new URL(manifestLink.href, location.href);
      if (mUrl.origin === location.origin) {
        root = mUrl.href.replace(/[^/]*$/, '');
      }
    } catch (e) {
      root = '/';
    }
  }

  /* ---------- 서비스 워커 등록 ---------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(root + 'sw.js', { scope: root }).catch(function (err) {
        if (window.console && console.warn) console.warn('[매일툴즈] 서비스 워커 등록 실패:', err);
      });
    });
  }

  /* ---------- 상태 ---------- */
  var deferredPrompt = null;
  var INSTALLED_KEY = 'maeiltool:installed';
  var btn = null;
  var modal = null;
  var lastFocus = null;

  function isStandalone() {
    if (window.navigator.standalone === true) return true;
    if (!window.matchMedia) return false;
    return window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches;
  }

  function isIOS() {
    var ua = navigator.userAgent || '';
    var iOSDevice = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return iOSDevice;
  }

  function isAndroid() {
    return /Android/i.test(navigator.userAgent || '');
  }

  function alreadyInstalled() {
    try { return localStorage.getItem(INSTALLED_KEY) === '1'; } catch (e) { return false; }
  }

  function rememberInstalled() {
    try { localStorage.setItem(INSTALLED_KEY, '1'); } catch (e) {}
  }

  /* ---------- 설치 버튼 ---------- */
  function injectButton() {
    var nav = document.querySelector('.hdr-nav');
    if (!nav) return;

    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hdr-inst';
    btn.id = 'installApp';
    btn.setAttribute('aria-label', '매일툴즈를 앱으로 설치하기');
    btn.innerHTML = '<span class="hdr-inst-tx">앱 설치</span>';
    btn.addEventListener('click', onButtonClick);

    var cta = nav.querySelector('.hdr-cta');
    if (cta) nav.insertBefore(btn, cta); else nav.appendChild(btn);
  }

  function setInstalledLook() {
    if (!btn) return;
    btn.classList.add('is-installed');
    btn.innerHTML = '<span class="hdr-inst-tx">설치됨</span>';
    btn.setAttribute('aria-label', '매일툴즈가 이미 설치되어 있습니다');
  }

  function syncVisibility() {
    if (!btn) return;
    if (isStandalone()) {
      btn.hidden = true;
      btn.style.display = 'none';
    }
  }

  /* ---------- 설치 동작 ---------- */
  function onButtonClick() {
    if (deferredPrompt) {
      var p = deferredPrompt;
      deferredPrompt = null;
      p.prompt();
      var choice = p.userChoice;
      if (choice && typeof choice.then === 'function') {
        choice.then(function (res) {
          if (res && res.outcome === 'accepted') {
            rememberInstalled();
            setInstalledLook();
            toast('매일툴즈가 홈 화면에 추가되었습니다. 앱처럼 열 수 있어요.');
          }
        }).catch(function () {});
      }
      return;
    }

    if (isStandalone()) {
      toast('이미 앱으로 실행 중입니다.');
      return;
    }

    openModal();
  }

  /* ---------- 안내 모달 ---------- */
  function buildModal() {
    var ov = document.createElement('div');
    ov.className = 'pwa-ov';
    ov.id = 'pwaGuide';
    ov.hidden = true;

    var iosFirst = isIOS();
    var iosBadge = iosFirst ? '<span class="pwa-badge">지금 쓰는 기기</span>' : '';
    var androidBadge = (!iosFirst && isAndroid()) ? '<span class="pwa-badge">지금 쓰는 기기</span>' : '';

    ov.innerHTML =
      '<div class="pwa-modal" role="dialog" aria-modal="true" aria-labelledby="pwaTitle" aria-describedby="pwaLead">' +
        '<button type="button" class="pwa-x" data-pwa-close aria-label="안내 닫기">×</button>' +
        '<p class="pwa-eyebrow">앱 설치</p>' +
        '<h2 class="pwa-title" id="pwaTitle">매일툴즈를 홈 화면에 추가하세요</h2>' +
        '<p class="pwa-lead" id="pwaLead">주소창 없이 전체 화면으로 열리고, 한 번 열면 인터넷이 느릴 때도 바로 뜹니다. 설치비도, 회원가입도 없습니다.</p>' +
        '<ul class="pwa-steps">' +
          '<li class="pwa-step" data-device="ios">' +
            '<span class="pwa-dev">아이폰·아이패드 <b>사파리</b>' + iosBadge + '</span>' +
            '<span class="pwa-how">하단 <b>공유(□↑)</b> → <b>홈 화면에 추가</b> → 오른쪽 위 <b>추가</b></span>' +
          '</li>' +
          '<li class="pwa-step" data-device="android">' +
            '<span class="pwa-dev">안드로이드 <b>크롬</b>' + androidBadge + '</span>' +
            '<span class="pwa-how">오른쪽 위 <b>⋮</b> → <b>앱 설치</b>(또는 <b>홈 화면에 추가</b>)</span>' +
          '</li>' +
          '<li class="pwa-step" data-device="pc">' +
            '<span class="pwa-dev">PC <b>크롬·엣지</b></span>' +
            '<span class="pwa-how">주소창 오른쪽 <b>설치 아이콘</b> 클릭 → <b>설치</b></span>' +
          '</li>' +
        '</ul>' +
        '<p class="pwa-note">카카오톡·인스타그램처럼 앱 안에서 열린 화면이라면, 오른쪽 위 메뉴에서 <b>다른 브라우저로 열기</b>를 먼저 눌러 주세요.<br>아이콘을 지웠는데 설치 창이 안 뜨면 폰 <b>설정 → 앱 → 매일툴즈 → 제거</b> 후 새로고침해 주세요.</p>' +
        '<div class="pwa-foot"><button type="button" class="pwa-ok" data-pwa-close>확인했습니다</button></div>' +
      '</div>';

    document.body.appendChild(ov);

    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-pwa-close]')) closeModal();
    });

    return ov;
  }

  function openModal() {
    if (!modal) modal = buildModal();
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.documentElement.classList.add('pwa-lock');
    var focusTarget = modal.querySelector('.pwa-ok') || modal.querySelector('[data-pwa-close]');
    if (focusTarget) focusTarget.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove('pwa-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  /* ---------- 토스트 ---------- */
  var toastEl = null;
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'pwa-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 3600);
  }

  /* ---------- 이벤트 ---------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    try { localStorage.removeItem(INSTALLED_KEY); } catch (err) {}
    if (btn) {
      btn.classList.remove('is-installed');
      btn.innerHTML = '<span class="hdr-inst-tx">앱 설치</span>';
      btn.setAttribute('aria-label', '매일툴즈를 앱으로 설치하기');
      btn.classList.add('is-ready');
    }
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    rememberInstalled();
    setInstalledLook();
    toast('매일툴즈가 홈 화면에 추가되었습니다. 앱처럼 열 수 있어요.');
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(display-mode: standalone)');
    var onChange = function () {
      if (isStandalone() && btn) { btn.hidden = true; btn.style.display = 'none'; }
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  /* ---------- 시작 ---------- */
  function init() {
    if (isStandalone()) return; /* 이미 앱 모드면 버튼을 만들지 않는다 */
    injectButton();
    if (deferredPrompt && btn) btn.classList.add('is-ready');
    syncVisibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
