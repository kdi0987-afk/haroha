/* 구글 블로거 — 쿠팡 추천 카드(상시 노출·상품 롤링) 임베드
   가젯(HTML/JavaScript)에 이 한 줄만 넣으면 됩니다:
     <script src="https://harutool.kr/assets/blogger-card.js"></script>
   - 사이드바: 대가성 문구 + 250×250 쿠팡 동적 배너(1066051) + 추천 카드
   - 개별 글: 본문(.post-body) 끝에 같은 블록을 붙입니다(680×140 / 320×100, 1066051).
   - 추천 카드(텍스트 대체)는 애드블록으로 배너가 막혔을 때에만 보입니다.
   - 롤링 상품 목록(2026-12-17 기준 15종, 고단가 9종 포함)은 이 파일이 아니라 하루툴의
     assets/recommend-card.js 하나에 있습니다 — 거기를 고치면 하루툴·블로거·티스토리에 함께 반영됩니다.
   카드 엔진·스타일은 하루툴 쪽 파일 하나를 씁니다(수정하면 세 채널에 함께 반영). */
(function () {
  'use strict';
  if (window.__cpBlogger) return;
  window.__cpBlogger = 1;

  var CARD_CSS = 'https://harutool.kr/assets/card.css';
  var ENGINE = 'https://harutool.kr/assets/recommend-card.js';
  var NOTE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';
  var NOTE_STYLE = 'margin:0 0 10px;padding:8px 10px;background:#fff7e8;border:1px solid #f0d6a4;border-radius:8px;'
    + 'font-size:14px;line-height:1.5;font-weight:600;color:#1f2a2a;text-align:left;word-break:keep-all;letter-spacing:-0.2px;';

  function addCss() {
    if (document.getElementById('cpCardCss')) return;
    var l = document.createElement('link');
    l.id = 'cpCardCss';
    l.rel = 'stylesheet';
    l.href = CARD_CSS;
    document.head.appendChild(l);
  }

  function cardBlock(idSuffix, noteStyle, lead) {
    var d = document.createElement('div');
    d.className = 'cpbw';
    d.id = 'cpbw' + idSuffix;
    d.innerHTML = '<p class="cpbw-note" style="' + noteStyle + '">' + NOTE + '</p>'
      + '<div class="cpbw-host" id="cpbwHost' + idSuffix + '" style="margin:0 auto;line-height:0;text-align:center"></div>'
      + '<div class="cp-fb" id="cpbwFb' + idSuffix + '"></div>';
    return d;
  }

  function banner(host, id, w, h) {
    var s = document.createElement('script');
    s.src = 'https://ads-partners.coupang.com/g.js';
    s.onload = function () {
      try {
        new window.PartnersCoupang.G({
          id: id, template: 'carousel', trackingCode: 'AF3461845',
          subId: 'harugbl12', width: String(w), height: String(h), container: host
        });
      } catch (e) {}
    };
    s.onerror = function () { window.__cpBannerError = 1; };
    document.head.appendChild(s);
  }

  function sidebar() {
    var side = document.getElementById('HTML3') || (document.currentScript && document.currentScript.parentNode);
    if (!side || document.getElementById('cpbwSide')) return;
    var block = cardBlock('Side', NOTE_STYLE);
    block.id = 'cpbwSide';
    block.setAttribute('data-cp', 'sidebar');
    side.appendChild(block);

    var host = document.getElementById('cpbwHostSide');
    /* 테마에 따라 사이드바 폭이 214px(드로어)~284px입니다. 250px 배너가 물리적으로 안 들어가면
       같은 크기로 그린 뒤 비율을 줄여 잘리지 않게 합니다. */
    var avail = block.clientWidth || side.clientWidth || 250;
    if (avail >= 250) {
      host.style.width = '250px';
      banner(host, 1066051, 250, 250);
    } else {
      var sc = Math.max(0.5, avail / 250);
      host.style.width = '250px';
      host.style.transformOrigin = 'top left';
      host.style.transform = 'scale(' + sc.toFixed(4) + ')';
      banner(host, 1066051, 250, 250);
    }

    window.__cpCardMount({
      wrap: block,
      banner: host,
      card: document.getElementById('cpbwFbSide'),
      lead: '함께 보면 좋은 것들을 골라봤어요.',
      tag: 'blogger_sidebar'
    });
  }

  function post() {
    if (!/\bitem-view\b/.test(document.body.className)) return;
    var body = document.querySelector('.post-body') || document.querySelector('.entry-content');
    if (!body || document.getElementById('cpbwPost')) return;
    var st = document.createElement('style');
    st.id = 'cpbwPostStyle';
    st.appendChild(document.createTextNode(
      '.cpbw-post{margin:30px 0 6px;padding-top:18px;border-top:1px solid #E9EEEC;clear:both;'
      + 'font-family:"Pretendard Variable",Pretendard,-apple-system,"Malgun Gothic",sans-serif}'
      + '.cpbw-post .cpbw-note{margin:0 0 12px;padding:8px 10px;background:#fff7e8;border:1px solid #f0d6a4;'
      + 'border-radius:8px;font-size:14px;line-height:1.5;font-weight:600;color:#1f2a2a;text-align:left;'
      + 'word-break:keep-all;letter-spacing:-.2px}'
      + '.cpbw-post .cpbw-host{max-width:100%;margin:0 auto;line-height:0;text-align:center}'
      + '.cpbw-post .cpbw-host iframe{display:block;border:0;margin:0 auto;max-width:100%}'
      + '.cpbw-post .cpbw-host[hidden]{display:none}'
      + '.cpbw-post .cpbw-host:not([hidden])+.cp-fb{margin-top:16px}'
      + '.cpbw-post .cp-fb-thumb{width:64px;height:64px}'
      + '.cpbw-post .cp-fb-txt b{font-size:14px}'
      + '@media (max-width:860px){.post-body table,.entry-content table{display:block;max-width:100%;'
      + 'overflow-x:auto;-webkit-overflow-scrolling:touch}}'
    ));
    document.head.appendChild(st);

    var wide = (body.clientWidth || document.documentElement.clientWidth || 0) >= 700;
    var W = wide ? 680 : 320, H = wide ? 140 : 100;

    var block = cardBlock('Post', NOTE_STYLE);
    block.className = 'cpbw cpbw-post';
    block.id = 'cpbwPost';
    body.appendChild(block);

    var host = document.getElementById('cpbwHostPost');
    host.style.width = W + 'px';
    banner(host, 1066051, W, H);

    window.__cpCardMount({
      wrap: block,
      banner: host,
      card: document.getElementById('cpbwFbPost'),
      lead: '이 글과 함께 보면 좋은 것들을 골라봤어요.',
      tag: 'blogger_post'
    });

    insertMid(body);
  }

  /* ---------- 본문 중간(약 45% 지점) 인라인 카드 1장 ----------
     - 본문 첫 표 뒤 또는 두 번째 소제목 앞 등, 글이 끊기는 자리에 넣습니다.
     - 한 글에 한 번만(data-cp-mid-done), 짧은 글에는 넣지 않습니다. */
  function childList(el) {
    var kids = [], n;
    for (n = el.firstElementChild; n; n = n.nextElementSibling) kids.push(n);
    return kids;
  }

  /* 본문이 div 하나로 감싸인 스킨도 있어서, 자식이 2개 이하면 그 안으로 한 단계 들어갑니다. */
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

  function insertMid(body) {
    if (!window.__cpInline) return;
    if (body.getAttribute('data-cp-mid-done')) return;
    body.setAttribute('data-cp-mid-done', '1');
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
    if (!document.getElementById('cpbwMidStyle')) {
      var st = document.createElement('style');
      st.id = 'cpbwMidStyle';
      st.appendChild(document.createTextNode(
        '.cpbw-mid{clear:both;margin:26px 0;padding:0;max-width:100%}'
        + '.cpbw-mid .cpm{margin:22px 0;max-width:420px}'
      ));
      document.head.appendChild(st);
    }
    var box = document.createElement('aside');
    box.className = 'cpbw-mid';
    if (where.before) where.root.insertBefore(box, where.before);
    else if (where.after && where.after.parentNode === where.root) where.root.insertBefore(box, where.after.nextSibling);
    else where.root.appendChild(box);
    window.__cpInline({
      host: box,
      seed: location.pathname + '#mid',
      subid: 'harugbl12',
      tag: 'blogger_mid'
    });
    settleMid(body, box);
  }

  /* 이미지가 늦게 로딩되면 본문 높이가 바뀌어 카드가 끝으로 밀릴 수 있어서,
     load 뒤 한 번만 자리를 다시 잡습니다(이미 30~65% 안이면 그대로). */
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

  var waiters = [];
  function withEngine(fn) {
    addCss();
    if (window.__cpCardMount) { fn(); return; }
    waiters.push(fn);
    if (window.__cpEngineLoading) return;
    window.__cpEngineLoading = 1;
    var s = document.createElement('script');
    s.src = ENGINE;
    s.onload = function () {
      var list = waiters.slice();
      waiters.length = 0;
      for (var i = 0; i < list.length; i++) {
        if (window.__cpCardMount) list[i]();
      }
    };
    document.head.appendChild(s);
  }

  function start() {
    withEngine(sidebar);
    withEngine(post);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
