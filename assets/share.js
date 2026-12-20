/* 하루툴 — 계산기 결과 공유 버튼 공통 도우미
   · 모바일(Web Share API 지원): navigator.share({ title, text, url }) 우선 호출
   · PC 등 미지원: 핵심 결과 요약 + URL을 클립보드에 복사하고 토스트 안내
   · GA4: gtag('event', 'result_share', { tool_name, method })
   사용법: HTShare.share({ tool: 'salary-2027', title: '...', text: '핵심 결과 요약', url: 'https://harutool.kr/tools/salary-2027.html' }) */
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

  function track(tool, method) {
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', 'result_share', { tool_name: tool, method: method }); return; } catch (e) {}
    }
    if (window.HT && typeof window.HT.event === 'function') {
      try { window.HT.event('result_share', { tool_name: tool, method: method }); } catch (e) {}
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
          track(tool, 'share');
        }, function (err) {
          /* 공유 창을 직접 닫은 경우까지 복사로 이어지지 않게 합니다. */
          if (err && err.name === 'AbortError') return;
          copyText(payload, doneMsg);
          track(tool, 'copy');
        });
      } catch (e) {
        copyText(payload, doneMsg);
        track(tool, 'copy');
      }
    } else {
      copyText(payload, doneMsg);
      track(tool, 'copy');
    }
  }

  window.HTShare = { share: share, toolName: toolName };
})();
