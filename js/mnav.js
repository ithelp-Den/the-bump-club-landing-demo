/* =====================================================================
   Мобільне бургер-меню (.mn / #mn-menu). Відкрити — кнопка [data-mn-open];
   закрити — [data-mn-close] (хрестик, фон, пункти меню) або Esc.
   ===================================================================== */
(function () {
  'use strict';
  var menu = document.getElementById('mn-menu');
  var openBtn = document.querySelector('[data-mn-open]');
  if (!menu || !openBtn) return;
  var root = document.documentElement;
  function open() {
    menu.hidden = false; root.classList.add('mn-open');
    openBtn.setAttribute('aria-expanded', 'true');
  }
  function close() {
    menu.hidden = true; root.classList.remove('mn-open');
    openBtn.setAttribute('aria-expanded', 'false');
  }
  openBtn.addEventListener('click', open);
  menu.addEventListener('click', function (e) {
    if (e.target.closest('[data-mn-close]')) close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) close(); });
  function onScroll() { root.classList.toggle('mn-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  window.addEventListener('resize', function () { if (!menu.hidden && window.innerWidth >= 700) close(); }, { passive: true });
})();
