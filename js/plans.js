/* =====================================================================
   The Bump Club — plans.js («TWO WAYS to join», секція #plans)
   Перемикач періоду 1 / 3 / 12 місяців (дефолт — 1 місяць).

   Що міняє перемикання:
   * повзунок .pl__pill (через --pl-i) і aria-selected / tabindex вкладок;
   * видиму групу цін .pl__price[data-pl-period] у кожній картці
     (кожна група має свої <span data-pay-amount="vN"> / data-pay-currency,
      тож /_t/l.js підставляє реальні ціни у всі три групи одразу);
   * слот оплати видимих кнопок: data-pay і href.
       Full Club:  1 міс v1, 3 міс v2, 12 міс v3 (кнопка і блок цін картки — обидва [data-pl-cta])
       Essential:  1 міс v4, 3 міс v5, 12 міс v6

   ВАЖЛИВО про href. Трекінг-завантажувач /_t/l.js ставить href для a[data-pay]
   ОДИН раз після завантаження. Тому видима кнопка, у якої ми міняємо data-pay,
   сама собі правильне посилання не отримає. Для цього в DOM лежать приховані
   шаблонні посилання .pl__tpl a[data-pay="v1".."v6"] (aria-hidden, tabindex=-1):
   l.js заповнює їм href, а ми читаємо їх у сховище HREF (на старті, на
   window.load, через 1.5 с після load і при будь-якій зміні їхнього href —
   MutationObserver) і при перемиканні копіюємо потрібний href у видиму кнопку.
   Поки посилань немає (конфіг слотів ще не створено), лишається "#plans".
   ===================================================================== */
(function () {
  'use strict';

  var root = document.getElementById('plans');
  if (!root) return;

  var SLOTS = {
    full: { '1': 'v1', '3': 'v2', '12': 'v3' },
    ess:  { '1': 'v4', '3': 'v5', '12': 'v6' }
  };
  var HREF = {};                       // vN -> href з шаблонних посилань
  var tabs = [].slice.call(root.querySelectorAll('[data-pl-tabs] [role="tab"]'));
  var tablist = root.querySelector('[data-pl-tabs]');
  var panel = root.querySelector('#pl-cards');
  var ctas = [].slice.call(root.querySelectorAll('[data-pl-cta]'));
  var tpls = [].slice.call(root.querySelectorAll('.pl__tpl a[data-pay]'));
  var current = '1';

  function isRealHref(h) { return h && h.charAt(0) !== '#'; }

  /* Шаблони → сховище; після оновлення — синхронізуємо видимі кнопки */
  function readTemplates() {
    var changed = false;
    tpls.forEach(function (a) {
      var slot = a.getAttribute('data-pay');
      var h = a.getAttribute('href');
      if (isRealHref(h) && HREF[slot] !== h) { HREF[slot] = h; changed = true; }
    });
    if (changed) syncCtas();
  }

  function syncCtas() {
    ctas.forEach(function (a) {
      var slot = SLOTS[a.getAttribute('data-pl-cta')][current];
      a.setAttribute('data-pay', slot);
      a.setAttribute('href', HREF[slot] || '#plans');
    });
  }

  function select(period, focus) {
    var idx = -1;
    tabs.forEach(function (t, i) {
      var on = t.getAttribute('data-pl-period') === period;
      if (on) idx = i;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      if (on && focus) t.focus();
    });
    if (idx < 0) return;
    var prev = current;
    current = period;
    tablist.style.setProperty('--pl-i', idx);
    panel.setAttribute('aria-labelledby', tabs[idx].id);

    root.querySelectorAll('.pl__prices').forEach(function (box) {
      box.querySelectorAll('.pl__price').forEach(function (p) {
        var p0 = p.getAttribute('data-pl-period');
        var on = p0 === period;
        p.classList.toggle('is-active', on);
        p.classList.toggle('is-out', !on && p0 === prev && prev !== period);
        if (on) p.removeAttribute('aria-hidden'); else p.setAttribute('aria-hidden', 'true');
      });
    });
    syncCtas();
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () { select(t.getAttribute('data-pl-period'), false); });
  });

  /* Клавіатура: ← → Home End (патерн WAI-ARIA tabs) */
  tablist.addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var n = tabs.length, j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % n;
    else if (e.key === 'ArrowLeft') j = (i - 1 + n) % n;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = n - 1;
    if (j === null) return;
    e.preventDefault();
    select(tabs[j].getAttribute('data-pl-period'), true);
  });

  /* Посилання оплати з /_t/l.js (див. коментар угорі) */
  readTemplates();
  if ('MutationObserver' in window) {
    var mo = new MutationObserver(readTemplates);
    tpls.forEach(function (a) { mo.observe(a, { attributes: true, attributeFilter: ['href'] }); });
  }
  window.addEventListener('load', function () {
    readTemplates();
    setTimeout(readTemplates, 1500);
  });

  select('1', false);
})();
