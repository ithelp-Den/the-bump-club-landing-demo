/* =====================================================================
   The Bump Club — core.js
   Спільна логіка для всіх секцій:
   1. --vw: точна ширина вікна без скролбару (база для --u у base.css)
   2. Тема: [data-theme-set="light|dark"], [data-theme-toggle]; збереження в localStorage
   3. Лічильники: [data-count="60000"] (+ data-dec="1" для 2.2)
   4. Стрічка від скролу: [data-strip] (+ data-strip-speed, data-strip-dir)
   5. Поява в кадрі: .anim-draw-x, .anim-draw-y, [data-inview] → клас .is-in
   6. html.is-scrolled — коли сторінку прокрутили (для закріпленого бару)
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Ширина ------------------------------------------------------- */
  function setVW() { root.style.setProperty('--vw', root.clientWidth + 'px'); }
  setVW();
  window.addEventListener('resize', setVW, { passive: true });

  /* 2. Тема --------------------------------------------------------- */
  var THEME_KEY = 'bc-theme';
  function getStored() { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } }
  function store(t) { try { localStorage.setItem(THEME_KEY, t); } catch (e) {} }
  function syncThemeButtons(t) {
    document.querySelectorAll('[data-theme-set]').forEach(function (b) {
      var on = b.getAttribute('data-theme-set') === t;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setTheme(t, save) {
    if (t !== 'light' && t !== 'dark') return;
    root.setAttribute('data-theme', t);
    syncThemeButtons(t);
    if (save) store(t);
  }
  var saved = getStored();
  setTheme(saved || root.getAttribute('data-theme') || 'light', false);

  document.addEventListener('click', function (e) {
    var set = e.target.closest && e.target.closest('[data-theme-set]');
    if (set) { setTheme(set.getAttribute('data-theme-set'), true); return; }
    var tog = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (tog) setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  });

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  onReady(function () {
    syncThemeButtons(root.getAttribute('data-theme'));

    /* 3. Лічильники ------------------------------------------------- */
    function fmt(n, dec) { return dec ? n.toFixed(dec) : Math.round(n).toLocaleString('en-US'); }
    function countTo(el) {
      var to = parseFloat(el.getAttribute('data-count'));
      var dec = +(el.getAttribute('data-dec') || 0);
      var dur = +(el.getAttribute('data-dur') || 1600);
      if (isNaN(to)) return;
      if (reduce) { el.textContent = fmt(to, dec); return; }
      var t0 = performance.now();
      (function tick(now) {
        var p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 4);
        el.textContent = fmt(to * k, dec);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }
    var counters = document.querySelectorAll('[data-count]');
    if ('IntersectionObserver' in window && counters.length) {
      var co = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          co.unobserve(e.target);
          countTo(e.target);
        });
      }, { threshold: 0.6 });
      counters.forEach(function (el) {
        if (!reduce) el.textContent = fmt(0, +(el.getAttribute('data-dec') || 0));
        co.observe(el);
      });
    }

    /* 5. Поява в кадрі --------------------------------------------- */
    var inview = document.querySelectorAll('.anim-draw-x, .anim-draw-y, [data-inview]');
    if ('IntersectionObserver' in window && inview.length) {
      /* .anim-draw-* сховані clip-path (нульова видима площа), тому
         спостерігаємо батьківський елемент і ставимо .is-in самому елементу */
      var targets = new Map();
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          (targets.get(e.target) || []).forEach(function (el) { el.classList.add('is-in'); });
          io.unobserve(e.target);
        });
      }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });
      inview.forEach(function (el) {
        var watch = el.matches('.anim-draw-x, .anim-draw-y') && el.parentElement ? el.parentElement : el;
        if (!targets.has(watch)) { targets.set(watch, []); io.observe(watch); }
        targets.get(watch).push(el);
      });
    } else {
      inview.forEach(function (el) { el.classList.add('is-in'); });
    }

    /* 4 + 6. Скрол: стрічки і стан «прокручено» --------------------- */
    var strips = [].slice.call(document.querySelectorAll('[data-strip]'));
    var ticking = false;
    function onScroll() {
      var y = window.scrollY || root.scrollTop;
      root.classList.toggle('is-scrolled', y > 40);
      if (!reduce) {
        var vh = window.innerHeight;
        strips.forEach(function (track) {
          var box = track.parentNode.getBoundingClientRect();
          if (box.top < vh && box.bottom > 0) {
            var k = parseFloat(track.getAttribute('data-strip-speed') || '0.28');
            var dir = parseFloat(track.getAttribute('data-strip-dir') || '-1');
            track.style.transform = 'translate3d(' + (dir * (vh - box.top) * k).toFixed(1) + 'px,0,0)';
          }
        });
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
  });
})();
