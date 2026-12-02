/* =====================================================================
   Таймер і показ мобільного бару (#bar).
   1. Таймер — адаптована копія js/timer.js (студійний еталон ука):
      та сама логіка (старт у localStorage під своїм ключем, після кінця —
      перезапуск), але тривалість параметром: тут 60 хвилин (у Figma 00:59:45).
   2. Бар показується, коли користувач прокрутив hero, і ховається,
      поки в кадрі секція #plans. Клас .is-on на #bar.
   ===================================================================== */
document.addEventListener("DOMContentLoaded", () => {

  function startTimer(containerSelector, itemSelector, storageKey, totalMs) {
    const container = document.querySelector(containerSelector);
    if (!container) return;

    const values = container.querySelectorAll(itemSelector);
    if (values.length < 3) return;

    const TOTAL_TIME = totalMs;

    let startTime = null;
    try { startTime = localStorage.getItem(storageKey); } catch (e) {}

    // Якщо немає старту — задаємо новий
    if (!startTime) {
      startTime = Date.now();
      try { localStorage.setItem(storageKey, startTime); } catch (e) {}
    } else {
      startTime = parseInt(startTime, 10);
    }

    function updateTimer() {
      const now = Date.now();
      let elapsed = now - startTime;

      // Ресет після закінчення або якщо щось пішло не так
      if (!(elapsed >= 0) || elapsed >= TOTAL_TIME) {
        startTime = now;
        try { localStorage.setItem(storageKey, startTime); } catch (e) {}
        elapsed = 0;
      }

      const remaining = TOTAL_TIME - elapsed;

      const hours = Math.floor(remaining / 3600000);
      const minutes = Math.floor((remaining % 3600000) / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);

      values[0].textContent = String(hours).padStart(2, "0");
      values[1].textContent = String(minutes).padStart(2, "0");
      values[2].textContent = String(seconds).padStart(2, "0");
    }

    updateTimer();
    setInterval(updateTimer, 1000);
  }

  startTimer(".bar-timer", ".timer-box", "bcBarTimerStartTime", 60 * 60 * 1000);

  /* ---- Показ бару ---- */
  const bar = document.getElementById("bar");
  if (!bar) return;
  const hero = document.getElementById("hero");
  const plans = document.getElementById("plans");
  let plansInView = false;

  function threshold() {
    if (hero) return hero.offsetTop + hero.offsetHeight * 0.85;
    return window.innerHeight * 0.9;
  }
  function update() {
    const y = window.scrollY || document.documentElement.scrollTop;
    const on = y > threshold() && !plansInView;
    if (bar.classList.contains("is-on") !== on) {
      bar.classList.toggle("is-on", on);
      bar.setAttribute("aria-hidden", on ? "false" : "true");
    }
  }

  if (plans && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => { plansInView = e.isIntersecting; });
      update();
    }, { threshold: 0 }).observe(plans);
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); }
  }, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();
});
