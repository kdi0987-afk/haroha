/* 매일툴 — 포털 검색 · 카테고리 필터 (의존성 없음) */
(function () {
  'use strict';

  var grid = document.getElementById('toolGrid');
  if (!grid) return;

  var input = document.getElementById('q');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[data-cat]'));
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.tool'));
  var empty = document.getElementById('empty');
  var countEl = document.getElementById('count');
  var total = cards.length;
  var state = { q: '', cat: 'all' };

  function norm(s) {
    return (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  /* 카드마다 검색용 문자열을 미리 만든다 */
  cards.forEach(function (card) {
    card._hay = norm([
      card.getAttribute('data-keys') || '',
      card.querySelector('.tool-title') ? card.querySelector('.tool-title').textContent : '',
      card.querySelector('.tool-desc') ? card.querySelector('.tool-desc').textContent : '',
      card.querySelector('.tool-tags') ? card.querySelector('.tool-tags').textContent : ''
    ].join(' '));
    card._cat = card.getAttribute('data-cat') || '';
  });

  function apply() {
    var q = norm(state.q);
    var shown = 0;
    var terms = q ? q.split(' ') : [];

    cards.forEach(function (card) {
      var okCat = state.cat === 'all' || card._cat === state.cat;
      var okQ = true;
      for (var i = 0; i < terms.length; i++) {
        if (terms[i] && card._hay.indexOf(terms[i]) === -1) { okQ = false; break; }
      }
      var show = okCat && okQ;
      card.hidden = !show;
      if (show) shown++;
    });

    tabs.forEach(function (t) {
      t.setAttribute('aria-pressed', t.getAttribute('data-cat') === state.cat ? 'true' : 'false');
    });

    if (empty) empty.classList.toggle('on', shown === 0);
    if (countEl) {
      countEl.innerHTML = '<b>' + shown + '</b> / ' + total + '개 툴';
    }
    if (input) {
      var msg = shown === 0
        ? '검색 결과가 없습니다.'
        : (q || state.cat !== 'all')
          ? shown + '개 툴을 찾았습니다.'
          : '전체 ' + total + '개 툴.';
      var live = document.getElementById('searchStatus');
      if (live) live.textContent = msg;
    }
    syncUrl(q);
  }

  function syncUrl(q) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var params = new URLSearchParams(window.location.search);
      if (q) { params.set('q', state.q); } else { params.delete('q'); }
      if (state.cat !== 'all') { params.set('cat', state.cat); } else { params.delete('cat'); }
      var qs = params.toString();
      window.history.replaceState(null, '', qs ? '?' + qs : window.location.pathname);
    } catch (e) { /* file:// 등에서는 주소만 그대로 둔다 */ }
  }

  /* 시작 상태: 주소의 ?q= ?cat= 반영 */
  try {
    var sp = new URLSearchParams(window.location.search);
    if (sp.get('q')) state.q = sp.get('q');
    if (sp.get('cat')) state.cat = sp.get('cat');
  } catch (e) {}
  if (input) input.value = state.q;

  if (input) {
    input.addEventListener('input', function () { state.q = input.value; apply(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { input.value = ''; state.q = ''; apply(); }
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      state.cat = t.getAttribute('data-cat') || 'all';
      apply();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-quick]'), function (btn) {
    btn.addEventListener('click', function () {
      state.q = btn.getAttribute('data-quick') || '';
      state.cat = 'all';
      if (input) { input.value = state.q; input.focus(); }
      apply();
    });
  });

  var reset = document.getElementById('emptyReset');
  if (reset) {
    reset.addEventListener('click', function () {
      state.q = '';
      state.cat = 'all';
      if (input) { input.value = ''; input.focus(); }
      apply();
    });
  }

  apply();
})();
