/* =====================================================================
   Застосунок: 4 екрани (.ph4 у #workouts) — мобайл-слайдер на нативній
   прокрутці (scroll-snap). Тут лише крапки й стрілки. На десктопі ряд стоїть.
   ===================================================================== */
(function () {
  'use strict';
  var box = document.querySelector('[data-ph4]');
  if (!box) return;
  var track = box.querySelector('[data-ph4-track]');
  var items = [].slice.call(track.children);
  var dots = [].slice.call(box.querySelectorAll('[data-ph4-dot]'));
  var prev = box.querySelector('[data-ph4-prev]');
  var next = box.querySelector('[data-ph4-next]');

  function step() { return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : track.clientWidth; }
  function index() {
    var max = track.scrollWidth - track.clientWidth;
    if (max > 0 && track.scrollLeft >= max - 2) return items.length - 1;
    return Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / step())));
  }
  function go(i) {
    i = Math.max(0, Math.min(items.length - 1, i));
    track.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: 'smooth' });
  }
  function sync() {
    var i = index();
    dots.forEach(function (d, k) {
      d.classList.toggle('is-active', k === i);
      d.setAttribute('aria-current', k === i ? 'true' : 'false');
    });
    if (prev) prev.disabled = i === 0;
    if (next) next.disabled = i === items.length - 1;
  }
  var raf = 0;
  track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); }, { passive: true });
  dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
  if (prev) prev.addEventListener('click', function () { go(index() - 1); });
  if (next) next.addEventListener('click', function () { go(index() + 1); });
  sync();
})();
