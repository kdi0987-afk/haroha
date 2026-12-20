/* 쿠팡 추천 카드 — 상시 노출 + 상품 롤링 (하루툴·구글 블로거·티스토리 공통 엔진)
   - 고객 맞춤형 쿠팡 동적 배너(1066048 / 1066051)가 뜨면 그 배너를 그대로 보여 주고,
     텍스트 대체 카드는 애드블록으로 배너가 막혔을 때에만 나타납니다.
   - 상품 15종을 2개(모바일 1개)씩 5초마다 넘깁니다. 점·이전/다음 버튼으로 직접 넘길 수 있습니다.
   - 공정위 대가성 문구는 카드 위(페이지 마크업)에 항상 남아 있습니다.
   - 2026-12-16 고단가 4종(한일 온풍기·에어메이드 가습기·루나랩 모니터암·필립스 면도기) 추가.
   - 2026-12-17 고단가 5종(위닉스 가습기·위닉스 멀티온풍기·파세코 욕실히터·보이러 전기요·샤오미 공기청정기) 추가.
     썸네일은 하루툴이 직접 서빙하는 /naver-paste/img/thumb-*.jpg (192×192)라 외부 CDN에 기대지 않습니다. */
(function (window, document) {
  'use strict';

  var PRODUCTS = [
    {
      t: '연말정산 절세 도서',
      d: '공제 항목, 책 한 권으로 정리',
      u: 'https://link.coupang.com/a/jrAJiYF9m9',
      ico: 'book'
    },
    {
      t: '2027년 가계부 부자되기 프로젝트',
      d: '핑크 · 1개',
      u: 'https://link.coupang.com/a/jtcwCrDZeu',
      img: 'https://t2c.coupangcdn.com/thumbnails/remote/212x212ex/image/vendor_inventory/f266/1cec03d6a894f9dddf2b5ca4907b0374d66ce7677e72fd971d29c2a24baa.jpg',
      price: '9,440원',
      was: '10,800원',
      off: '12%'
    },
    {
      t: '코멧 A4 파일케이스, 반투명, 2개',
      d: '서류 정리 끝, 책상 위 기본템',
      u: 'https://link.coupang.com/a/jtcuzD1m9c',
      img: 'https://thumbnail13.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/4043242c-36b3-476a-b714-99db636bce151426716825550413758.png',
      price: '7,720원',
      was: '15,800원',
      off: '51%'
    },
    {
      t: '코멧 모던 슬림서랍장, 화이트, 3단',
      d: '좁은 방에 딱 맞는 수납',
      u: 'https://link.coupang.com/a/jtcyTRLB4C',
      img: 'https://thumbnail13.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/995527961856702-0630a83f-bd2e-4962-a4f2-31c42ad605f7.jpg',
      price: '13,970원',
      was: '26,000원',
      off: '46%'
    },
    {
      t: '홈플래닛 알루미늄 노트북 거치대',
      d: '접이식 · 파우치 포함',
      u: 'https://link.coupang.com/a/jtcAI0Cxy0',
      img: 'https://thumbnail14.coupangcdn.com/thumbnails/remote/212x212ex/image/retail/images/6850755517283728-85c67df6-2eb0-46d3-8c72-742392d7b449.png',
      price: '9,990원',
      was: '15,900원',
      off: '37%'
    },
    {
      t: '새해 가계부',
      d: '쓴 돈 모아 연말 공제 준비',
      u: 'https://link.coupang.com/a/jrAPYX8ngO',
      ico: 'ledger'
    },
    /* --- 고단가 4종 (2026-12-16, 채널 기본값 발급 + 카드에서 ?subid= 로 채널 구분) --- */
    {
      t: '한일 PTC 무소음 온풍기',
      d: '겨울 난방 · 스마트 히터',
      u: 'https://link.coupang.com/a/jwoJwCbfvE',
      img: 'https://harutool.kr/naver-paste/img/thumb-heater.jpg',
      price: '129,000원'
    },
    {
      t: '에어메이드 아쿠아마린 AMH-9002 가습기',
      d: '9L 복합식 · 열풍 자동 건조',
      u: 'https://link.coupang.com/a/jwoy2puSlw',
      img: 'https://harutool.kr/naver-paste/img/thumb-airmade.jpg',
      price: '149,000원'
    },
    {
      t: '루나랩 스탠다드 싱글 모니터암',
      d: '클램프·홀 겸용 · 9.5kg',
      u: 'https://link.coupang.com/a/jwoFWUzB80',
      img: 'https://harutool.kr/naver-paste/img/thumb-lunalab.jpg',
      price: '55,750원'
    },
    {
      t: '필립스 SkinIQ 5000 전기면도기',
      d: 'S5880/33 · 선물용으로도',
      u: 'https://link.coupang.com/a/jwoHGq8I2e',
      img: 'https://harutool.kr/naver-paste/img/thumb-philips.jpg',
      price: '114,820원'
    },
    /* --- 고단가 5종 (2026-12-17, 채널 기본값 발급 + 카드에서 ?subid= 로 채널 구분 / 가격은 2026-12-17 가격추적 실측) --- */
    {
      t: '위닉스 올바른 스테인리스 가습기 4L',
      d: 'WL4E400-NEK · 4,490원 할인',
      u: 'https://link.coupang.com/a/jxKE4IoHfw',
      img: 'https://harutool.kr/naver-paste/img/thumb-winixhumi.jpg',
      price: '117,200원',
      was: '121,690원',
      off: '4%'
    },
    {
      t: '위닉스 멀티 온풍기 FBHE150-PWK',
      d: 'PTC 1,500W · 리모컨 · 6~10평',
      u: 'https://link.coupang.com/a/jxKGObyCzY',
      img: 'https://harutool.kr/naver-paste/img/thumb-winixheater.jpg',
      price: '109,000원'
    },
    {
      t: '파세코 포시즌 욕실히터·바닥건조',
      d: 'PHH-KF15W · IPX4 · 1,750W',
      u: 'https://link.coupang.com/a/jxKIFwKdmS',
      img: 'https://harutool.kr/naver-paste/img/thumb-paseco.jpg',
      price: '129,000원'
    },
    {
      t: '보이러 1인용 전기요',
      d: '80×150cm · 6단 온도조절 · 60W',
      u: 'https://link.coupang.com/a/jxKKc9FKGy',
      img: 'https://harutool.kr/naver-paste/img/thumb-beurer.jpg',
      price: '99,990원'
    },
    {
      t: 'Xiaomi 스마트 공기청정기 4 컴팩트',
      d: 'AC-M18-SC · 48㎡ · PM2.5 센서',
      u: 'https://link.coupang.com/a/jxKLPA3Lsi',
      img: 'https://harutool.kr/naver-paste/img/thumb-xiaomi.jpg',
      price: '114,460원',
      off: '1%'
    }
  ];

  var ICO = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2 2 2 0 0 1 2-2h4.5A1.5 1.5 0 0 1 20 5.5v12A1.5 1.5 0 0 1 18.5 19H14a2 2 0 0 0-2 2 2 2 0 0 0-2-2H5.5A1.5 1.5 0 0 1 4 17.5z"/><path d="M12 6v15"/></svg>',
    ledger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12.5h6"/></svg>'
  };

  var NOTE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

  var ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';

  var AUTOPLAY_MS = 5000;
  var CHECK_MS = 2500;
  var WATCH_MS = 8000;
  var MIN_BANNER_H = 20;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function track(name, params) {
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', name, params); } catch (e) {}
    }
  }

  function itemHTML(p) {
    var media = p.img
      ? '<img src="' + esc(p.img) + '" alt="" width="64" height="64" loading="lazy" decoding="async">'
      : '<span class="cp-fb-ico">' + (ICO[p.ico] || ICO.book) + '</span>';
    var price = p.price
      ? '<span class="cp-fb-price">'
          + (p.off ? '<em>' + esc(p.off) + '</em>' : '')
          + '<strong>' + esc(p.price) + '</strong>'
          + (p.was ? '<s>' + esc(p.was) + '</s>' : '')
        + '</span>'
      : '';
    return '<li class="cp-fb-cell"><a class="cp-fb-item" href="' + esc(p.u) + '" target="_blank" rel="sponsored nofollow noopener">'
      + '<span class="cp-fb-thumb">' + media + '</span>'
      + '<span class="cp-fb-txt">'
        + '<b>' + esc(p.t) + '</b>'
        + '<span class="cp-fb-sub">' + esc(p.d) + '</span>'
        + price
        + '<span class="cp-fb-cta">쿠팡에서 보기 <i aria-hidden="true">&#8594;</i></span>'
      + '</span></a></li>';
  }

  function mount(opts) {
    opts = opts || {};
    var wrap = opts.wrap;
    var card = opts.card || (wrap ? wrap.querySelector('.cp-fallback') : null);
    var banner = opts.banner || (wrap ? wrap.querySelector('.cp-banner') : null);
    var lead = opts.lead || '함께 보면 좋은 것들을 골라봤어요.';
    var tag = opts.tag || 'site';
    if (!wrap || !card) return null;

    /* ---------- 카드 그리기 ---------- */
    card.className = (card.className || '') + ' cp-fb';
    card.removeAttribute('hidden');
    card.innerHTML = '<p class="cp-fb-lead"><i aria-hidden="true"></i><span>' + esc(lead) + '</span></p>'
      + '<div class="cp-fb-stage"><div class="cp-fb-track">'
      + PRODUCTS.map(function (p) { return itemHTML(p); }).join('')
      + '</div></div>'
      + '<div class="cp-fb-nav">'
        + '<button type="button" class="cp-fb-arrow cp-fb-prev" aria-label="이전 상품">' + ARROW_L + '</button>'
        + '<span class="cp-fb-dots"></span>'
        + '<button type="button" class="cp-fb-arrow cp-fb-next" aria-label="다음 상품">' + ARROW_R + '</button>'
      + '</div>';

    var trackEl = card.querySelector('.cp-fb-track');
    var cells = card.querySelectorAll('.cp-fb-cell');
    var dotsBox = card.querySelector('.cp-fb-dots');
    var prevBtn = card.querySelector('.cp-fb-prev');
    var nextBtn = card.querySelector('.cp-fb-next');

    var per = 0, page = 0, pages = 1;

    function perView() {
      var stage = card.querySelector('.cp-fb-stage');
      var w = stage ? stage.clientWidth : (document.documentElement.clientWidth || 0);
      return w >= 520 ? 2 : 1;
    }

    function paint() {
      if (!cells.length) return;
      trackEl.style.transform = 'translate3d(-' + (page * 100) + '%,0,0)';
      var ds = dotsBox.children;
      for (var i = 0; i < ds.length; i++) {
        if (i === page) { ds[i].className = 'cp-fb-dot is-on'; ds[i].setAttribute('aria-current', 'true'); }
        else { ds[i].className = 'cp-fb-dot'; ds[i].removeAttribute('aria-current'); }
      }
      for (var j = 0; j < cells.length; j++) {
        var a = cells[j].firstChild;
        if (a) a.tabIndex = (Math.floor(j / per) === page) ? 0 : -1;
      }
      if (prevBtn) prevBtn.disabled = pages < 2;
      if (nextBtn) nextBtn.disabled = pages < 2;
    }

    function layout(reset) {
      var next = perView();
      var n = cells.length;
      var newPages = Math.max(1, Math.ceil(n / next));
      if (next === per && newPages === pages && !reset) { paint(); return; }
      per = next;
      pages = newPages;
      trackEl.style.setProperty('--cp-per', String(per));
      var html = '';
      for (var i = 0; i < pages; i++) html += '<button type="button" class="cp-fb-dot" aria-label="' + (i + 1) + '번째 추천 상품 묶음"></button>';
      dotsBox.innerHTML = html;
      if (page > pages - 1) page = pages - 1;
      paint();
    }

    function go(p, byUser) {
      page = ((p % pages) + pages) % pages;
      paint();
      if (byUser) track('cp_card_slide', { banner: tag, page: page + 1 });
    }

    /* ---------- 자동 넘김 ---------- */
    var timer = null, paused = false, inView = false;

    function reduceMotion() {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function stopAuto() { if (timer) { clearInterval(timer); timer = null; } }

    function startAuto() {
      stopAuto();
      if (pages < 2 || reduceMotion()) return;
      timer = setInterval(function () {
        if (paused || !inView || document.hidden) return;
        go(page + 1);
      }, AUTOPLAY_MS);
    }

    function pause() { paused = true; }
    function resume() { paused = false; }

    if (prevBtn) prevBtn.addEventListener('click', function () { go(page - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(page + 1, true); });
    dotsBox.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.cp-fb-dot') : null;
      if (!b) return;
      var idx = Array.prototype.indexOf.call(dotsBox.children, b);
      if (idx >= 0) go(idx, true);
    });
    card.addEventListener('mouseenter', pause);
    card.addEventListener('mouseleave', resume);
    card.addEventListener('focusin', pause);
    card.addEventListener('focusout', function (e) {
      if (!card.contains(e.relatedTarget)) resume();
    });

    var stageEl = card.querySelector('.cp-fb-stage');
    if (stageEl) {
      stageEl.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(page - 1, true); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(page + 1, true); }
      });
    }

    /* 화면에 보일 때만 넘깁니다 */
    function onVisible(visible) {
      inView = visible;
      if (visible) {
        startAuto();
        if (!card.__cpView) {
          card.__cpView = 1;
          track('cp_card_view', { banner: tag, blocked: wrap.classList.contains('cp-nobanner') ? 1 : 0 });
        }
      } else {
        stopAuto();
      }
    }

    if (window.IntersectionObserver) {
      var io = new window.IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) onVisible(entries[i].isIntersecting);
      }, { threshold: 0.25 });
      io.observe(card);
    } else {
      onVisible(true);
    }

    var rt = null;
    window.addEventListener('resize', function () {
      if (rt) clearTimeout(rt);
      rt = setTimeout(function () { layout(true); startAuto(); }, 180);
    });

    layout(true);

    /* ---------- 배너 상태 판정 ---------- */
    function bannerHeight() {
      if (!banner) return 0;
      var h = banner.getBoundingClientRect().height || 0;
      var ifr = banner.querySelector('iframe');
      if (ifr) {
        var ih = ifr.getBoundingClientRect().height || ifr.offsetHeight ||
                 parseFloat(ifr.getAttribute('height')) || 0;
        if (ih > h) h = ih;
      }
      return h;
    }

    var bannerSettled = false;

    /* 고객 맞춤형 동적 배너가 자리에 뜨면 텍스트 대체 카드는 숨기고,
       배너가 막혔을 때만 카드를 꺼내 보여 줍니다. */
    function showCard() {
      card.hidden = false;
      layout(true);
    }
    function hideCard() {
      card.hidden = true;
    }

    function keepBanner() {
      bannerSettled = true;
      wrap.classList.remove('cp-nobanner');
      if (banner) banner.hidden = false;
      hideCard();
    }

    function hideBanner() {
      if (bannerSettled) return;
      wrap.classList.add('cp-nobanner');
      if (banner) banner.hidden = true;
      showCard();
    }

    if (!banner) {
      wrap.classList.add('cp-nobanner');
      showCard();
    } else {
      hideCard();
      var t0 = Date.now();
      function tick() {
        if (bannerSettled) return true;
        if (bannerHeight() >= MIN_BANNER_H) { keepBanner(); return true; }
        var waited = Date.now() - t0;
        if (window.__cpBannerError === 1 || waited >= CHECK_MS) hideBanner();
        return waited >= WATCH_MS;
      }
      if (!tick()) {
        var bt = setInterval(function () { if (tick()) clearInterval(bt); }, 250);
        window.addEventListener('load', function () {
          if (!bannerSettled && bannerHeight() >= MIN_BANNER_H) keepBanner();
        });
      }
    }

    return {
      go: go,
      refresh: function () { layout(true); }
    };
  }

  /* ============================================================
     인라인(본문 중간·결과 직후) 컴팩트 추천 카드 1장
     - 글·도구마다 주제에 맞는 상품 딥링크 1개를 지정해 보여 주는 자리입니다.
     - 본문 흐름 안에 들어가므로 롤링 없이 상품 1개만 보여 줍니다.
     - 카드 바로 위에 공정위 대가성 문구를 항상 붙입니다(카드 내부 상단).
     - 상품 링크에는 채널 subid를 붙여 유입 경로를 구분합니다.
     ============================================================ */
  var MID_CSS = [
    /* 블로그 스킨이 p·span·a 에 자체 스타일을 걸어도 카드 모양이 유지되도록, 카드 안쪽은 !important로 고정합니다. */
    '.cpm{display:block !important;box-sizing:border-box;width:100%;max-width:420px;margin:22px auto;padding:0;',
    'font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;',
    'text-align:left;letter-spacing:-.2px;line-height:1.5}',
    '.cpm--wide{max-width:100% !important;margin:18px 0 0 !important}',
    '.cpm *{box-sizing:border-box}',
    '.cpm .cpm-note{display:block !important;margin:0 0 8px !important;padding:8px 10px !important;background:#fff7e8 !important;',
    'border:1px solid #f0d6a4 !important;border-radius:8px !important;font-size:13px !important;line-height:1.5 !important;',
    'font-weight:600 !important;color:#1f2a2a !important;letter-spacing:-.2px !important;word-break:keep-all;text-align:left !important}',
    '.cpm .cpm-ad{display:inline-block !important;margin-right:5px;padding:1px 6px 2px;border-radius:5px !important;background:#f0d6a4 !important;',
    'color:#6b4b12 !important;font-size:10.5px !important;font-weight:800 !important;letter-spacing:.04em;vertical-align:1px}',
    '.cpm .cpm-item{display:flex !important;align-items:center !important;gap:12px !important;width:100% !important;padding:12px !important;',
    'background:#fff !important;border:1px solid #E6EDEA !important;border-radius:14px !important;box-shadow:0 1px 2px rgba(31,42,42,.05);',
    'text-decoration:none !important;color:#1F2A2A !important;transition:border-color .15s,box-shadow .15s,transform .15s;min-height:0}',
    '.cpm .cpm-item:hover,.cpm .cpm-item:focus-visible{border-color:#3AA88A !important;box-shadow:0 8px 18px -12px rgba(58,168,138,.9);transform:translateY(-1px)}',
    '.cpm .cpm-thumb{display:flex !important;align-items:center !important;justify-content:center !important;flex:0 0 auto !important;',
    'width:64px !important;height:64px !important;border-radius:12px !important;overflow:hidden !important;background:#EAF7F2 !important}',
    '.cpm .cpm-thumb img{display:block !important;width:100% !important;height:100% !important;object-fit:cover !important;border:0 !important;margin:0 !important;max-width:none !important;border-radius:0 !important}',
    '.cpm .cpm-ico{display:flex !important;align-items:center !important;justify-content:center !important;width:100% !important;height:100% !important;color:#2E8F76 !important}',
    '.cpm .cpm-ico svg{width:26px !important;height:26px !important}',
    '.cpm .cpm-txt{display:flex !important;flex-direction:column !important;gap:2px !important;min-width:0 !important;flex:1 1 auto !important;text-align:left !important}',
    '.cpm .cpm-txt b{display:-webkit-box !important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;',
    'font-size:14px !important;line-height:1.38 !important;font-weight:700 !important;color:#1F2A2A !important;letter-spacing:-.3px;margin:0 !important;padding:0 !important}',
    '.cpm .cpm-sub{display:-webkit-box !important;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden;',
    'font-size:11.5px !important;line-height:1.45 !important;color:#7B8583 !important;letter-spacing:-.2px;margin:0 !important}',
    '.cpm .cpm-cta{display:inline !important;margin-top:3px !important;font-size:12px !important;font-weight:700 !important;color:#2E8F76 !important;letter-spacing:-.2px}',
    '.cpm .cpm-cta i{font-style:normal}',
    '.cpm .cpm-cta-side{display:none !important}',
    '.cpm--wide .cpm-item{padding:12px 14px !important}',
    '.cpm--wide .cpm-txt .cpm-cta{display:none !important}',
    '.cpm--wide .cpm-cta-side{display:inline-flex !important;align-items:center !important;gap:4px;margin-left:auto !important;flex:0 0 auto !important;',
    'padding:9px 14px !important;border-radius:999px !important;background:#EFFAF5 !important;border:1px solid #CBEADF !important;',
    'color:#2E8F76 !important;font-size:12.5px !important;font-weight:700 !important;white-space:nowrap;letter-spacing:-.2px}',
    '.cpm .cpm-item:hover .cpm-cta,.cpm .cpm-item:focus-visible .cpm-cta{text-decoration:underline !important;text-underline-offset:3px}',
    '@media (max-width:520px){.cpm--wide .cpm-cta-side{display:none !important}.cpm--wide .cpm-txt .cpm-cta{display:inline !important}}',
    '@media (max-width:420px){.cpm{margin:18px auto}.cpm .cpm-thumb{width:56px !important;height:56px !important}',
    '.cpm .cpm-txt b{font-size:13.5px !important}.cpm .cpm-note{font-size:12.5px !important;padding:7px 9px !important}}'
  ].join('');

  function ensureMidCss() {
    if (document.getElementById('cpMidCss')) return;
    var st = document.createElement('style');
    st.id = 'cpMidCss';
    st.appendChild(document.createTextNode(MID_CSS));
    document.head.appendChild(st);
  }

  function hashIdx(seed) {
    var h = 0, s = String(seed || '');
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
    /* 하단 롤링 카드의 첫 장(0·1번)과 겹치지 않게 2번부터 끝까지에서 고릅니다. */
    return 2 + (h % Math.max(1, PRODUCTS.length - 2));
  }

  function withSubid(url, subid) {
    if (!subid) return url;
    return url + (url.indexOf('?') < 0 ? '?' : '&') + 'subid=' + encodeURIComponent(subid);
  }

  function inline(opts) {
    opts = opts || {};
    var host = opts.host;
    if (!host) return null;
    ensureMidCss();

    var idx = (typeof opts.index === 'number') ? opts.index : hashIdx(opts.seed || location.pathname);
    idx = ((idx % PRODUCTS.length) + PRODUCTS.length) % PRODUCTS.length;
    var p = PRODUCTS[idx];
    var tag = opts.tag || 'mid';

    var media = p.img
      ? '<img src="' + esc(p.img) + '" alt="" width="64" height="64" loading="lazy" decoding="async">'
      : '<span class="cpm-ico">' + (ICO[p.ico] || ICO.book) + '</span>';

    host.className = (host.className || '') + ' cpm' + (opts.wide ? ' cpm--wide' : '');
    host.setAttribute('data-cp-mid-done', tag);
    host.setAttribute('aria-label', '쿠팡 파트너스 광고');
    host.innerHTML =
      '<p class="cpm-note"><span class="cpm-ad">광고</span> ' + NOTE + '</p>'
      + '<a class="cpm-item" href="' + esc(withSubid(p.u, opts.subid)) + '" target="_blank" rel="sponsored nofollow noopener">'
        + '<span class="cpm-thumb">' + media + '</span>'
        + '<span class="cpm-txt">'
          + '<b>' + esc(p.t) + '</b>'
          + '<span class="cpm-sub">' + esc(p.d) + '</span>'
          + '<span class="cpm-cta">쿠팡에서 보기 <i aria-hidden="true">&#8594;</i></span>'
        + '</span>'
        + '<span class="cpm-cta cpm-cta-side">쿠팡에서 보기 <i aria-hidden="true">&#8594;</i></span>'
      + '</a>';

    var link = host.querySelector('.cpm-item');
    if (link) {
      link.addEventListener('click', function () { track('cp_mid_click', { banner: tag, product: idx }); });
    }
    if (window.IntersectionObserver) {
      var io = new window.IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) {
          if (es[i].isIntersecting && !host.__cpSeen) {
            host.__cpSeen = 1;
            track('cp_mid_view', { banner: tag, product: idx });
            io.disconnect();
          }
        }
      }, { threshold: 0.4 });
      io.observe(host);
    }
    return host;
  }

  window.__cpCardMount = mount;
  window.__cpCardProducts = PRODUCTS;
  window.__cpInline = inline;
  window.__cpInlineNote = NOTE;

  /* 하루툴처럼 .cp-banner-wrap 마크업이 있으면 자동으로 붙습니다. */
  function auto() {
    var wrap = document.querySelector('.cp-banner-wrap .cp-fallback');
    if (!wrap) return;
    wrap = wrap.closest('.cp-banner-wrap');
    mount({
      wrap: wrap,
      banner: wrap.querySelector('.cp-banner'),
      card: wrap.querySelector('.cp-fallback'),
      lead: wrap.getAttribute('data-cp-lead') || '함께 보면 좋은 것들을 골라봤어요.',
      tag: 'harutool'
    });
  }

  /* 계산 결과 바로 아래(골든존)에 붙는 카드.
     페이지에서 [data-cp-result] 를 단 요소 뒤에 한 번만 삽입합니다.
     data-cp-result 값(숫자)으로 상품을 고정할 수 있고, 없으면 페이지 경로로 정합니다. */
  function autoInline() {
    var anchors = document.querySelectorAll('[data-cp-result]');
    for (var i = 0; i < anchors.length; i++) {
      var el = anchors[i];
      if (el.getAttribute('data-cp-result-done')) continue;
      /* 결과 영역이 2단 그리드·flex 안에 있으면 카드가 세 번째 칸으로 끼어들므로,
         바깥 블록으로 한 단계씩 올라가 본문 흐름에 붙입니다. */
      var box = document.createElement('aside');
      var raw = String(el.getAttribute('data-cp-result') || '').trim();
      var idx = /^[0-9]+$/.test(raw) ? parseInt(raw, 10) : null;
      var host = el;
      var guard = 0;
      while (guard++ < 4 && host.parentNode && host.parentNode.nodeType === 1 && host.parentNode !== document.body) {
        var d = '';
        try { d = window.getComputedStyle(host.parentNode).display || ''; } catch (e) {}
        if (d.indexOf('grid') < 0 && d.indexOf('flex') < 0) break;
        host = host.parentNode;
      }
      host.parentNode.insertBefore(box, host.nextSibling);
      el.setAttribute('data-cp-result-done', '1');
      inline({
        host: box,
        index: idx === null ? undefined : idx,
        seed: location.pathname + '#' + i,
        subid: 'harutool',
        wide: true,
        tag: 'harutool_result'
      });
    }
  }

  function bootInline() {
    autoInline();
    /* 탭·아코디언으로 결과가 나중에 DOM에 들어오는 페이지를 위해 한 번 더 확인합니다. */
    setTimeout(autoInline, 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { auto(); bootInline(); });
  } else {
    auto();
    bootInline();
  }
})(window, document);
