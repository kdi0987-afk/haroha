/* 티스토리 — 쿠팡 추천 카드(상시 노출·상품 롤링) 임베드
   스킨 HTML에서 [##_article_rep_desc_##] 바로 뒤에 이 한 줄만 넣으면 됩니다:
     <script src="https://harutool.kr/assets/tistory-card.js"></script>
   - 글 본문 아래에 대가성 문구 + 쿠팡 배너(폭에 맞춰 680×140 / 320×100, 없으면 접힘) + 추천 카드
   - 공감·구독(.container_postbtn)과 '다른 글'(.another_category)보다 위에 오도록 flex order 사용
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
    + '}';

  function addHead(tag, attrs, id) {
    if (document.getElementById(id)) return;
    var el = document.createElement(tag);
    el.id = id;
    for (var k in attrs) if (attrs.hasOwnProperty(k)) el.setAttribute(k, attrs[k]);
    document.head.appendChild(el);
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
