/* =====================================================================
   FAQ (#faq) — адаптована копія js/faq.js (студійний еталон ука).
   Відмінності від faq.js: інша розмітка (.fq__item / .fq__q / .fq__a),
   висоту анімує CSS (grid-template-rows).
   Як в еталоні: усі питання закриті від початку, відкрите одне — інші закриваються.
   ===================================================================== */
(function () {
  'use strict';
  function init() {
    var items = document.querySelectorAll('.fq__item');
    function setOpen(item, open) {
      item.classList.toggle('is-open', open);
      var q = item.querySelector('.fq__q');
      if (q) q.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    document.querySelectorAll('.fq__q').forEach(function (question) {
      question.addEventListener('click', function () {
        var item = question.closest('.fq__item');
        if (!item) return;
        var open = !item.classList.contains('is-open');
        items.forEach(function (other) { if (other !== item) setOpen(other, false); });
        setOpen(item, open);
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
