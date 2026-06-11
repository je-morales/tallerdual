/* =========================================================
   Taller Dual — js/main.js
   UI base: scroll suave (Lenis), menú móvil, reveals,
   parallax del monograma y fade-in de imágenes.
   ========================================================= */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll suave (Lenis) ---------- */
  let lenis = null;
  if (!reducedMotion && typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.documentElement.classList.add('has-lenis');
  }

  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: -64 });
    else document.querySelector(target)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  // Anclas internas → scroll suave
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length > 1 && document.querySelector(id)) {
      e.preventDefault();
      scrollTo(id);
    }
  });

  /* ---------- menú móvil ---------- */
  const btn = document.querySelector('.nav-toggle');
  const menu = document.getElementById('menu');
  if (btn && menu) {
    btn.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    });
    menu.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      })
    );
  }

  /* ---------- reveals al hacer scroll ---------- */
  const io = ('IntersectionObserver' in window)
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 })
    : null;

  const observe = (el) => {
    if (io && !reducedMotion) io.observe(el);
    else el.classList.add('in');
  };
  document.querySelectorAll('.reveal').forEach(observe);

  /* ---------- fade-in de imágenes al cargar ---------- */
  const watchImg = (img) => {
    if (img.complete && img.naturalWidth > 0) img.classList.add('loaded');
    else img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
  };
  document.querySelectorAll('.pieza img, .hero-mark').forEach(watchImg);

  /* ---------- parallax sutil del monograma del hero ---------- */
  const mark = document.querySelector('.hero-mark');
  if (mark && !reducedMotion) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          mark.style.transform = `translateY(calc(-52% + ${y * 0.12}px)) rotate(${y * 0.008}deg)`;
        }
        ticking = false;
      });
    }, { passive: true });
  }

  /* API mínima para otros módulos (galería dinámica) */
  window.TD = { observe, watchImg, scrollTo };
})();
