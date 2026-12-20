/* 티스토리 — 쿠팡 추천 카드(상시 노출·상품 롤링) 임베드
   스킨 HTML에서 [##_article_rep_desc_##] 바로 뒤에 이 한 줄만 넣으면 됩니다:
     <script src="https://harutool.kr/assets/tistory-card.js"></script>
   - 글 본문 아래에 대가성 문구 + 쿠팡 동적 배너(1066048, 폭에 맞춰 680×140 / 320×100)
   - 추천 카드(텍스트 대체)는 애드블록으로 배너가 막혔을 때에만 보입니다.
   - 공감·구독(.container_postbtn)과 '다른 글'(.another_category)보다 위에 오도록 flex order 사용
   - 롤링 상품 목록(2026-12-17 기준 15종, 고단가 9종 포함)은 하루툴 assets/recommend-card.js 하나에 있습니다.
   카드 엔진·스타일은 하루툴 쪽 파일 하나를 씁니다. */
(function () {
  'use strict';
  if (window.__cpTistory) return;
  window.__cpTistory = 1;

  var me = document.currentScript;
  var CARD_CSS = 'https://harutool.kr/assets/card.css';
  var ENGINE = 'https://harutool.kr/assets/recommend-card.js';
  var NOTE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

  var LAYOUT_CSS = '#article-view{display:flex;flex-direction:column}'
    + '#article-view>.tt_article_useless_p_margin{order:0}'
    + '#article-view>#cpbw{order:1}'
    + '#article-view>.container_postbtn{order:2}'
    + '#article-view>.another_category{order:3}'
    + '#cpbw{margin:16px 0 6px;padding:20px 22px 16px;max-width:100%;border:1.5px solid #E6EDEA;border-radius:22px;'
    + 'background:linear-gradient(180deg,#FFFCF6,#F3FBF7);box-sizing:border-box;clear:both}'
    + '#cpbw .cpbw-head{display:flex;align-items:center;gap:8px;margin:0 0 8px}'
    + '#cpbw .cpbw-head h2{margin:0;padding:0;border:0;font-size:17px;font-weight:700;line-height:1.3;color:#1F2A2A;letter-spacing:-0.02em}'
    + '#cpbw .cpbw-badge{font-size:10px;font-weight:700;letter-spacing:.08em;color:#5C6B68;background:#fff;'
    + 'border:1px solid #D8E4E0;border-radius:6px;padding:2px 7px}'
    + '#cpbw .cpbw-note{margin:0 0 14px;padding:0;font-size:14px;line-height:1.55;font-weight:700;color:#1f2a2a;letter-spacing:-0.01em}'
    + '#cpbw .cpbw-host{display:flex;justify-content:center;max-width:100%;overflow:hidden}'
    + '#cpbw .cpbw-host ins{display:inline-block;vertical-align:top}'
    + '#cpbw .cpbw-host iframe{display:block;border:0;max-width:100%}'
    + '#cpbw .cpbw-host[hidden]{display:none}'
    + '#cpbw.cp-nobanner .cpbw-note{margin-bottom:12px}'
    + '#cpbw .cp-fb{margin-top:16px}'
    + '#cpbw.cp-nobanner .cp-fb{margin-top:0}'
    + '@media (max-width:720px){'
    + '#cpbw{margin:14px 0 4px;padding:16px 14px 12px;border-radius:16px}'
    + '#cpbw .cpbw-head h2{font-size:16px}'
    + '#cpbw .cp-fb-item{padding:10px;gap:10px}'
    + '#cpbw .cp-fb-thumb{width:54px;height:54px}'
    + '#cpbw .cp-fb-txt b{font-size:13px}'
    + '}'
    + '.cpbw-mid{clear:both;margin:26px 0;padding:0;max-width:100%}'
    + '.cpbw-mid .cpm{margin:22px 0 !important;max-width:420px}'
    + '@media (max-width:860px){#article-view table{display:block;max-width:100%;overflow-x:auto;'
    + '-webkit-overflow-scrolling:touch}}';

  function addHead(tag, attrs, id) {
    if (document.getElementById(id)) return;
    var el = document.createElement(tag);
    el.id = id;
    for (var k in attrs) if (attrs.hasOwnProperty(k)) el.setAttribute(k, attrs[k]);
    document.head.appendChild(el);
  }

  /* ---------- 본문 중간(약 45% 지점) 인라인 카드 1장 ----------
     글 본문 안에 넣어서, 첫 표 뒤나 두 번째 소제목 앞 같은 자연스러운 자리에 붙입니다.
     한 글에 한 번만(data-cp-mid-done), 너무 짧은 글에는 넣지 않습니다. */
  function childList(el) {
    var kids = [], n;
    for (n = el.firstElementChild; n; n = n.nextElementSibling) kids.push(n);
    return kids;
  }

  function contentRoot(body) {
    var el = body, guard = 0;
    while (guard++ < 6) {
      var kids = childList(el);
      if (!kids.length) break;
      var total = 0, maxI = 0, maxH = -1, i, h;
      for (i = 0; i < kids.length; i++) {
        h = 0;
        try { h = kids[i].getBoundingClientRect().height || 0; } catch (e) {}
        if (!h) h = Math.min((kids[i].textContent || '').length, 800) * 0.4;
        total += h;
        if (h > maxH) { maxH = h; maxI = i; }
      }
      /* 글 전체가 감싸개 div 하나에 들어 있으면 그 안을 기준으로 봅니다.
         (자식이 1~2개뿐이거나, 한 덩어리가 60% 이상을 차지할 때) */
      if (childList(kids[maxI]).length < 1) break;
      if (kids.length >= 3 && (total <= 0 || maxH / total < 0.6)) break;
      el = kids[maxI];
    }
    return el;
  }

  function midAnchor(body) {
    var root = contentRoot(body);
    var kids = childList(root), i;
    if (kids.length < 3) return null;
    var total = 0, lens = [], sumText = 0;
    for (i = 0; i < kids.length; i++) {
      var h = 0;
      try { h = kids[i].getBoundingClientRect().height || 0; } catch (e) {}
      if (!h) h = Math.min((kids[i].textContent || '').length, 600) * 0.4;
      lens[i] = h;
      total += h;
      sumText += (kids[i].textContent || '').length;
    }
    if (sumText < 600 || total < 120) return null;
    var target = total * 0.45, run = 0, pos = -1;
    for (i = 0; i < kids.length; i++) {
      run += lens[i];
      if (run >= target) { pos = i; break; }
    }
    if (pos < 0) return null;
    run = 0;
    for (i = 0; i < kids.length; i++) {
      var hasTable = kids[i].tagName === 'TABLE' || !!kids[i].querySelector('table');
      var at = (run + lens[i]) / total;
      if (hasTable && at >= 0.3 && at <= 0.6) return { root: root, after: kids[i] };
      run += lens[i];
    }
    for (i = pos; i < kids.length; i++) if (/^H[23]$/.test(kids[i].tagName)) return { root: root, before: kids[i] };
    for (i = pos; i >= 0; i--) if (/^H[23]$/.test(kids[i].tagName)) return { root: root, after: kids[i] };
    return { root: root, after: kids[pos] };
  }

  function insertMid() {
    if (!window.__cpInline) return;
    var body = document.querySelector('#article-view .tt_article_useless_p_margin') ||
               document.querySelector('#article-view .contents_style') ||
               document.querySelector('.tt_article_useless_p_margin');
    if (!body) return;
    if (body.getAttribute('data-cp-mid-done')) return;
    var where = midAnchor(body);
    if (!where) {
      /* 앱 위젯처럼 한 덩어리가 본문 대부분을 차지하는 글은 그 덩어리 뒤에 붙입니다. */
      var kids = childList(body), lastGood = null, i;
      for (i = 0; i < kids.length; i++) {
        if (/cpbw/.test(String(kids[i].className || ''))) continue;
        if ((kids[i].textContent || '').trim().length > 200) lastGood = kids[i];
      }
      if (!lastGood) return;
      where = { root: body, after: lastGood };
    }
    body.setAttribute('data-cp-mid-done', '1');
    var box = document.createElement('aside');
    box.className = 'cpbw-mid';
    if (where.before) where.root.insertBefore(box, where.before);
    else where.root.insertBefore(box, where.after.nextSibling);
    window.__cpInline({
      host: box,
      seed: location.pathname + '#mid',
      subid: 'harutistory',
      tag: 'tistory_mid'
    });
    settleMid(body, box);
  }

  function settleMid(body, box) {
    function fix() {
      if (!document.body.contains(box)) return;
      var h = body.offsetHeight;
      if (!h) return;
      var at = (box.getBoundingClientRect().top + window.scrollY - (body.getBoundingClientRect().top + window.scrollY)) / h;
      if (at >= 0.28 && at <= 0.68) return;
      var where = midAnchor(body);
      if (!where) return;
      if (where.before) where.root.insertBefore(box, where.before);
      else where.root.insertBefore(box, where.after.nextSibling);
    }
    if (document.readyState === 'complete') setTimeout(fix, 500);
    else window.addEventListener('load', function () { setTimeout(fix, 500); });
    setTimeout(fix, 4000);
  }

  function build() {
    if (document.getElementById('cpbw')) return;
    if (!/^\/(?:\d+|manage|entry)/.test(location.pathname) && !document.getElementById('article-view')) return;
    addHead('link', { rel: 'stylesheet', href: CARD_CSS }, 'cpCardCss');
    var st = document.createElement('style');
    st.id = 'cpbwLayout';
    st.appendChild(document.createTextNode(LAYOUT_CSS));
    document.head.appendChild(st);

    var block = document.createElement('div');
    block.className = 'cpbw';
    block.id = 'cpbw';
    block.innerHTML = '<div class="cpbw-head"><h2>오늘의 추천 상품</h2><span class="cpbw-badge">광고</span></div>'
      + '<p class="cpbw-note">' + NOTE + '</p>'
      + '<div class="cpbw-host" id="cpbwHost"></div>'
      + '<div class="cp-fb" id="cpbwFb"></div>';

    var anchor = me && me.parentNode ? me : null;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(block, anchor.nextSibling);
    else {
      var view = document.getElementById('article-view');
      if (!view) return;
      view.appendChild(block);
    }

    var host = document.getElementById('cpbwHost');
    var loaded = 0;
    function drawBanner() {
      if (loaded) return;
      loaded = 1;
      if (!window.PartnersCoupang) return;
      var avail = host.clientWidth || window.innerWidth || 600;
      var size = avail >= 672 ? ['680', '140'] : (avail >= 312 ? ['320', '100'] : ['100%', '100']);
      try {
        new window.PartnersCoupang.G({
          id: 1066048, template: 'carousel', trackingCode: 'AF3461845',
          subId: 'harutistory', width: size[0], height: size[1],
          tsource: '', container: host
        });
      } catch (e) {}
    }

    window.__cpCardMount({
      wrap: block,
      banner: host,
      card: document.getElementById('cpbwFb'),
      lead: '이 글과 함께 보면 좋은 것들을 골라봤어요.',
      tag: 'tistory_article'
    });

    var g = document.createElement('script');
    g.src = 'https://ads-partners.coupang.com/g.js';
    g.onload = drawBanner;
    g.onerror = function () { window.__cpBannerError = 1; };
    document.head.appendChild(g);

    insertMid();

    if (!window.__cpCardMount) {
      var e = document.createElement('script');
      e.src = ENGINE;
      e.onload = function () {
        window.__cpCardMount({
          wrap: block,
          banner: host,
          card: document.getElementById('cpbwFb'),
          lead: '이 글과 함께 보면 좋은 것들을 골라봤어요.',
          tag: 'tistory_article'
        });
      };
      document.head.appendChild(e);
    }
  }

  /* 엔진을 먼저 받아 두고, 준비되면 블록을 만듭니다(순서 문제 없이). */
  function start() {
    if (window.__cpCardMount) { build(); return; }
    var s = document.createElement('script');
    s.src = ENGINE;
    s.onload = build;
    s.onerror = build;
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
