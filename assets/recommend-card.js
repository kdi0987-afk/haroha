/* 쿠팡 추천 카드 — 상시 노출 + 상품 롤링 (하루툴·구글 블로거·티스토리 공통 엔진)
   - 애드블록이 없으면 위쪽 쿠팡 배너와 함께, 있으면 배너 자리를 접고 카드만 보여 줍니다.
   - 상품 6종을 2개(모바일 1개)씩 5초마다 넘깁니다. 점·이전/다음 버튼으로 직접 넘길 수 있습니다.
   - 공정위 대가성 문구는 카드 위(페이지 마크업)에 항상 남아 있습니다. */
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
    }
  ];

  var ICO = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2 2 2 0 0 1 2-2h4.5A1.5 1.5 0 0 1 20 5.5v12A1.5 1.5 0 0 1 18.5 19H14a2 2 0 0 0-2 2 2 2 0 0 0-2-2H5.5A1.5 1.5 0 0 1 4 17.5z"/><path d="M12 6v15"/></svg>',
    ledger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12.5h6"/></svg>'
  };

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

    function keepBanner() {
      bannerSettled = true;
      wrap.classList.remove('cp-nobanner');
      if (banner) banner.hidden = false;
    }

    function hideBanner() {
      if (bannerSettled) return;
      wrap.classList.add('cp-nobanner');
      if (banner) banner.hidden = true;
    }

    if (!banner) {
      wrap.classList.add('cp-nobanner');
    } else {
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

  window.__cpCardMount = mount;
  window.__cpCardProducts = PRODUCTS;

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', auto);
  } else {
    auto();
  }
})(window, document);
