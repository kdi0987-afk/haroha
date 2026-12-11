/* 매일툴즈 — 계산기 공통 도우미 (숫자 포맷 · 콤마 입력 · 복사 · 토스트) */
(function () {
  'use strict';
  if (window.MT) return;

  var nf = new Intl.NumberFormat('ko-KR');

  function n(v) {
    var x = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
    return isFinite(x) ? x : 0;
  }

  function fmt(v) {
    return nf.format(Math.round(Number(v) || 0));
  }

  function won(v) {
    return fmt(v) + '원';
  }

  /* 3자리 콤마 입력 + 커서 위치 보존 */
  function bindComma(el, onChange) {
    if (!el) return;
    el.addEventListener('input', function () {
      var raw = el.value;
      var before = el.selectionStart == null ? raw.length : el.selectionStart;
      var digitsBefore = raw.slice(0, before).replace(/[^0-9]/g, '').length;
      var digits = raw.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
      el.value = digits ? nf.format(Number(digits)) : '';
      var pos = 0, seen = 0;
      if (digits) {
        while (pos < el.value.length && seen < digitsBefore) {
          if (/[0-9]/.test(el.value.charAt(pos))) seen++;
          pos++;
        }
      }
      try { el.setSelectionRange(pos, pos); } catch (e) {}
      if (typeof onChange === 'function') onChange();
    });
    el.addEventListener('change', function () {
      if (typeof onChange === 'function') onChange();
    });
  }

  var toastEl = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    window.clearTimeout(toastEl._t);
    toastEl._t = window.setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  }

  function copy(text, doneMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      if (ok) { toast(doneMsg || '복사했어요. 붙여넣기만 하세요!'); }
      else { toast('복사에 실패했어요. 아래 내용을 직접 선택해 주세요.'); }
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        toast(doneMsg || '복사했어요. 붙여넣기만 하세요!');
      }, fallback);
    } else {
      fallback();
    }
  }

  window.MT = { n: n, fmt: fmt, won: won, bindComma: bindComma, toast: toast, copy: copy };
})();
