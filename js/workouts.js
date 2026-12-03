/* =====================================================================
   «WORKOUTS FOR YOUR WEEK» — відео-слайдер (Swiper 11)
   Коментар дизайнерки: «при прогортуванні відео скроляться автоматом,
   як тільки зупиняєшся і гортаєш стрілками, автоскрола не має».
   → Поки слайдер у кадрі, прокрутка сторінки посуває стрічку
     (плавно, через rAF з інерцією; вгору — назад). Перша ручна дія — стрілка, свайп,
     повзунок, крапка або запуск відео — вимикає прив'язку назавжди
     (до перезавантаження сторінки).
   Десктоп: 6 карток у ряд, повзунок (Swiper scrollbar, бігунок = 25% доріжки).
   Мобайл: активна картка по центру (у Figma — 2-га), крапка на кожен слайд (5).
   ===================================================================== */
(function () {
  'use strict';

  var sec = document.getElementById('workouts');
  if (!sec) return;

  /* Порожні data-src (TODO: відео ще немає) прибираємо до старту video-optimize.js,
     щоб він не підставляв порожній/відносний src. Скрипт defer → DOM уже готовий. */
  sec.querySelectorAll('video[data-src]').forEach(function (v) {
    var s = (v.getAttribute('data-src') || '').trim();
    if (!s || /\/$/.test(s)) v.removeAttribute('data-src');
  });

  /* Картка без відео: клік по кнопці нічого не робить (без помилок play() у консолі). */
  sec.addEventListener('click', function (e) {
    var ov = e.target.closest && e.target.closest('.video-overlay');
    if (!ov) return;
    var v = ov.parentNode.querySelector('video');
    if (v && !v.getAttribute('src') && !v.getAttribute('data-src')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  function init() {
    if (typeof window.Swiper === 'undefined') return;

    var el = sec.querySelector('.wo__swiper');
    var bar = sec.querySelector('.wo__bar');
    var dots = [].slice.call(sec.querySelectorAll('.wo__dot'));
    var mq = window.matchMedia('(min-width: 700px)');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function isDesk() { return mq.matches; }
    function gap() { return parseFloat(getComputedStyle(el).columnGap) || 0; }
    function baseIndex() { return isDesk() ? 0 : 1; }
    function dragSize() { return Math.max(8, Math.round((bar ? bar.clientWidth : 0) * 0.25)); }

    var auto = !reduce;        // прив'язка до скролу активна
    var cur = 0;               // поточний translate (px)
    var raf = 0;
    var tStart = 0, tEnd = 0;

    var swiper = new window.Swiper(el, {
      slidesPerView: 'auto',
      spaceBetween: gap(),
      centeredSlides: !isDesk(),
      initialSlide: baseIndex(),
      speed: 600,
      rewind: false,          // без «вічного» гортання: на останньому слайді стрілка «далі» неактивна
      grabCursor: true,
      touchEventsTarget: 'container',
      watchOverflow: true,    // коли всі слайди вміщаються (десктоп, 5 відео) — стрілки і повзунок ховаються
      navigation: { prevEl: sec.querySelector('.wo__prev'), nextEl: sec.querySelector('.wo__next') },
      scrollbar: { el: bar, draggable: true, dragSize: dragSize(), snapOnRelease: true },
      a11y: { prevSlideMessage: 'Previous video', nextSlideMessage: 'Next video' }
    });

    /* ---- крапки (мобайл): 4 чверті прогресу --------------------------- */
    function syncDots() {
      var p = Math.min(1, Math.max(0, swiper.progress || 0));
      var k = Math.round(p * (dots.length - 1));
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === k);
        d.setAttribute('aria-current', i === k ? 'true' : 'false');
      });
    }
    swiper.on('progress', syncDots);
    dots.forEach(function (d, i) {
      d.addEventListener('click', function () {
        stopAuto();
        var last = swiper.slides.length - 1;
        swiper.slideTo(Math.round(i / (dots.length - 1) * last));
      });
    });

    /* ---- прив'язка до скролу ------------------------------------------
       Слайдер стартує з макетного стану; кожен піксель прокрутки, поки слайдер
       у кадрі, зсуває стрічку (вниз — вперед, вгору — назад). Прохід слайдера
       через увесь екран ≈ уся стрічка. Рух згладжений (rAF + інерція). */
    function measure() {
      var keep = swiper.translate;
      swiper.slideTo(baseIndex(), 0, false);
      tStart = swiper.translate;
      tEnd = swiper.maxTranslate();
      swiper.setTranslate(keep);
    }
    function clampT(x) { return Math.max(tEnd, Math.min(tStart, x)); }
    function ratio() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      return Math.abs(tEnd - tStart) / Math.max(1, vh + el.offsetHeight);
    }
    function apply(x) {
      swiper.setTransition(0);
      swiper.setTranslate(x);
      swiper.updateProgress(x);          // isBeginning / isEnd — щоб стрілки і rewind працювали після автоскролу
      swiper.updateActiveIndex();
      swiper.updateSlidesClasses();
    }
    var target = 0;
    var lastY = window.scrollY || window.pageYOffset || 0;
    function tick() {
      raf = 0;
      if (!auto) return;
      cur += (target - cur) * 0.12;
      if (Math.abs(target - cur) < 0.4) cur = target;
      apply(cur);
      if (cur !== target) raf = requestAnimationFrame(tick);
    }
    function onScroll() {
      var y = window.scrollY || window.pageYOffset || 0;
      var dy = y - lastY;
      lastY = y;
      if (!auto || !dy) return;
      var r = el.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      if (r.bottom <= 0 || r.top >= vh) return;          // слайдер не в кадрі
      target = clampT(target - dy * ratio());
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function stopAuto() {
      if (!auto) return;
      auto = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      sec.classList.add('wo--manual');
      window.removeEventListener('scroll', onScroll);
    }

    swiper.on('navigationNext navigationPrev sliderFirstMove scrollbarDragStart', stopAuto);
    sec.addEventListener('play', stopAuto, true);       // запуск відео теж «ручна» дія

    /* ---- відео: як у студійному video-slides.js (ука) ------------------
       Клік по слайду запускає відео (js/video-optimize.js, оверлей на всю картку).
       Гортання слайдера або вихід секції з екрана — пауза відео, що грає. */
    function pauseAll() {
      sec.querySelectorAll('video').forEach(function (v) { if (!v.paused) v.pause(); });
    }
    swiper.on('sliderMove transitionStart scrollbarDragStart', pauseAll);   // на десктопі стрілка зсуває стрічку без зміни activeIndex
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) pauseAll(); });
      }, { threshold: 0 }).observe(el);
    }

    if (auto) {
      measure();
      target = cur = tStart;
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    syncDots();

    /* ---- ресайз / перемикання мобайл ↔ десктоп ------------------------ */
    var lastDesk = isDesk();
    var rt = 0;
    function onResize() {
      rt = 0;
      var desk = isDesk();
      swiper.params.spaceBetween = gap();
      swiper.params.centeredSlides = !desk;
      if (swiper.params.scrollbar) swiper.params.scrollbar.dragSize = dragSize();
      swiper.update();
      if (swiper.scrollbar && swiper.scrollbar.updateSize) swiper.scrollbar.updateSize();
      if (auto) {
        var k = (tStart !== tEnd) ? (target - tStart) / (tEnd - tStart) : 0;
        measure();
        target = cur = tStart + (tEnd - tStart) * Math.max(0, Math.min(1, k));
        apply(cur);
      } else if (desk !== lastDesk) {
        swiper.slideTo(Math.min(swiper.activeIndex, swiper.slides.length - 1), 0);
      }
      lastDesk = desk;
      syncDots();
    }
    window.addEventListener('resize', function () {
      if (!rt) rt = requestAnimationFrame(onResize);
    }, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
