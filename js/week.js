/* =====================================================================
   «Your body changes every week» — js/week.js (секція #week, префікс .wk)
   * Вкладки Planning / Pregnant / After birth (role="tab", стрілки ←/→, Home/End).
   * Повзунок тижня 1–40: <input type="range"> 0…1000. Шкала кусково-лінійна,
     щоб тиждень 24 стояв посередині, як у Figma (1–24 → ліва половина, 24–40 → права).
     Клавіші ←/→/↑/↓ — ±1 тиждень, PageUp/PageDown — ±4, Home/End — 1/40.
   * Автоперемикання (коментар дизайнерки «автоматом переключається, але можна
     і використати перемикач»): коли блок у кадрі, через 3 с починає сам показувати
     інші тижні й етапи. Пауза — коли блок поза кадром, вкладка браузера прихована,
     курсор над блоком або фокус у ньому. Перша дія користувача (клік по вкладці,
     рух повзунка, клавіші) вимикає автоперемикання до перезавантаження сторінки:
     людина вже обрала свій тиждень, не перемикаємо його в неї з-під руки.
     prefers-reduced-motion — автоперемикання немає взагалі.
   ===================================================================== */
(function () {
  'use strict';

  var sec = document.getElementById('week');
  if (!sec) return;

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STAGES = ['plan', 'preg', 'post'];
  var MIDWEEK = 24, MAXW = 40;

  var tabs = [].slice.call(sec.querySelectorAll('[data-wk-stage]'));
  var tabBox = sec.querySelector('[data-wk-tabs]');
  var range = sec.querySelector('[data-wk-range]');
  var arc = sec.querySelector('[data-wk-arc]');
  var numEl = sec.querySelector('[data-wk-num]');
  var leftEl = sec.querySelector('[data-wk-left]');
  var nEls = [].slice.call(sec.querySelectorAll('[data-wk-n]'));
  var triEls = [].slice.call(sec.querySelectorAll('[data-wk-tri]'));
  var tls = [].slice.call(sec.querySelectorAll('[data-wk-tl]'));
  var screens = [].slice.call(sec.querySelectorAll('[data-wk-screen]'));
  var main = sec.querySelector('.wk__main');

  /* 09.12: у «Pregnant» екран телефона — свій на кожен тиждень (images/week/w/01…40.webp).
     Нову картинку ставимо лише після завантаження, щоб не блимало; коли блок
     у кадрі — тихо довантажуємо решту тижнів по одній. */
  var wkImg = sec.querySelector('[data-wk-screen="preg"]');
  var wkWant = 0, wkLoaded = {};
  function wkSrc(w) { return 'images/week/w/' + (w < 10 ? '0' : '') + w + '.webp'; }
  function showWeekScreen(w) {
    if (!wkImg) return;
    wkWant = w;
    var src = wkSrc(w);
    if (wkImg.getAttribute('src') === src) return;
    if (wkLoaded[w]) { wkImg.setAttribute('src', src); return; }
    var im = new Image();
    im.onload = function () { wkLoaded[w] = true; if (wkWant === w) wkImg.setAttribute('src', src); };
    im.src = src;
  }
  var wkPre = false;
  function preloadWeeks() {
    if (wkPre || !wkImg) return;
    wkPre = true;
    var order = [], i = 1;
    for (; i <= MAXW; i++) order.push(i);
    order.sort(function (a, b) { return Math.abs(a - week) - Math.abs(b - week); });
    (function next() {
      var w = order.shift();
      if (!w) return;
      if (wkLoaded[w]) return next();
      var im = new Image();
      im.onload = im.onerror = function () { if (im.naturalWidth) wkLoaded[w] = true; setTimeout(next, 30); };
      im.src = wkSrc(w);
    })();
  }

  var stage = sec.getAttribute('data-stage') || 'preg';
  var week = +sec.getAttribute('data-week') || MIDWEEK;

  /* ---------- шкала повзунка ---------- */
  function posOf(w) { return w <= MIDWEEK ? (w - 1) * 500 / (MIDWEEK - 1) : 500 + (w - MIDWEEK) * 500 / (MAXW - MIDWEEK); }
  function weekOf(p) {
    var w = p <= 500 ? 1 + p * (MIDWEEK - 1) / 500 : MIDWEEK + (p - 500) * (MAXW - MIDWEEK) / 500;
    return Math.max(1, Math.min(MAXW, Math.round(w)));
  }
  function trimester(w) { return w <= 13 ? 1 : w <= 27 ? 2 : 3; }

  /* ---------- малювання тижня ---------- */
  function renderWeek(w) {
    week = w;
    var t = trimester(w), left = MAXW - w, p = posOf(w);
    sec.setAttribute('data-week', w);
    range.value = p;
    range.style.setProperty('--wk-p', (p / 1000).toFixed(4));
    range.setAttribute('aria-valuetext', 'Week ' + w + ' of 40, trimester ' + t);
    arc.style.setProperty('--wk-off', MAXW - w);
    numEl.textContent = w;
    nEls.forEach(function (el) { el.textContent = w; });
    triEls.forEach(function (el) { el.textContent = t; });
    tls.forEach(function (el) { el.classList.toggle('is-on', +el.getAttribute('data-wk-tl') === t); });
    leftEl.textContent = left === 0 ? 'Your due week' : left + (left === 1 ? ' week' : ' weeks') + ' to go';
    showWeekScreen(w);
  }

  /* ---------- етап ---------- */
  function setStage(s, focus) {
    if (STAGES.indexOf(s) < 0) return;
    var prev = stage;
    stage = s;
    sec.setAttribute('data-stage', s);
    tabBox.style.setProperty('--wk-i', STAGES.indexOf(s));
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-wk-stage') === s;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    screens.forEach(function (img) {
      img.classList.toggle('is-on', img.getAttribute('data-wk-screen') === s);
    });
    if (prev === s) return;
    STAGES.forEach(function (id) {
      var panel = document.getElementById('wk-p-' + id);
      if (!panel) return;
      var on = id === s;
      panel.hidden = !on;
      panel.classList.remove('is-in');
      if (on && !reduce) { void panel.offsetWidth; panel.classList.add('is-in'); }
    });
  }

  /* ---------- плавна зміна тижня (для автоперемикання) ---------- */
  var tweenRaf = 0;
  function tweenWeek(to, dur) {
    cancelAnimationFrame(tweenRaf);
    var from = week, t0 = performance.now();
    if (from === to) return;
    (function tick(now) {
      var k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      var w = Math.round(from + (to - from) * e);
      if (w !== week) renderWeek(w);
      if (k < 1) tweenRaf = requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- автоперемикання ---------- */
  var SEQ = [
    function () { setStage('preg'); tweenWeek(33, 1100); },
    function () { tweenWeek(12, 1300); },
    function () { setStage('post'); },
    function () { setStage('plan'); },
    function () { setStage('preg'); tweenWeek(MIDWEEK, 900); }
  ];
  var HOLD = 3600, FIRST = 3000;
  var stopped = reduce, inView = false, hover = false, focusIn = false;
  var timer = 0, step = 0, due = 0, remain = FIRST;

  function canRun() { return !stopped && inView && !hover && !focusIn && !document.hidden; }
  function schedule() {
    clearTimeout(timer);
    if (!canRun()) return;
    due = performance.now() + remain;
    timer = setTimeout(function () {
      if (!canRun()) return;
      SEQ[step % SEQ.length]();
      step++;
      remain = HOLD;
      schedule();
    }, remain);
  }
  function pause() {
    if (timer) { clearTimeout(timer); timer = 0; remain = Math.max(600, due - performance.now()); }
  }
  function update() { if (canRun()) { if (!timer) schedule(); } else pause(); }
  function stopAuto() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer); timer = 0;
    cancelAnimationFrame(tweenRaf);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { inView = e.isIntersecting; });
      if (inView) preloadWeeks();
      update();
    }, { threshold: 0.35 }).observe(main);
  }
  document.addEventListener('visibilitychange', update);
  if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    main.addEventListener('mouseenter', function () { hover = true; update(); });
    main.addEventListener('mouseleave', function () { hover = false; update(); });
  }
  main.addEventListener('focusin', function () { focusIn = true; update(); });
  main.addEventListener('focusout', function (e) {
    if (!main.contains(e.relatedTarget)) { focusIn = false; update(); }
  });

  /* ---------- керування користувачем ---------- */
  tabs.forEach(function (b) {
    b.addEventListener('click', function () { stopAuto(); setStage(b.getAttribute('data-wk-stage')); });
  });
  tabBox.addEventListener('keydown', function (e) {
    var i = STAGES.indexOf(stage), n = i;
    if (e.key === 'ArrowRight') n = (i + 1) % 3;
    else if (e.key === 'ArrowLeft') n = (i + 2) % 3;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = 2;
    else return;
    e.preventDefault();
    stopAuto();
    setStage(STAGES[n], true);
  });

  range.addEventListener('pointerdown', stopAuto);
  range.addEventListener('input', function () {
    stopAuto();
    var w = weekOf(+range.value);
    if (w !== week) renderWeek(w);
    else range.style.setProperty('--wk-p', (+range.value / 1000).toFixed(4));
  });
  range.addEventListener('change', function () { renderWeek(weekOf(+range.value)); });
  range.addEventListener('keydown', function (e) {
    var w = week;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowUp': w++; break;
      case 'ArrowLeft': case 'ArrowDown': w--; break;
      case 'PageUp': w += 4; break;
      case 'PageDown': w -= 4; break;
      case 'Home': w = 1; break;
      case 'End': w = MAXW; break;
      default: return;
    }
    e.preventDefault();
    stopAuto();
    renderWeek(Math.max(1, Math.min(MAXW, w)));
  });

  renderWeek(week);
  setStage(stage);
})();
