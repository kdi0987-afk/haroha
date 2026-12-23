/* 하루툴 — 계산기 결과 공유 버튼 공통 도우미
   · HTShare.share(opts)     : 텍스트 + 링크 공유 (Web Share API / 클립보드 복사)
   · HTShare.shareCard(opts) : 결과 공유 카드(Canvas PNG)를 그려 저장·공유
       - 카드에는 연봉·월급 같은 민감한 원시 입력값을 넣지 않고 구간·비율·요약 지표만 담습니다.
       - 모바일(파일 공유 지원): navigator.share({ files }) 로 이미지+문구 공유
       - PC·미지원: PNG 다운로드 + 공유 문구·링크(utm_source=share_card) 클립보드 복사
   · GA4: gtag('event', 'result_share', { tool_name, method, share_type: 'text' | 'card_image' })
   사용법:
     HTShare.share({ tool: 'salary-2027', title: '...', text: '핵심 결과 요약', url: 'https://harutool.kr/tools/salary-2027.html' })
     HTShare.shareCard({
       tool: 'salary-2027',
       title: '2027 월 실수령 구간 확인 완료',        // 카드 제목 (최대 2줄)
       subtitle: '변동폭 +2만 원대 · 공제율 13.2%',   // 카드 부제
       cells: [                                      // 정확히 5칸 (Wordle 방식)
         { tone: 'green', value: '300만', label: '월 실수령' },
         { tone: 'yellow', value: '+2만', label: '월 변동폭' },
         { tone: 'white', value: '13.2%', label: '공제율' },
         { tone: 'green', value: '0.4%', label: '손익분기' },
         { tone: 'green', value: '+24만', label: '연간 변동' }
       ],
       text: '여러 줄 요약 문구(민감값 없음)',
       url: 'https://harutool.kr/tools/salary-2027.html'
     })
*/
(function () {
  'use strict';
  if (window.HTShare) return;

  function toolName(fallback) {
    if (fallback) return fallback;
    var meta = document.querySelector('meta[name="ht-tool"]');
    if (meta && meta.content) return meta.content;
    var m = /\/tools\/([a-z0-9-]+)\.html$/i.exec(location.pathname);
    return m ? m[1] : 'unknown';
  }

  function track(tool, method, shareType) {
    var p = { tool_name: tool, method: method };
    if (shareType) p.share_type = shareType;
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', 'result_share', p); return; } catch (e) {}
    }
    if (window.HT && typeof window.HT.event === 'function') {
      try { window.HT.event('result_share', p); } catch (e) {}
    }
  }

  function toast(msg) {
    if (window.MT && typeof window.MT.toast === 'function') { window.MT.toast(msg); return; }
    var t = document.getElementById('ysToast');
    if (t) {
      t.textContent = msg;
      t.classList.add('on');
      window.clearTimeout(t._h);
      t._h = window.setTimeout(function () { t.classList.remove('on'); }, 2400);
      return;
    }
    var el = document.getElementById('htShareToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'htShareToast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);background:rgba(31,42,42,.95);'
        + 'color:#fff;border-radius:14px;padding:13px 18px;font-size:13.5px;font-weight:600;box-shadow:0 12px 30px rgba(0,0,0,.18);'
        + 'opacity:0;pointer-events:none;transition:all .22s ease;z-index:80;max-width:calc(100vw - 40px);text-align:center';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%,0)';
    window.clearTimeout(el._t);
    el._t = window.setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%,20px)';
    }, 2400);
  }

  function copyText(text, doneMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      if (ok) toast(doneMsg);
      else toast('복사에 실패했어요. 결과를 직접 선택해 주세요.');
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(doneMsg); }, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- 공유 URL에 UTM 붙이기 ---------- */
  function withUtm(url, source) {
    try {
      var u = new URL(url, location.href);
      u.searchParams.set('utm_source', source || 'share_card');
      return u.toString();
    } catch (e) {
      return url;
    }
  }

  /* ---------- 구간(밴드) 도우미 — 원시 금액 대신 구간만 ---------- */
  function moneyBand(v) {
    var a = Math.abs(Number(v) || 0);
    if (a >= 1000000) return Math.floor(a / 1000000) * 100 + '만';
    if (a >= 100000) return Math.floor(a / 100000) * 10 + '만';
    if (a >= 10000) return Math.floor(a / 10000) + '만';
    if (a >= 1000) return Math.floor(a / 1000) + '천';
    return '0';
  }
  function changeBand(v) {
    var x = Number(v) || 0;
    var a = Math.abs(x);
    if (a < 10000) return '±0만';
    return (x > 0 ? '+' : '\u2212') + Math.floor(a / 10000) + '만';
  }
  function changeBandWon(v) {
    var x = Number(v) || 0;
    var a = Math.abs(x);
    if (a < 10000) return '1만 원 미만';
    return (x > 0 ? '+' : '\u2212') + Math.floor(a / 10000) + '만 원대';
  }

  /* ---------- 텍스트 공유 ---------- */
  /* opts: { tool, title, text(핵심 결과 요약·URL 제외), url } */
  function share(opts) {
    opts = opts || {};
    var tool = toolName(opts.tool);
    var url = opts.url || (location.origin + location.pathname);
    var text = String(opts.text || '').replace(/\s+$/, '');
    var title = opts.title || document.title;
    var payload = text.indexOf(url) >= 0 ? text : (text ? text + '\n\n' : '') + url;
    var doneMsg = '결과와 링크를 복사했어요. 붙여넣기만 하세요!';

    if (typeof navigator.share === 'function') {
      var data = { title: title, text: text, url: url };
      try {
        navigator.share(data).then(function () {
          track(tool, 'share', 'text');
        }, function (err) {
          /* 공유 창을 직접 닫은 경우까지 복사로 이어지지 않게 합니다. */
          if (err && err.name === 'AbortError') return;
          copyText(payload, doneMsg);
          track(tool, 'copy', 'text');
        });
      } catch (e) {
        copyText(payload, doneMsg);
        track(tool, 'copy', 'text');
      }
    } else {
      copyText(payload, doneMsg);
      track(tool, 'copy', 'text');
    }
  }

  /* ---------- 결과 공유 카드 (Canvas PNG) ---------- */
  var CARD_W = 1080, CARD_H = 1080;
  var FONT = '"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
  var C = {
    paper1: '#FDF5EA', paper2: '#ECF7F1',
    card: '#FFFFFF', border: '#EEE7D8',
    ink: '#1F2A2A', ink2: '#4F5A59', mut: '#7B8583', mut2: '#96A09E',
    mint: '#3AA88A', mintDark: '#2E8E76', mintSoft: '#E6F6F0',
    yellow: '#FFD451',
    whiteCell: '#F4EFE3', whiteCellBorder: '#E3DBC9', line: '#ECE6D9'
  };

  function fontStr(weight, size) { return weight + ' ' + size + 'px ' + FONT; }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxW, weight, size, min) {
    var s = size;
    var floor = min || 14;
    for (;;) {
      ctx.font = fontStr(weight, s);
      if (ctx.measureText(text).width <= maxW || s <= floor) break;
      s -= 1;
    }
    return s;
  }

  function wrapText(ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      var words = para.split(' ');
      var line = '';
      words.forEach(function (w) {
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; return; }
        if (line) { out.push(line); line = ''; }
        if (ctx.measureText(w).width <= maxW) { line = w; return; }
        var cur = '';
        for (var i = 0; i < w.length; i++) {
          if (cur && ctx.measureText(cur + w[i]).width > maxW) { out.push(cur); cur = w[i]; }
          else cur += w[i];
        }
        line = cur;
      });
      out.push(line);
    });
    return out;
  }

  function balancedTwo(ctx, text, maxW) {
    var words = String(text || '').split(' ');
    if (words.length < 3) return null;
    var best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(' ');
      var b = words.slice(i).join(' ');
      var wa = ctx.measureText(a).width;
      var wb = ctx.measureText(b).width;
      if (wa <= maxW && wb <= maxW) {
        var score = Math.max(wa, wb);
        if (!best || score < best.score - 1) best = { lines: [a, b], score: score };
      }
    }
    return best ? best.lines : null;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateStamp(d) {
    d = d || new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }

  function cardLink(opts) {
    var url = withUtm(opts.url || (location.origin + location.pathname), opts.utm || 'share_card');
    try {
      var u = new URL(url);
      return { url: url, path: u.pathname + u.search };
    } catch (e) {
      return { url: url, path: url };
    }
  }

  function renderCard(opts) {
    opts = opts || {};
    var cells = (opts.cells || []).slice(0, 5);
    var link = cardLink(opts);
    var cv = document.createElement('canvas');
    cv.width = CARD_W; cv.height = CARD_H;
    var ctx = cv.getContext('2d');

    /* 배경: 따뜻한 크림 → 연한 민트 */
    var g = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    g.addColorStop(0, C.paper1);
    g.addColorStop(1, C.paper2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    /* 흰 카드 */
    ctx.save();
    ctx.shadowColor = 'rgba(31,42,42,.12)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = C.card;
    rr(ctx, 36, 36, 1008, 1008, 56);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = C.border;
    ctx.lineWidth = 2;
    rr(ctx, 37, 37, 1006, 1006, 55);
    ctx.stroke();

    var X = 100, W = 880;

    /* 상단 배지: 하루툴 결과 카드 */
    ctx.fillStyle = C.mintSoft;
    rr(ctx, X, 96, 296, 60, 30);
    ctx.fill();
    ctx.fillStyle = C.mint;
    rr(ctx, X + 26, 114, 24, 24, 7);
    ctx.fill();
    ctx.fillStyle = C.mintDark;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = fontStr(700, 28);
    ctx.fillText('하루툴 결과 카드', X + 64, 127);

    /* 상단 오른쪽 미니 3칸 (🟩🟨⬜) */
    var mini = [C.mint, C.yellow, C.whiteCell];
    for (var mi = 0; mi < 3; mi++) {
      var mx = X + W - 110 + mi * 40;
      if (mi === 2) {
        ctx.fillStyle = mini[mi];
        rr(ctx, mx, 111, 30, 30, 9); ctx.fill();
        ctx.strokeStyle = C.whiteCellBorder; ctx.lineWidth = 2;
        rr(ctx, mx + 1, 112, 28, 28, 8); ctx.stroke();
      } else {
        ctx.fillStyle = mini[mi];
        rr(ctx, mx, 111, 30, 30, 9); ctx.fill();
      }
    }

    /* 제목 (최대 2줄) */
    var titleSize = 62;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = fontStr(700, titleSize);
    var tLines = wrapText(ctx, opts.title || '', W);
    if (tLines.length === 2) {
      var balanced = balancedTwo(ctx, opts.title || '', W);
      if (balanced) tLines = balanced;
    }
    while (tLines.length > 2 && titleSize > 44) {
      titleSize -= 2;
      ctx.font = fontStr(700, titleSize);
      tLines = wrapText(ctx, opts.title || '', W);
    }
    if (tLines.length > 2) tLines = tLines.slice(0, 2);
    var tTop = 236;
    ctx.fillStyle = C.ink;
    for (var ti = 0; ti < tLines.length; ti++) {
      ctx.fillText(tLines[ti], X, tTop + ti * (titleSize + 12));
    }
    var lastTitleY = tTop + (tLines.length - 1) * (titleSize + 12);

    /* 부제 */
    var sub = String(opts.subtitle || '');
    var subY = lastTitleY + 62;
    if (sub) {
      var subSize = fitText(ctx, sub, W, 600, 36, 22);
      ctx.font = fontStr(600, subSize);
      ctx.fillStyle = C.mintDark;
      ctx.fillText(sub, X, subY);
    }

    /* 5칸 (Wordle 방식) */
    var tones = {
      green: { bg: C.mint, fg: '#FFFFFF', border: null },
      yellow: { bg: C.yellow, fg: C.ink, border: null },
      white: { bg: C.whiteCell, fg: C.ink2, border: C.whiteCellBorder }
    };
    var CW = 162, GAP = 17.5, CY = 452, CH = 162;
    for (var c = 0; c < cells.length; c++) {
      var cell = cells[c] || {};
      var t = tones[cell.tone] || tones.white;
      var cx = X + c * (CW + GAP);
      ctx.fillStyle = t.bg;
      rr(ctx, cx, CY, CW, CH, 34);
      ctx.fill();
      if (t.border) {
        ctx.strokeStyle = t.border;
        ctx.lineWidth = 2;
        rr(ctx, cx + 1, CY + 1, CW - 2, CH - 2, 33);
        ctx.stroke();
      }
      var val = String(cell.value == null ? '' : cell.value);
      var vs = fitText(ctx, val, CW - 26, 700, 50, 20);
      ctx.font = fontStr(700, vs);
      ctx.fillStyle = t.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(val, cx + CW / 2, CY + CH / 2 + 2);

      var lab = String(cell.label || '');
      var ls = fitText(ctx, lab, CW + GAP * 2 - 6, 600, 25, 15);
      ctx.font = fontStr(600, ls);
      ctx.fillStyle = C.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(lab, cx + CW / 2, CY + CH + 42);
    }

    /* 안심 문구 */
    var note = opts.note || '입력한 금액은 담지 않았어요 · 구간과 비율만 요약';
    var ns = fitText(ctx, note, W, 500, 26, 18);
    ctx.font = fontStr(500, ns);
    ctx.fillStyle = C.mut;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(note, X + W / 2, 742);

    /* 구분선 */
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X, 800);
    ctx.lineTo(X + W, 800);
    ctx.stroke();

    /* 하단: harutool.kr · 날짜 · UTM 링크 */
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.mintDark;
    ctx.font = fontStr(700, 54);
    ctx.fillText('harutool.kr', X, 896);

    ctx.textAlign = 'right';
    ctx.fillStyle = C.mut;
    ctx.font = fontStr(600, 30);
    ctx.fillText(dateStamp(opts.date ? new Date(opts.date) : new Date()), X + W, 892);

    var pathText = opts.linkText || link.path;
    var ps = fitText(ctx, pathText, W, 500, 24, 16);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.mut2;
    ctx.font = fontStr(500, ps);
    ctx.fillText(pathText, X, 950);

    return cv;
  }

  function downloadBlob(blob, name) {
    try {
      var u = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = u;
      a.download = name || 'harutool-result-card.png';
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(function () {
        try { document.body.removeChild(a); URL.revokeObjectURL(u); } catch (e) {}
      }, 2000);
      return true;
    } catch (e) {
      return false;
    }
  }

  function shareCard(opts) {
    opts = opts || {};
    var tool = toolName(opts.tool);
    var link = cardLink(opts);
    var url = link.url;
    var text = String(opts.text || '').replace(/\s+$/, '');
    var payload = text ? text + '\n\n' + url : url;
    var title = opts.shareTitle || opts.title || document.title;
    var fileName = opts.fileName || 'harutool-result-card.png';

    var canvas = null;
    try { canvas = renderCard(opts); } catch (e) { canvas = null; }
    if (!canvas || typeof canvas.toBlob !== 'function') {
      copyText(payload, '공유 문구와 링크를 복사했어요. 붙여넣기만 하세요!');
      track(tool, 'copy', 'card_image');
      return;
    }

    function saveAndCopy(blob) {
      downloadBlob(blob, fileName);
      copyText(payload, '결과 카드를 저장하고 공유 문구를 복사했어요. 붙여넣기만 하세요!');
      track(tool, 'copy', 'card_image');
    }

    canvas.toBlob(function (blob) {
      if (!blob) {
        copyText(payload, '공유 문구와 링크를 복사했어요. 붙여넣기만 하세요!');
        track(tool, 'copy', 'card_image');
        return;
      }
      var file = null;
      try { file = new File([blob], fileName, { type: 'image/png' }); } catch (e) {}
      var canFiles = false;
      try {
        canFiles = !!(file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
      } catch (e) {}

      if (canFiles) {
        try {
          navigator.share({ files: [file], title: title, text: payload }).then(function () {
            track(tool, 'share', 'card_image');
            toast('결과 카드를 공유했어요!');
          }, function (err) {
            if (err && err.name === 'AbortError') return;
            saveAndCopy(blob);
          });
        } catch (e) {
          saveAndCopy(blob);
        }
      } else {
        saveAndCopy(blob);
      }
    }, 'image/png');
  }

  window.HTShare = {
    share: share,
    shareCard: shareCard,
    renderCard: renderCard,
    moneyBand: moneyBand,
    changeBand: changeBand,
    changeBandWon: changeBandWon,
    toolName: toolName
  };
})();
