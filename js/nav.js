/* =====================================================================
   Навігація (десктоп): при прокрутці бар динамічно підтягується до top 0.
   Над hero навігація стоїть як у Figma (відступ 32 зверху). Щойно сторінку
   гортають, уся навігація зсувається вгору рівно на стільки, скільки
   прокручено, але не більше за відступ 32 → бар прилипає до верху вікна
   без щілини, логотип і кнопки лишаються по центру бару.
   ===================================================================== */
(function () {
  'use strict';
  var nv = document.querySelector('.nv');
  if (!nv) return;
  var bar = nv.querySelector('.nv__bar');
  var raf = 0;
  function update() {
    raf = 0;
    var max = bar ? bar.offsetTop : 32;          // = 32 одиниці макета в px
    var y = Math.min(Math.max(window.scrollY || window.pageYOffset || 0, 0), max);
    nv.style.setProperty('--nv-y', y.toFixed(1) + 'px');
  }
  window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();
